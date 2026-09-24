import { NextResponse } from "next/server";
import { resolveAdhdAuth, assertPatientAccess } from "@/lib/adhd/authHelper";
import { adhdStorage } from "@/lib/adhd/storageService";
import {
  buildDailySummaries,
  calculateFactorTrends,
  generateWeeklySummary,
  ADHD_TREND_DISCLAIMER,
} from "@/lib/adhd/timeSeriesService";
import { recommendAdhdGame } from "@/lib/adhd/recommendationEngine";
import { ADHD_GAME_CATALOG } from "@/lib/adhd/gameCatalog";

export async function GET(request: Request) {
  try {
    const auth = await resolveAdhdAuth(request);
    const url = new URL(request.url);
    const requestedPatientId = url.searchParams.get("patientId");

    const targetPatientId = requestedPatientId || auth.userId || "patient-default";

    if (!assertPatientAccess(auth, targetPatientId)) {
      return NextResponse.json({ error: "Unauthorized access to patient progress." }, { status: 403 });
    }

    const sessions = await adhdStorage.getPatientSessions(targetPatientId, 50);
    const factorScores = await adhdStorage.getPatientFactorScores(targetPatientId);
    const completedSessions = sessions.filter((s) => s.status === "completed");

    // Game level mapping
    const gameLevels: Record<string, number> = {};
    for (const key of Object.keys(ADHD_GAME_CATALOG)) {
      const match = completedSessions.find((s) => s.gameId === key);
      gameLevels[key] = match ? match.difficultyLevel : 1;
    }

    // Time-series summaries
    const dailySummaries = buildDailySummaries(sessions);
    const factorTrends = calculateFactorTrends(sessions);
    const weeklySummary = generateWeeklySummary(sessions);

    // Totals
    const totalSessions = completedSessions.length;
    const totalFocusSeconds = completedSessions.reduce((sum, s) => sum + (s.timeTakenSeconds || 0), 0);
    const totalFocusMinutes = Math.round(totalFocusSeconds / 60);

    const averagePerformanceScore = totalSessions
      ? Math.round(completedSessions.reduce((sum, s) => sum + s.performanceScore, 0) / totalSessions)
      : 75;

    // Recommendation
    const recommendedGame = recommendAdhdGame({
      factorScores,
      recentSessions: sessions,
      gameLevels,
    });

    // Recent Specialist Recommendations
    const specialistRecommendations = await adhdStorage.getSpecialistRecommendations(targetPatientId);

    // Screening History
    const screeningHistory = await adhdStorage.getScreeningHistory(targetPatientId);

    // AI decisions
    const recentAiDecisions = await adhdStorage.getAiDecisions(targetPatientId, 10);

    return NextResponse.json({
      ok: true,
      patientId: targetPatientId,
      overallPerformanceScore: averagePerformanceScore,
      factorScores,
      activeStreakDays: sessions[0]?.streak || 3,
      totalSessionsCompleted: totalSessions,
      totalFocusMinutes,
      gameLevels,
      dailySummaries: dailySummaries.slice(-14),
      factorTrends,
      weeklySummary,
      recommendedGame,
      specialistRecommendations,
      screeningHistory,
      recentAiDecisions,
      recentSessions: completedSessions.slice(0, 10),
      disclaimer: ADHD_TREND_DISCLAIMER,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load ADHD patient progress." },
      { status: 500 }
    );
  }
}
