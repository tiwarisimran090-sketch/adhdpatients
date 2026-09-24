import { NextResponse } from "next/server";
import { resolveAdhdAuth } from "@/lib/adhd/authHelper";
import { getAdhdGameMetadata } from "@/lib/adhd/gameCatalog";
import { adhdStorage } from "@/lib/adhd/storageService";

export async function POST(request: Request) {
  try {
    const auth = await resolveAdhdAuth(request);
    const body = await request.json().catch(() => ({}));

    const gameId = String(body.gameId || "").trim();
    if (!gameId) {
      return NextResponse.json({ error: "Field 'gameId' is required." }, { status: 400 });
    }

    const game = getAdhdGameMetadata(gameId);
    if (!game) {
      return NextResponse.json({ error: `ADHD game '${gameId}' is not recognized.` }, { status: 404 });
    }

    // Determine target patient: patient can only start for themselves unless caregiver/specialist specified
    let targetPatientId = auth.userId;
    if ((auth.isCaregiver || auth.isSpecialist) && body.patientId) {
      targetPatientId = String(body.patientId).trim();
    }

    // Determine level: clamped 1 to 5
    let level = 1;
    if (typeof body.requestedLevel === "number") {
      level = Math.max(1, Math.min(5, Math.round(body.requestedLevel)));
    } else {
      // Find latest difficulty level from previous sessions for this game
      const pastSessions = await adhdStorage.getPatientSessions(targetPatientId, 10);
      const gameSessions = pastSessions.filter((s) => s.gameId === gameId && s.status === "completed");
      if (gameSessions.length > 0) {
        level = gameSessions[0].difficultyLevel;
      }
    }

    const config = game.difficultyLevels.find((d) => d.level === level) || game.difficultyLevels[0];

    const session = await adhdStorage.createSession({
      patientId: targetPatientId,
      gameId,
      difficultyLevel: level,
    });

    return NextResponse.json({
      ok: true,
      sessionId: session.id,
      patientId: targetPatientId,
      gameId: game.id,
      gameName: game.name,
      category: game.category,
      difficultyLevel: level,
      levelConfig: config,
      startedAt: session.startedAt,
      scoringMethod: game.scoringMethod,
      primaryFactor: game.primaryFactor,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to start ADHD game session." },
      { status: 500 }
    );
  }
}
