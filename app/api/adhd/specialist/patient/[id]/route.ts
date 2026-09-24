import { NextResponse } from "next/server";
import { resolveAdhdAuth } from "@/lib/adhd/authHelper";
import { adhdStorage } from "@/lib/adhd/storageService";
import { calculateFactorTrends, generateWeeklySummary } from "@/lib/adhd/timeSeriesService";

const SPECIALIST_DISCLAIMER =
  "Clinical telemetry data reflects computer-based cognitive training task performance and serves as supplementary supportive data. It is not an automated medical diagnostic evaluation.";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const auth = await resolveAdhdAuth(request);
    const resolvedParams = await Promise.resolve(context.params);
    const patientId = resolvedParams.id;

    if (!auth.isSpecialist) {
      return NextResponse.json(
        { error: "Clinician or ADHD specialist authorization required." },
        { status: 403 }
      );
    }

    if (!patientId) {
      return NextResponse.json({ error: "Patient ID is required." }, { status: 400 });
    }

    const sessions = await adhdStorage.getPatientSessions(patientId, 50);
    const completed = sessions.filter((s) => s.status === "completed");
    const factorScores = await adhdStorage.getPatientFactorScores(patientId);

    const weeklySummary = generateWeeklySummary(sessions);
    const factorTrends = calculateFactorTrends(sessions);

    // AI decisions history
    const aiDecisions = await adhdStorage.getAiDecisions(patientId, 25);

    // Specialist recommendation history
    const recommendations = await adhdStorage.getSpecialistRecommendations(patientId);

    // Screening history
    const screenings = await adhdStorage.getScreeningHistory(patientId);

    // Calculate detailed telemetry distributions
    const totalTrials = completed.reduce((sum, s) => sum + (s.totalTrials || 0), 0);
    const totalCommission = completed.reduce((sum, s) => sum + (s.factorSpecificMetrics?.commissionErrors || 0), 0);
    const totalOmission = completed.reduce((sum, s) => sum + (s.factorSpecificMetrics?.omissionErrors || 0), 0);
    const totalLapses = completed.reduce((sum, s) => sum + (s.factorSpecificMetrics?.attentionLapses || 0), 0);

    const meanVigilanceDecrement = completed.length
      ? Math.round(
          completed.reduce((sum, s) => sum + (s.factorSpecificMetrics?.vigilanceDecrement || 0), 0) / completed.length
        )
      : 0;

    const meanSwitchCost = completed.length
      ? Math.round(
          completed.reduce((sum, s) => sum + (s.factorSpecificMetrics?.switchCostMs || 0), 0) / completed.length
        )
      : 0;

    // Derived normative percentiles (calibrated against standardized sample mean 70, std 15)
    const factorPercentiles: Record<string, number> = {};
    for (const [k, score] of Object.entries(factorScores)) {
      const z = (score - 70) / 15;
      // Standard normal CDF approximation
      const p = Math.round((1 / (1 + Math.exp(-0.07056 * Math.pow(z, 3) - 1.5976 * z))) * 100);
      factorPercentiles[k] = Math.max(1, Math.min(99, p));
    }

    return NextResponse.json({
      ok: true,
      patientId,
      specialistId: auth.userId,
      clinicalCode: `ADHD-${patientId.slice(-4).toUpperCase()}`,
      factorProfile: {
        scores: factorScores,
        estimatedPercentiles: factorPercentiles,
      },
      telemetry: {
        totalSessionsCompleted: completed.length,
        totalTrialsAnalyzed: totalTrials,
        commissionErrorRatePct: totalTrials > 0 ? Math.round((totalCommission / totalTrials) * 100) : 0,
        omissionErrorRatePct: totalTrials > 0 ? Math.round((totalOmission / totalTrials) * 100) : 0,
        attentionalLapsesRecorded: totalLapses,
        meanVigilanceDecrementPct: meanVigilanceDecrement,
        meanSwitchCostLatencyMs: meanSwitchCost,
        longitudinalTrend: weeklySummary.overallTrend,
        consistencyScore: weeklySummary.consistencyScore,
      },
      factorTrends,
      recentAiDecisions: aiDecisions,
      specialistRecommendations: recommendations,
      screenings,
      recentSessions: completed.slice(0, 10).map((s) => ({
        sessionId: s.id,
        gameId: s.gameId,
        difficultyLevel: s.difficultyLevel,
        score: s.performanceScore,
        accuracy: s.accuracy,
        reactionTimeAvg: s.reactionTimeAvg,
        reactionTimeStdDev: s.reactionTimeStdDev,
        commissionErrors: s.factorSpecificMetrics?.commissionErrors || 0,
        omissionErrors: s.factorSpecificMetrics?.omissionErrors || 0,
        attentionLapses: s.factorSpecificMetrics?.attentionLapses || 0,
        completedAt: s.completedAt,
      })),
      disclaimer: SPECIALIST_DISCLAIMER,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load specialist patient data." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const auth = await resolveAdhdAuth(request);
    const resolvedParams = await Promise.resolve(context.params);
    const patientId = resolvedParams.id;

    if (!auth.isSpecialist) {
      return NextResponse.json(
        { error: "Clinician or ADHD specialist authorization required." },
        { status: 403 }
      );
    }

    if (!patientId) {
      return NextResponse.json({ error: "Patient ID is required." }, { status: 400 });
    }

    const body = await request.json().catch(() => ({}));
    const note = String(body.note || "").trim();

    if (!note) {
      return NextResponse.json({ error: "Recommendation note text is required." }, { status: 400 });
    }

    const record = await adhdStorage.addSpecialistRecommendation(patientId, auth.userId, note);

    return NextResponse.json({
      ok: true,
      patientId,
      recommendation: record,
      message: "Specialist clinical guidance successfully attached to patient record.",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to record specialist recommendation." },
      { status: 500 }
    );
  }
}
