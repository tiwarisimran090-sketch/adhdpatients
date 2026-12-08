/**
 * Amnesia Memory Reinforcement & Cognitive Tracking Types
 *
 * Core Cognitive Dimensions:
 * 1. Short-Term Memory
 * 2. Long-Term Memory
 * 3. Immediate Recall
 * 4. Delayed Recall
 * 5. Recognition
 * 6. Visual Memory
 * 7. Verbal Memory
 * 8. Associative Memory
 * 9. Sequence Memory
 * 10. Orientation & Spatiotemporal Association
 */

export type AmnesiaMemoryFactor =
  | "short_term_memory"
  | "long_term_memory"
  | "recall"
  | "delayed_recall"
  | "recognition"
  | "visual_memory"
  | "verbal_memory"
  | "associative_memory"
  | "sequence_memory"
  | "orientation";

export const AMNESIA_ALL_FACTORS: AmnesiaMemoryFactor[] = [
  "short_term_memory",
  "long_term_memory",
  "recall",
  "delayed_recall",
  "recognition",
  "visual_memory",
  "verbal_memory",
  "associative_memory",
  "sequence_memory",
  "orientation",
];

export interface AmnesiaFactorScores {
  shortTermMemory: number;
  longTermMemory: number;
  recall: number;
  delayedRecall: number;
  recognition: number;
  visualMemory: number;
  verbalMemory: number;
  associativeMemory: number;
  sequenceMemory: number;
  orientation: number;
  overallMemoryScore: number;
}

export interface AmnesiaDifficultyConfig {
  level: number; // 1 to 50
  itemCount: number;
  displayDurationMs: number;
  delayDurationSeconds: number;
  distractorCount: number;
  hintsAllowed: number;
}

export interface AmnesiaGameMetadata {
  id: string;
  name: string;
  category: string;
  description: string;
  primaryFactor: AmnesiaMemoryFactor;
  secondaryFactors: AmnesiaMemoryFactor[];
  difficultyLevels: AmnesiaDifficultyConfig[];
}

export interface AmnesiaGameSession {
  id: string;
  patientId: string;
  gameId: string;
  gameName: string;
  condition: "amnesia";
  score: number; // 0 to 100
  accuracy: number; // 0 to 100%
  level: number; // 1 to 50
  durationSeconds: number;
  completedAt: string;
  metrics: {
    immediateRecallAccuracy?: number;
    delayedRecallAccuracy?: number;
    recognitionAccuracy?: number;
    verbalMemoryAccuracy?: number;
    associativeMemoryAccuracy?: number;
    responseTimeMs?: number;
    itemsRecalled?: number;
    totalItems?: number;
    hintsUsed?: number;
    falsePositives?: number;
  };
}

export interface AmnesiaRecommendation {
  recommendedGameId: string;
  recommendedGameName: string;
  targetFactor: AmnesiaMemoryFactor;
  suggestedLevel?: number;
  recommendedLevel?: number;
  rationale?: string;
  reason?: string;
  exerciseTip?: string;
}

export interface AmnesiaAiAnalysisOutput {
  overallMemoryScore: number;
  recallScore: number;
  recognitionScore: number;
  visualMemoryScore: number;
  verbalMemoryScore?: number;
  delayedRecallScore: number;
  shortTermMemoryScore: number;
  longTermMemoryScore: number;
  observation: string;
  recommendation: string;
  explanation: string[];
  disclaimer: string;
  trajectory?: "improving" | "stable" | "declining" | string;
  analyzedAt?: string;
}
