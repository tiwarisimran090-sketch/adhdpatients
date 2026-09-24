import { NextResponse } from "next/server";
import { resolveAdhdAuth, assertPatientAccess } from "@/lib/adhd/authHelper";
import { adhdStorage } from "@/lib/adhd/storageService";

export async function POST(request: Request) {
  try {
    const auth = await resolveAdhdAuth(request);
    const body = await request.json().catch(() => ({}));

    const sessionId = String(body.sessionId || "").trim();
    if (!sessionId) {
      return NextResponse.json({ error: "Field 'sessionId' is required." }, { status: 400 });
    }

    const session = await adhdStorage.getSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: `Session '${sessionId}' not found.` }, { status: 404 });
    }

    if (!assertPatientAccess(auth, session.patientId)) {
      return NextResponse.json({ error: "Unauthorized access to this session." }, { status: 403 });
    }

    const abandoned = await adhdStorage.abandonSession(sessionId);

    return NextResponse.json({
      ok: true,
      sessionId,
      status: "abandoned",
      abandonedAt: abandoned.completedAt,
      reason: body.reason || "User exited before completion",
      note: "Session preserved for audit compliance. Excluded from longitudinal factor calculations.",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to abandon session." },
      { status: 500 }
    );
  }
}
