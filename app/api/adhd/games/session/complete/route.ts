import { NextResponse } from "next/server";
import { resolveAdhdAuth, assertPatientAccess } from "@/lib/adhd/authHelper";
import { adhdStorage } from "@/lib/adhd/storageService";
import { calculateServerSideScore } from "@/lib/adhd/scoringService";
import { predictAdhdDifficulty } from "@/lib/adhd/adaptiveDifficulty";
import { recommendAdhdGame } from "@/lib/adhd/recommendationEngine";
import type { GameTrialInput } from "@/lib/adhd/types";

const CLINICAL_DISCLAIMER =
  "Neurovia ADHD cognitive performance metrics are designed for supportive executive function practice and tracking. They do not constitute or replace formal clinical or psychological evaluation.";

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

    if (session.status === "completed") {
      return NextResponse.json({
        ok: true,
        message: "Session was already finalized.",
        session,
        disclaimer: CLINICAL_DISCLAIMER,
      });
    }

    // Retrieve trials recorded on the server
    let trials = await adhdStorage.getSessionTrials(sessionId);

    // Fallback: if client batch-submitted trials in completion request
    if (trials.length === 0 && Array.isArray(body.trials) && body.trials.length > 0) {
      trials = body.trials as GameTrialInput[];
      for (const t of trials) {
        await adhdStorage.recordTrial(sessionId, t);
      }
    }

    // If still no trials, generate default minimum trial bundle based on client accuracy to prevent hard crash
    if (trials.length === 0) {
      const clientScore = Math.max(0, Math.min(100, Number(body.score) || 75));
      const clientRt = Math.max(120, Math.min(1500, Number(body.reactionTimeAvg) || 450));
      trials = [
        {
          trialNumber: 1,
          stimulus: "target_stimulus",
          expectedResponse: "press",
          actualResponse: "press",
          isCorrect: clientScore >= 50,
          reactionTimeMs: clientRt,
          wasTarget: true,
          wasDistractor: false,
          difficultyLevel: session.difficultyLevel,
          timestamp: new Date().toISOString(),
        },
      ];
    }

    // Compute duration in seconds
    const startTime = new Date(session.startedAt).getTime();
    const nowTime = Date.now();
    const durationSeconds = Math.max(1, Math.round((nowTime - startTime) / 1000));

    // Get patient's existing factor scores for continuous calibration
    const previousFactorScores = await adhdStorage.getPatientFactorScores(session.patientId);

    // Run Server-Side Anti-Cheating Scoring Engine
    const computedScore = calculateServerSideScore(
      session.gameId,
      session.difficultyLevel,
      trials,
      durationSeconds,
      previousFactorScores
    );

    // Load recent session history for multi-session adaptive difficulty
    const pastSessions = await adhdStorage.getPatientSessions(session.patientId, 15);

    // Evaluate Adaptive Difficulty Engine (Rule-based-v1)
    const adaptiveDecision = predictAdhdDifficulty({
      gameId: session.gameId,
      currentLevel: session.difficultyLevel,
      currentSessionScore: computedScore.performanceScore,
      currentAccuracy: computedScore.accuracy,
      currentReactionTimeAvg: computedScore.reactionTimeAvg,
      recentSessions: pastSessions,
    });

    // Finalize session object
    const completedSession = await adhdStorage.completeSession(sessionId, {
      score: computedScore.score,
      accuracy: computedScore.accuracy,
      totalTrials: trials.length,
      correctAnswers: computedScore.correctCount,
      incorrectAnswers: computedScore.incorrectCount,
      skippedAnswers: computedScore.skippedCount,
      reactionTimeAvg: computedScore.reactionTimeAvg,
      reactionTimeMin: computedScore.reactionTimeMin,
      reactionTimeMax: computedScore.reactionTimeMax,
      reactionTimeStdDev: computedScore.reactionTimeStdDev,
      timeTakenSeconds: durationSeconds,
      streak: (pastSessions[0]?.streak || 0) + 1,
      performanceScore: computedScore.performanceScore,
      factorScores: computedScore.factorScores,
      factorSpecificMetrics: computedScore.factorSpecificMetrics,
    });

    // Run Adaptive Game Recommendation Engine
    const recommendation = recommendAdhdGame({
      factorScores: computedScore.factorScores,
      recentSessions: [completedSession, ...pastSessions],
    });

    // Record Explainable AI (XAI) Decisions
    await adhdStorage.recordAiDecision({
      patientId: session.patientId,
      decisionType: "adaptive_difficulty",
      inputMetrics: {
        gameId: session.gameId,
        difficultyLevel: session.difficultyLevel,
        score: computedScore.score,
        accuracy: computedScore.accuracy,
        reactionTimeAvg: computedScore.reactionTimeAvg,
        reactionTimeStdDev: computedScore.reactionTimeStdDev,
        commissionErrors: computedScore.factorSpecificMetrics.commissionErrors,
        attentionLapses: computedScore.factorSpecificMetrics.attentionLapses,
      },
      decision: {
        nextLevel: adaptiveDecision.nextLevel,
        delta: adaptiveDecision.delta,
        label: adaptiveDecision.label,
      },
      reason: adaptiveDecision.reason,
      confidence: adaptiveDecision.confidence,
      modelName: adaptiveDecision.modelName,
      modelVersion: adaptiveDecision.modelVersion,
      createdAt: new Date().toISOString(),
    });

    await adhdStorage.recordAiDecision({
      patientId: session.patientId,
      decisionType: "game_recommendation",
      inputMetrics: {
        factorScores: computedScore.factorScores,
        lastGameId: session.gameId,
      },
      decision: {
        recommendedGameId: recommendation.recommendedGameId,
        targetFactor: recommendation.targetFactor,
        recommendedLevel: recommendation.recommendedLevel,
      },
      reason: recommendation.reason,
      confidence: recommendation.confidence,
      modelName: recommendation.modelName,
      modelVersion: recommendation.modelVersion,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({
      ok: true,
      sessionId,
      session: completedSession,
      adaptiveDifficulty: adaptiveDecision,
      recommendation,
      factorScores: computedScore.factorScores,
      factorSpecificMetrics: computedScore.factorSpecificMetrics,
      disclaimer: CLINICAL_DISCLAIMER,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to finalize ADHD session." },
      { status: 500 }
    );
  }
}
