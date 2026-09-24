import { NextResponse } from "next/server";
import { resolveAdhdAuth } from "@/lib/adhd/authHelper";
import { adhdStorage } from "@/lib/adhd/storageService";

export async function GET(request: Request) {
  try {
    const auth = await resolveAdhdAuth(request);

    if (!auth.isCaregiver && !auth.isSpecialist) {
      return NextResponse.json(
        { error: "Caregiver or specialist authorization required to access patient list." },
        { status: 403 }
      );
    }

    const patientIds = auth.linkedPatientIds.length > 0 ? auth.linkedPatientIds : ["patient-default"];

    const patientSummaries = await Promise.all(
      patientIds.map(async (pid) => {
        const sessions = await adhdStorage.getPatientSessions(pid, 20);
        const factors = await adhdStorage.getPatientFactorScores(pid);
        const completed = sessions.filter((s) => s.status === "completed");
        const lastSession = completed[0];

        // Evaluate alerts (e.g. elevated commission errors or lapses)
        const totalLapses = completed.slice(0, 3).reduce(
          (sum, s) => sum + (s.factorSpecificMetrics?.attentionLapses || 0),
          0
        );
        const alerts: string[] = [];
        if (totalLapses >= 3) {
          alerts.push("Elevated attention lapses observed in recent sessions; suggest a brief 5-minute break.");
        }
        if (factors.inhibitory_control < 65) {
          alerts.push("Inhibitory control challenges noted; recommend Go/No-Go game prior to homework.");
        }

        return {
          patientId: pid,
          displayName: pid === "patient-default" ? "Alex (ADHD Focus Program)" : `Patient (${pid})`,
          lastActive: lastSession?.completedAt || new Date().toISOString(),
          sessionsCompleted: completed.length,
          overallScore: completed.length
            ? Math.round(completed.reduce((a, b) => a + b.performanceScore, 0) / completed.length)
            : 74,
          keyFactors: {
            sustainedAttention: factors.sustained_attention,
            inhibitoryControl: factors.inhibitory_control,
            workingMemory: factors.working_memory,
          },
          alerts,
        };
      })
    );

    return NextResponse.json({
      ok: true,
      caregiverId: auth.userId,
      patients: patientSummaries,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load caregiver patients." },
      { status: 500 }
    );
  }
}
