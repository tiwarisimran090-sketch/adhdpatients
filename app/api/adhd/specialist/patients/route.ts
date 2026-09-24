import { NextResponse } from "next/server";
import { resolveAdhdAuth } from "@/lib/adhd/authHelper";
import { adhdStorage } from "@/lib/adhd/storageService";
import { generateWeeklySummary } from "@/lib/adhd/timeSeriesService";

export async function GET(request: Request) {
  try {
    const auth = await resolveAdhdAuth(request);

    if (!auth.isSpecialist) {
      return NextResponse.json(
        { error: "Specialist or clinician authorization required." },
        { status: 403 }
      );
    }

    const patientIds = ["patient-default", "demo-patient-1", "demo-patient-2"];

    const patientOverviews = await Promise.all(
      patientIds.map(async (pid) => {
        const sessions = await adhdStorage.getPatientSessions(pid, 30);
        const factors = await adhdStorage.getPatientFactorScores(pid);
        const completed = sessions.filter((s) => s.status === "completed");
        const weekly = generateWeeklySummary(sessions);

        // Calculate average vigilance decrement and RT standard deviation
        const avgStdDev = completed.length
          ? Math.round(
              completed.reduce((sum, s) => sum + (s.reactionTimeStdDev || 0), 0) / completed.length
            )
          : 65;

        const totalCommissionErrors = completed.reduce(
          (sum, s) => sum + (s.factorSpecificMetrics?.commissionErrors || 0),
          0
        );

        return {
          patientId: pid,
          clinicalCode: `ADHD-${pid.slice(-4).toUpperCase()}`,
          displayName: pid === "patient-default" ? "Alex Rivera (14y)" : `Patient Case ${pid}`,
          totalSessions: completed.length,
          trajectory: weekly.overallTrend,
          consistencyScore: weekly.consistencyScore,
          factorProfile: factors,
          clinicalTelemetry: {
            attentionalVolatilityStdDevMs: avgStdDev,
            totalCommissionErrors,
            averageReactionTimeMs: completed.length
              ? Math.round(completed.reduce((a, b) => a + b.reactionTimeAvg, 0) / completed.length)
              : 480,
          },
          lastSessionAt: completed[0]?.completedAt || new Date().toISOString(),
        };
      })
    );

    return NextResponse.json({
      ok: true,
      specialistId: auth.userId,
      patients: patientOverviews,
      count: patientOverviews.length,
      clinicalNotice: "Data presented for specialized cognitive training observation and rehabilitation planning.",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load specialist patient list." },
      { status: 500 }
    );
  }
}
