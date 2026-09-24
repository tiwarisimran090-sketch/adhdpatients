import type {
  AdhdCognitiveFactor,
  FactorScores,
  GameRecommendation,
  AdhdGameSession,
} from "./types";
import { ADHD_GAME_CATALOG, getAllAdhdGames } from "./gameCatalog";

export interface AdhdRecommendationEngine {
  recommend(input: {
    factorScores: FactorScores;
    recentSessions: AdhdGameSession[];
    gameLevels?: Record<string, number>;
  }): GameRecommendation;
}

export const ADHD_CLINICAL_RECOMMENDATION_DISCLAIMER =
  "This automated game recommendation is designed for supportive cognitive training and engagement, not as a clinical prescription or medical diagnosis.";

export class RuleBasedAdhdRecommendationEngine implements AdhdRecommendationEngine {
  readonly modelName = "adhd_recommender";
  readonly modelVersion = "rule-based-v1";

  recommend(input: {
    factorScores: FactorScores;
    recentSessions: AdhdGameSession[];
    gameLevels?: Record<string, number>;
  }): GameRecommendation {
    const { factorScores, recentSessions, gameLevels = {} } = input;
    const allGames = getAllAdhdGames();

    // 1. Identify weakest cognitive factors
    const factorEntries = Object.entries(factorScores) as [AdhdCognitiveFactor, number][];
    factorEntries.sort((a, b) => a[1] - b[1]);

    const weakestFactor = factorEntries[0]?.[0] || "inhibitory_control";
    const weakestScore = factorEntries[0]?.[1] || 70;

    // 2. Identify the immediately previous completed game to prevent consecutive repetition
    const lastSession = recentSessions[0];
    const lastGameId = lastSession?.gameId;

    // 3. Filter candidate games that target the weakest factor (either as primary or secondary)
    let candidateGames = allGames.filter((g) =>
      g.primaryFactor === weakestFactor || g.secondaryFactors.includes(weakestFactor)
    );

    // Filter out the last played game to maintain game variety (anti-repetition guard)
    const diverseCandidates = candidateGames.filter((g) => g.id !== lastGameId);
    if (diverseCandidates.length > 0) {
      candidateGames = diverseCandidates;
    }

    // Fallback if no specific candidates match
    if (candidateGames.length === 0) {
      candidateGames = allGames.filter((g) => g.id !== lastGameId);
    }
    if (candidateGames.length === 0) {
      candidateGames = allGames;
    }

    // Select the best candidate (prefer primary factor match)
    const bestGame =
      candidateGames.find((g) => g.primaryFactor === weakestFactor) ||
      candidateGames[0] ||
      ADHD_GAME_CATALOG.go_no_go;

    // Determine appropriate difficulty level
    const currentLevel = gameLevels[bestGame.id] || 1;

    // Check fatigue indicator: if >= 5 sessions played in past 60 minutes
    const oneHourAgo = Date.now() - 3600000;
    const recentHourSessions = recentSessions.filter(
      (s) => new Date(s.startedAt).getTime() > oneHourAgo
    );
    const isFatigued = recentHourSessions.length >= 4;

    let confidence = 0.82;
    let reason = "";

    const factorNameReadable = weakestFactor.replace(/_/g, " ");

    if (isFatigued) {
      confidence = 0.76;
      reason = `Multiple cognitive training blocks completed recently. Recommending ${bestGame.name} at a steady pace to reinforce ${factorNameReadable} while avoiding cognitive fatigue.`;
    } else if (lastGameId && lastGameId !== bestGame.id) {
      reason = `Your performance indicators show an opportunity to strengthen ${factorNameReadable} (${weakestScore}%). ${bestGame.name} was selected to train this skill while providing variety after ${ADHD_GAME_CATALOG[lastGameId]?.name || "your previous game"}.`;
    } else {
      reason = `Targeting ${factorNameReadable} (${weakestScore}%) with ${bestGame.name} to build sustained executive endurance.`;
    }

    return {
      recommendedGameId: bestGame.id,
      recommendedGameName: bestGame.name,
      targetFactor: weakestFactor,
      recommendedLevel: currentLevel,
      confidence,
      reason,
      disclaimer: ADHD_CLINICAL_RECOMMENDATION_DISCLAIMER,
      modelName: this.modelName,
      modelVersion: this.modelVersion,
    };
  }
}

export const defaultRecommendationEngine = new RuleBasedAdhdRecommendationEngine();

export function recommendAdhdGame(input: {
  factorScores: FactorScores;
  recentSessions: AdhdGameSession[];
  gameLevels?: Record<string, number>;
}): GameRecommendation {
  return defaultRecommendationEngine.recommend(input);
}
