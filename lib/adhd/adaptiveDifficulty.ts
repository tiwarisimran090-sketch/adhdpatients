import type {
  AdaptiveDifficultyDecision,
  AdhdGameSession,
} from "./types";

export interface AdhdDifficultyPredictor {
  predict(input: {
    gameId: string;
    currentLevel: number;
    currentSessionScore: number;
    currentAccuracy: number;
    currentReactionTimeAvg: number;
    recentSessions: AdhdGameSession[];
  }): AdaptiveDifficultyDecision;
}

const clampLevel = (lvl: number): number => Math.max(1, Math.min(5, lvl));

/**
 * Transparent rule-based adaptive difficulty engine (Version rule-based-v1).
 * Evaluates performance stability across a multi-session moving window.
 */
export class RuleBasedAdhdDifficultyEngine implements AdhdDifficultyPredictor {
  readonly modelName = "adhd_adaptive_engine";
  readonly modelVersion = "rule-based-v1";

  predict(input: {
    gameId: string;
    currentLevel: number;
    currentSessionScore: number;
    currentAccuracy: number;
    currentReactionTimeAvg: number;
    recentSessions: AdhdGameSession[];
  }): AdaptiveDifficultyDecision {
    const {
      currentLevel,
      currentSessionScore,
      currentAccuracy,
      currentReactionTimeAvg,
      recentSessions,
    } = input;

    // Filter sessions matching this specific game
    const gameHistory = recentSessions
      .filter((s) => s.gameId === input.gameId && s.status === "completed")
      .slice(0, 5);

    // If insufficient history, require high immediate performance to advance from level 1
    if (gameHistory.length < 2) {
      if (currentSessionScore >= 88 && currentAccuracy >= 90 && currentLevel < 5) {
        return {
          nextLevel: clampLevel(currentLevel + 1),
          delta: 1,
          confidence: 0.75,
          label: "level_up",
          reason: `Initial session demonstrated mastery (Score: ${currentSessionScore}, Accuracy: ${currentAccuracy}%). Unlocking Level ${currentLevel + 1}.`,
          modelName: this.modelName,
          modelVersion: this.modelVersion,
          evaluatedAt: new Date().toISOString(),
        };
      }

      return {
        nextLevel: currentLevel,
        delta: 0,
        confidence: 0.70,
        label: "maintain",
        reason: `Baseline established at Level ${currentLevel}. Maintaining current parameters across initial sessions to assess consistency.`,
        modelName: this.modelName,
        modelVersion: this.modelVersion,
        evaluatedAt: new Date().toISOString(),
      };
    }

    // Multi-session window calculation
    const windowScores = [currentSessionScore, ...gameHistory.map((s) => s.performanceScore)];
    const avgScore = Math.round(windowScores.reduce((a, b) => a + b, 0) / windowScores.length);
    const windowAccuracies = [currentAccuracy, ...gameHistory.map((s) => s.accuracy)];
    const avgAccuracy = Math.round(windowAccuracies.reduce((a, b) => a + b, 0) / windowAccuracies.length);

    // Volatility check (standard deviation of scores)
    const scoreVariance = windowScores.reduce((sum, s) => sum + Math.pow(s - avgScore, 2), 0) / windowScores.length;
    const scoreStdDev = Math.round(Math.sqrt(scoreVariance));
    const isVolatile = scoreStdDev >= 20;

    // Commission error trends (if inhibitory control)
    const recentCommissionErrors = gameHistory.reduce(
      (sum, s) => sum + (s.factorSpecificMetrics?.commissionErrors || 0),
      0
    );

    // LEVEL UP CONDITION:
    // Sustained high accuracy (>= 82%), solid performance (>= 80), and low score volatility
    if (avgScore >= 80 && avgAccuracy >= 82 && !isVolatile && currentLevel < 5) {
      const nextLevel = clampLevel(currentLevel + 1);
      return {
        nextLevel,
        delta: 1,
        confidence: 0.88,
        label: "level_up",
        reason: `Consistent performance sustained across ${windowScores.length} sessions (Average Score: ${avgScore}%, Accuracy: ${avgAccuracy}%, Volatility: ±${scoreStdDev}pts). Advancing to Level ${nextLevel}.`,
        modelName: this.modelName,
        modelVersion: this.modelVersion,
        evaluatedAt: new Date().toISOString(),
      };
    }

    // LEVEL DOWN CONDITION:
    // Substantial struggle across sessions (average score < 50% or accuracy < 55%)
    if ((avgScore < 50 || avgAccuracy < 55) && currentLevel > 1) {
      const nextLevel = clampLevel(currentLevel - 1);
      return {
        nextLevel,
        delta: -1,
        confidence: 0.85,
        label: "level_down",
        reason: `Performance indication suggests fatigue or parameter overload (Average Score: ${avgScore}%, Accuracy: ${avgAccuracy}%). Reducing stimulus difficulty to Level ${nextLevel} to restore engagement.`,
        modelName: this.modelName,
        modelVersion: this.modelVersion,
        evaluatedAt: new Date().toISOString(),
      };
    }

    // MAINTAIN CONDITION:
    let maintainReason = `Performance is stable at Level ${currentLevel} (Average Score: ${avgScore}%, Accuracy: ${avgAccuracy}%).`;
    if (isVolatile) {
      maintainReason = `Performance shows variability (±${scoreStdDev}pts). Keeping Level ${currentLevel} steady to reinforce executive consistency.`;
    } else if (recentCommissionErrors > 8) {
      maintainReason = `Elevated commission errors detected (${recentCommissionErrors} recent false alarms). Keeping stimulus tempo at Level ${currentLevel} to practice response suppression.`;
    }

    return {
      nextLevel: currentLevel,
      delta: 0,
      confidence: 0.80,
      label: "maintain",
      reason: maintainReason,
      modelName: this.modelName,
      modelVersion: this.modelVersion,
      evaluatedAt: new Date().toISOString(),
    };
  }

