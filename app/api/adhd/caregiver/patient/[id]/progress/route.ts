import { NextResponse } from "next/server";
import { resolveAdhdAuth, assertPatientAccess } from "@/lib/adhd/authHelper";
import { adhdStorage } from "@/lib/adhd/storageService";
import { buildDailySummaries, calculateFactorTrends, generateWeeklySummary } from "@/lib/adhd/timeSeriesService";
import { recommendAdhdGame } from "@/lib/adhd/recommendationEngine";

const CAREGIVER_DISCLAIMER =
  "Caregiver summaries provide supportive observational trends to assist with daily routine structuring. They are not clinical diagnostic reports.";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const auth = await resolveAdhdAuth(request);
    const resolvedParams = await Promise.resolve(context.params);
    const patientId = resolvedParams.id;

    if (!patientId) {
      return NextResponse.json({ error: "Patient ID is required." }, { status: 400 });
    }

    if (!assertPatientAccess(auth, patientId)) {
      return NextResponse.json(
        { error: "Caregiver authorization denied for requested patient." },
        { status: 403 }
      );
    }

    const sessions = await adhdStorage.getPatientSessions(patientId, 30);
    const completedSessions = sessions.filter((s) => s.status === "completed");
    const factorScores = await adhdStorage.getPatientFactorScores(patientId);

    const dailySummaries = buildDailySummaries(sessions);
    const factorTrends = calculateFactorTrends(sessions);
    const weeklySummary = generateWeeklySummary(sessions);

    const recommendation = recommendAdhdGame({
      factorScores,
      recentSessions: sessions,
    });

    const specialistNotes = await adhdStorage.getSpecialistRecommendations(patientId);

    // Compute caregiver-specific observations
    const recentLapses = completedSessions.slice(0, 5).reduce(
      (acc, s) => acc + (s.factorSpecificMetrics?.attentionLapses || 0),
      0
    );

    const recentCommissionErrors = completedSessions.slice(0, 5).reduce(
      (acc, s) => acc + (s.factorSpecificMetrics?.commissionErrors || 0),
      0
    );

    const caregiverGuidance = [];
    if (recentLapses >= 3) {
      caregiverGuidance.push({
        type: "attention_pacing",
        title: "Pacing & Micro-breaks",
        advice: "Recent focus exercises show attentional variability. Encourage 3-minute physical stretching intervals between study blocks.",
      });
    }
    if (recentCommissionErrors >= 5) {
      caregiverGuidance.push({
        type: "impulse_coaching",
        title: "Impulse Restraint Cueing",
        advice: "False alarm rates are slightly elevated. Remind the patient to 'pause and verify' before responding during timed tasks.",
      });
    }
    caregiverGuidance.push({
      type: "positive_reinforcement",
      title: "Consistency Celebration",
      advice: `Patient has completed ${completedSessions.length} sessions with steady engagement. Celebrate consistency rather than high scores.`,
    });

    return NextResponse.json({
      ok: true,
      patientId,
      executiveSummary: {
        totalSessionsCompleted: completedSessions.length,
        activeStreakDays: sessions[0]?.streak || 3,
        weeklyConsistencyScore: weeklySummary.consistencyScore,
        overallFactorHealth: Math.round(
          Object.values(factorScores).reduce((a, b) => a + b, 0) / Object.values(factorScores).length
        ),
      },
      factorScores,
      factorTrends,
      dailySummaries: dailySummaries.slice(-7),
      recommendedNextActivity: recommendation,
      caregiverGuidance,
      specialistNotes,
      disclaimer: CAREGIVER_DISCLAIMER,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load caregiver patient progress." },
      { status: 500 }
    );
  }
}
