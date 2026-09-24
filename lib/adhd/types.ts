/**
 * ADHD Cognitive Training & Analytics Backend Types
 *
 * Core Cognitive Dimensions:
 * 1. Sustained Attention
 * 2. Selective Attention
 * 3. Inhibitory Control / Impulse Control
 * 4. Working Memory
 * 5. Cognitive Flexibility
 * 6. Executive Function
 *
 * Secondary Dimensions:
 * 7. Processing Speed
 * 8. Response Accuracy
 * 9. Time Management
 */

export type AdhdCoreFactor =
  | "sustained_attention"
  | "selective_attention"
  | "inhibitory_control"
  | "working_memory"
  | "cognitive_flexibility"
  | "executive_function";

export type AdhdSecondaryFactor =
  | "processing_speed"
  | "response_accuracy"
  | "time_management";

export type AdhdCognitiveFactor = AdhdCoreFactor | AdhdSecondaryFactor;

export const ADHD_ALL_FACTORS: AdhdCognitiveFactor[] = [
  "sustained_attention",
  "selective_attention",
  "inhibitory_control",
  "working_memory",
  "cognitive_flexibility",
  "executive_function",
  "processing_speed",
  "response_accuracy",
  "time_management",
];

export type FactorScores = Record<AdhdCognitiveFactor, number>;

export type SessionStatus =
  | "created"
  | "started"
  | "in_progress"
  | "completed"
  | "abandoned";

export interface GameDifficultyConfig {
  level: number; // 1 to 5
  timeLimitSeconds: number;
  trialCount: number;
  stimulusDurationMs: number;
  interStimulusIntervalMs: number;
  distractorDensity: number; // 0.0 to 1.0
  parameters: Record<string, unknown>;
}

export interface AdhdGameMetadata {
  id: string;
  name: string;
  category: string;
  description: string;
  primaryFactor: AdhdCognitiveFactor;
  secondaryFactors: AdhdCognitiveFactor[];
  difficultyLevels: GameDifficultyConfig[];
  scoringMethod: "inhibition_weighted" | "accuracy_rt_balanced" | "working_memory_span" | "flexibility_switch_cost" | "executive_planning";
}

export interface GameTrialInput {
  trialNumber: number;
  stimulus: string;
  expectedResponse: string;
  actualResponse: string;
  isCorrect: boolean;
  reactionTimeMs: number;
  wasTarget: boolean;
  wasDistractor: boolean;
  difficultyLevel: number;
  timestamp: string;
  isSwitchTrial?: boolean;
}

export interface FactorSpecificMetrics {
  commissionErrors?: number; // False alarms (pressed when should not have)
  omissionErrors?: number;   // Misses (failed to press target)
  distractorErrors?: number;
  ruleSwitchErrors?: number;
  switchCostMs?: number;     // RT difference between switch and repeat trials
  memorySpanAchieved?: number;
  planningAccuracy?: number;
  attentionLapses?: number;  // Count of reaction times > 2x average RT
  reactionTimeStdDev?: number; // Indicator of attention volatility
  vigilanceDecrement?: number; // Drop in accuracy from first half to second half
}

export interface AdhdGameSession {
  id: string;
  patientId: string;
  gameId: string;
  condition: "adhd";
  status: SessionStatus;
  startedAt: string;
  completedAt?: string;
  difficultyLevel: number; // 1 to 5
  score: number; // 0 to 100
  accuracy: number; // 0 to 100%
  totalTrials: number;
  correctAnswers: number;
  incorrectAnswers: number;
  skippedAnswers: number;
  reactionTimeAvg: number;
  reactionTimeMin: number;
  reactionTimeMax: number;
  reactionTimeStdDev: number;
  timeTakenSeconds: number;
  streak: number;
  performanceScore: number; // 0 to 100 normalized score
  factorScores: FactorScores;
  factorSpecificMetrics: FactorSpecificMetrics;
  trials?: GameTrialInput[];
}

export interface AdaptiveDifficultyDecision {
  nextLevel: number; // 1 to 5
  delta: -1 | 0 | 1;
  confidence: number; // 0.0 to 1.0
  label: "maintain" | "level_up" | "level_down";
  reason: string;
  modelName: string;
  modelVersion: string;
  evaluatedAt: string;
}

export interface GameRecommendation {
  recommendedGameId: string;
  recommendedGameName: string;
  targetFactor: AdhdCognitiveFactor;
  recommendedLevel: number;
  confidence: number;
  reason: string;
  disclaimer: string;
  modelName: string;
  modelVersion: string;
}

export interface AiDecisionRecord {
  id: string;
  patientId: string;
  decisionType: "adaptive_difficulty" | "game_recommendation";
  inputMetrics: Record<string, unknown>;
  decision: Record<string, unknown>;
  reason: string;
  confidence: number;
  modelName: string;
  modelVersion: string;
  createdAt: string;
}

export interface TimeSeriesTrend {
  factor: AdhdCognitiveFactor;
  currentScore: number;
  previousScore: number;
  changePct: number;
  trajectory: "improving" | "stable" | "declining";
  description: string;
}

export interface AdhdPatientProgressSummary {
  patientId: string;
  overallPerformanceScore: number;
  factorScores: FactorScores;
  activeStreakDays: number;
  totalSessionsCompleted: number;
  totalFocusMinutes: number;
  recentSessions: AdhdGameSession[];
  gameLevels: Record<string, number>;
  factorTrends: TimeSeriesTrend[];
  recommendedGame: GameRecommendation;
  disclaimer: string;
}
