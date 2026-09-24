import { NextResponse } from "next/server";
import { resolveAdhdAuth, assertPatientAccess } from "@/lib/adhd/authHelper";
import { adhdStorage } from "@/lib/adhd/storageService";
import type { GameTrialInput } from "@/lib/adhd/types";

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

    if (session.status === "completed" || session.status === "abandoned") {
      return NextResponse.json(
        { error: `Cannot record trials for a ${session.status} session.` },
        { status: 400 }
      );
    }

    const rawTrial = body.trial as Partial<GameTrialInput>;
    if (!rawTrial || typeof rawTrial !== "object") {
      return NextResponse.json({ error: "Field 'trial' must be a valid trial object." }, { status: 400 });
    }

    const trialNumber = Math.round(Number(rawTrial.trialNumber));
    if (isNaN(trialNumber) || trialNumber <= 0) {
      return NextResponse.json({ error: "Field 'trialNumber' must be a positive integer." }, { status: 400 });
    }

    const reactionTimeMs = Number(rawTrial.reactionTimeMs);
    if (isNaN(reactionTimeMs) || !isFinite(reactionTimeMs)) {
      return NextResponse.json({ error: "Invalid reaction time value." }, { status: 400 });
    }

    // Anti-cheating & physiological latency guard
    // Human neural transmission + visual processing + motor execution threshold is ~80ms.
    // Reaction times > 0 and < 80ms are physiologically implausible. RT=0 is permitted for correctly inhibited non-target (No-Go) trials.
    if ((reactionTimeMs > 0 && reactionTimeMs < 80) || (reactionTimeMs === 0 && rawTrial.wasTarget)) {
      return NextResponse.json(
        {
          error: "Physiologically implausible reaction time (< 80ms) detected. Trial rejected by anti-cheating verification.",
          antiCheatViolation: "sub_physiological_latency",
        },
        { status: 422 }
      );
    }

    if (reactionTimeMs > 30000) {
      return NextResponse.json(
        {
          error: "Reaction time exceeds maximum allowed session trial threshold (30,000ms).",
          antiCheatViolation: "latency_overflow",
        },
        { status: 422 }
      );
    }

    const trial: GameTrialInput = {
      trialNumber,
      stimulus: String(rawTrial.stimulus || "stimulus"),
      expectedResponse: String(rawTrial.expectedResponse || ""),
      actualResponse: String(rawTrial.actualResponse || ""),
      isCorrect: Boolean(rawTrial.isCorrect),
      reactionTimeMs: Math.round(reactionTimeMs),
      wasTarget: Boolean(rawTrial.wasTarget),
      wasDistractor: Boolean(rawTrial.wasDistractor),
      difficultyLevel: session.difficultyLevel,
      timestamp: rawTrial.timestamp ? new Date(rawTrial.timestamp).toISOString() : new Date().toISOString(),
      isSwitchTrial: Boolean(rawTrial.isSwitchTrial),
    };

    await adhdStorage.recordTrial(sessionId, trial);

    return NextResponse.json({
      ok: true,
      sessionId,
      trialNumber: trial.trialNumber,
      isCorrect: trial.isCorrect,
      reactionTimeMs: trial.reactionTimeMs,
      status: "recorded",
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to record trial." },
      { status: 500 }
    );
  }
}
