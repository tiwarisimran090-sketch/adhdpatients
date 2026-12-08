/**
 * ADHD Cognitive Training & Analytics Backend Types
 *
 * Core Cognitive Dimensions:
 * 1. Sustained Attention
 * 2. Selective Attention
 * 3. Working Memory
 * 4. Impulse Control
 * 5. Response Inhibition
 * 6. Processing Speed
 * 7. Task Switching
 * 8. Cognitive Flexibility
 * 9. Focus
 * 10. Response Consistency
 */

export type AdhdCoreFactor =
  | "sustained_attention"
  | "selective_attention"
  | "working_memory"
  | "impulse_control"
  | "response_inhibition"
  | "processing_speed"
  | "task_switching"
  | "cognitive_flexibility"
  | "focus"
  | "response_consistency";

export type AdhdSecondaryFactor =
  | "executive_function"
  | "inhibitory_control"
  | "response_accuracy"
  | "time_management";

export type AdhdCognitiveFactor = AdhdCoreFactor | AdhdSecondaryFactor;

export const ADHD_ALL_FACTORS: AdhdCognitiveFactor[] = [
  "sustained_attention",
  "selective_attention",
  "working_memory",
  "impulse_control",
  "response_inhibition",
  "processing_speed",
  "task_switching",
  "cognitive_flexibility",
  "focus",
  "response_consistency",
  "executive_function",
  "inhibitory_control",
  "response_accuracy",
  "time_management",
];

export type FactorScores = Record<AdhdCognitiveFactor, number>;

export interface AdhdFactorScoresDto {
  sustainedAttention: number;
  selectiveAttention: number;
  workingMemory: number;
  impulseControl: number;
  responseInhibition: number;
  processingSpeed: number;
  taskSwitching: number;
  cognitiveFlexibility: number;
  focus: number;
  responseConsistency: number;
  overallScore: number;
}

export type SessionStatus =
  | "created"
  | "started"
  | "in_progress"
  | "completed"
  | "abandoned";

export interface GameDifficultyConfig {
  level: number; // 1 to 50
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
  scoringMethod:
    | "inhibition_weighted"
    | "accuracy_rt_balanced"
    | "working_memory_span"
    | "flexibility_switch_cost"
    | "executive_planning"
    | "stroop_interference"
    | "impulse_delay";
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
  stroopInterferenceMs?: number;
  delayEfficiency?: number;
}

export interface AdhdGameSession {
  id: string;
  patientId: string;
  gameId: string;
  gameName?: string;
  condition: "adhd";
  status: SessionStatus;
  startedAt: string;
  completedAt?: string;
  difficultyLevel: number; // 1 to 50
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
  // Phase 3 aliases and backward compatibility
  level?: number; // 1 to 50
  factorImpact?: Partial<FactorScores>;
  metrics?: FactorSpecificMetrics;
  averageReactionTimeMs?: number;
  accuracyPercentage?: number;
  durationSeconds?: number;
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

export interface AdaptiveDifficultyDecision {
  previousLevel?: number;
  nextLevel: number;
  decisionDelta?: number;
  delta?: number;
  label?: "level_up" | "level_down" | "maintain" | string;
  confidence: number;
  reason: string;
  modelName?: string;
  modelVersion?: string;
  evaluatedAt?: string;
  featureAttributions?: Record<string, number>;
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
  // Phase 3 aliases and backward compatibility
  gameId?: string;
  gameName?: string;
  recommendedDifficultyLevel?: number;
  rationale?: string;
  expectedBenefit?: string;
}

export interface AiDecisionRecord {
  id: string;
  patientId: string;
  decisionType?: "adaptive_difficulty" | "game_recommendation" | string;
  confidence: number;
  inputMetrics?: Record<string, unknown>;
  decision?: Record<string, unknown>;
  reason?: string;
  modelName?: string;
  modelVersion?: string;
  createdAt?: string;
  // Phase 3 aliases and backward compatibility
  gameId?: string;
  previousLevel?: number;
  nextLevel?: number;
  rationale?: string;
  factorAttributions?: Record<string, number>;
  timestamp?: string;
}

export interface TimeSeriesTrend {
  trajectory: "improving" | "stable" | "declining";
  slope?: number;
  baselineScore?: number;
  latestScore?: number;
  currentScore?: number;
  previousScore?: number;
  changePct?: number;
  description?: string;
  confidenceInterval?: [number, number];
  dataPointCount?: number;
  factor?: AdhdCognitiveFactor | string;
}

export interface AdhdAdaptiveDecision {
  id: number;
  activity: string;
  score: number;
  playedLevel: number;
  nextLevel: number;
  delta: number;
  confidence: number;
  label: string;
  title: string;
  reason: string;
  completedAt: string;
  model: string;
}