  /**
   * Pre-extracts numerical feature vectors for future Random Forest / XGBoost model inference.
   */
  extractMlFeatures(input: {
    gameId: string;
    currentLevel: number;
    currentScore: number;
    currentAccuracy: number;
    currentReactionTimeAvg: number;
    recentSessions: AdhdGameSession[];
  }): number[] {
    const scores = input.recentSessions.map((s) => s.performanceScore);
    const rts = input.recentSessions.map((s) => s.reactionTimeAvg);
    const avgScore = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : input.currentScore;
    const avgRt = rts.length ? rts.reduce((a, b) => a + b, 0) / rts.length : input.currentReactionTimeAvg;

    return [
      input.currentLevel,
      input.currentScore,
      input.currentAccuracy,
      input.currentReactionTimeAvg,
      avgScore,
      avgRt,
      input.recentSessions.length,
    ];
  }
}

export const defaultDifficultyEngine = new RuleBasedAdhdDifficultyEngine();

export function predictAdhdDifficulty(input: {
  gameId: string;
  currentLevel: number;
  currentSessionScore: number;
  currentAccuracy: number;
  currentReactionTimeAvg: number;
  recentSessions: AdhdGameSession[];
}): AdaptiveDifficultyDecision {
  return defaultDifficultyEngine.predict(input);
}

export function evaluateAdaptiveDifficulty(input: {
  difficultyLevel: number;
  accuracy: number;
  commissionErrors?: number;
  omissionErrors?: number;
  reactionTimeAvg?: number;
  reactionTimeStdDev?: number;
  attentionLapses?: number;
}): {
  nextLevel: number;
  delta: number;
  label: string;
  reason: string;
  confidence: number;
} {
  const currentLevel = clampLevel(input.difficultyLevel);
  const accuracy = input.accuracy;
  const commission = input.commissionErrors || 0;

  if (accuracy >= 85 && commission <= 1 && currentLevel < 5) {
    return {
      nextLevel: currentLevel + 1,
      delta: 1,
      label: "level_up",
      reason: `High inhibitory control & accuracy (${accuracy}%) achieved. Advancing to Level ${currentLevel + 1}.`,
      confidence: 0.85,
    };
  }
  if (accuracy < 60 || commission >= 4) {
    return {
      nextLevel: Math.max(1, currentLevel - 1),
      delta: -1,
      label: "level_down",
      reason: `Elevated error rate (${commission} impulse errors). Adjusting difficulty to reinforce baseline control.`,
      confidence: 0.8,
    };
  }
  return {
    nextLevel: currentLevel,
    delta: 0,
    label: "maintain",
    reason: `Consistent performance at Level ${currentLevel}. Maintaining pacing to consolidate sustained attention.`,
    confidence: 0.75,
  };
}

