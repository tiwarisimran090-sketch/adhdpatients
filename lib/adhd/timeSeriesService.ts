import type {
  AdhdCognitiveFactor,
  AdhdGameSession,
  FactorScores,
  TimeSeriesTrend,
} from "./types";
import { ADHD_ALL_FACTORS } from "./types";

export interface DailyActivitySummary {
  date: string;
  gamesPlayed: number;
  gamesCompleted: number;
  averageScore: number;
  totalFocusSeconds: number;
  factorAverages: Partial<FactorScores>;
}

export interface WeeklyTrendSummary {
  periodDays: number;
  overallTrend: "improving" | "stable" | "declining";
  factorTrends: TimeSeriesTrend[];
  totalSessions: number;
  consistencyScore: number; // 0 - 100
  disclaimer: string;
}

export const ADHD_TREND_DISCLAIMER =
  "Recent game performance trends reflect engagement with cognitive training tasks and are not a measure of clinical improvement or deterioration.";

/**
 * Aggregates sessions by calendar day.
 */
export function buildDailySummaries(sessions: AdhdGameSession[]): DailyActivitySummary[] {
  const byDate = new Map<string, AdhdGameSession[]>();

  for (const s of sessions) {
    const dateStr = s.startedAt ? s.startedAt.slice(0, 10) : new Date().toISOString().slice(0, 10);
    if (!byDate.has(dateStr)) {
      byDate.set(dateStr, []);
    }
    byDate.get(dateStr)!.push(s);
  }

  const summaries: DailyActivitySummary[] = [];

  for (const [date, daySessions] of byDate.entries()) {
    const completed = daySessions.filter((s) => s.status === "completed");
    const totalFocusSeconds = completed.reduce((sum, s) => sum + (s.timeTakenSeconds || 0), 0);
    const avgScore = completed.length
      ? Math.round(completed.reduce((sum, s) => sum + s.performanceScore, 0) / completed.length)
      : 0;

    const factorAverages: Partial<FactorScores> = {};
    for (const factor of ADHD_ALL_FACTORS) {
      const factorVals = completed.map((s) => s.factorScores?.[factor]).filter((v): v is number => typeof v === "number");
      if (factorVals.length) {
        factorAverages[factor] = Math.round(factorVals.reduce((a, b) => a + b, 0) / factorVals.length);
      }
    }

    summaries.push({
      date,
      gamesPlayed: daySessions.length,
      gamesCompleted: completed.length,
      averageScore: avgScore,
      totalFocusSeconds,
      factorAverages,
    });
  }

  summaries.sort((a, b) => a.date.localeCompare(b.date));
  return summaries;
}

/**
 * Computes factor trajectory trends across the past N sessions.
 */
export function calculateFactorTrends(sessions: AdhdGameSession[]): TimeSeriesTrend[] {
  const completed = sessions.filter((s) => s.status === "completed");
  const trends: TimeSeriesTrend[] = [];

  for (const factor of ADHD_ALL_FACTORS) {
    const factorHistory = completed
      .map((s) => s.factorScores?.[factor])
      .filter((v): v is number => typeof v === "number");

    if (factorHistory.length < 2) {
      trends.push({
        factor,
        currentScore: factorHistory[0] ?? 70,
        previousScore: factorHistory[0] ?? 70,
        changePct: 0,
        trajectory: "stable",
        description: "Initial baseline established. Continue sessions to observe longitudinal trends.",
      });
      continue;
    }

    // Recent 3 sessions vs previous 3 sessions
    const recent = factorHistory.slice(0, 3);
    const previous = factorHistory.slice(3, 7);

    const currentAvg = Math.round(recent.reduce((a, b) => a + b, 0) / recent.length);
    const previousAvg = previous.length
      ? Math.round(previous.reduce((a, b) => a + b, 0) / previous.length)
      : currentAvg;

    const delta = currentAvg - previousAvg;
    const changePct = previousAvg > 0 ? Math.round((delta / previousAvg) * 100) : 0;

    let trajectory: "improving" | "stable" | "declining" = "stable";
    let description = "Recent game performance trend shows steady stability across tasks.";

    const factorLabel = factor.replace(/_/g, " ");

    if (changePct >= 7) {
      trajectory = "improving";
      description = `Recent game performance trend shows +${changePct}% improvement in ${factorLabel} exercises.`;
    } else if (changePct <= -7) {
      trajectory = "declining";
      description = `Recent game performance trend shows a ${changePct}% dip in ${factorLabel} tasks; micro-breaks recommended.`;
    }

    trends.push({
      factor,
      currentScore: currentAvg,
      previousScore: previousAvg,
      changePct,
      trajectory,
      description,
    });
  }

  return trends;
}

/**
 * Evaluates overall weekly trend summary.
 */
export function generateWeeklySummary(sessions: AdhdGameSession[]): WeeklyTrendSummary {
  const completed = sessions.filter((s) => s.status === "completed");
  const factorTrends = calculateFactorTrends(completed);

  const improvingCount = factorTrends.filter((t) => t.trajectory === "improving").length;
  const decliningCount = factorTrends.filter((t) => t.trajectory === "declining").length;

  let overallTrend: "improving" | "stable" | "declining" = "stable";
  if (improvingCount >= 3 && improvingCount > decliningCount) {
    overallTrend = "improving";
  } else if (decliningCount >= 3 && decliningCount > improvingCount) {
    overallTrend = "declining";
  }

  // Consistency score based on variance of performance scores
  let consistencyScore = 80;
  if (completed.length >= 3) {
    const scores = completed.map((s) => s.performanceScore);
    const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
    const stdDev = Math.sqrt(scores.reduce((sum, s) => sum + Math.pow(s - mean, 2), 0) / scores.length);
    consistencyScore = Math.max(20, Math.min(98, Math.round(100 - (stdDev * 1.5))));
  }

  return {
    periodDays: 7,
    overallTrend,
    factorTrends,
    totalSessions: completed.length,
    consistencyScore,
    disclaimer: ADHD_TREND_DISCLAIMER,
  };
}
