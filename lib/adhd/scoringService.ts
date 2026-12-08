import type {
  AdhdCognitiveFactor,
  FactorScores,
  FactorSpecificMetrics,
  GameTrialInput,
  AdhdGameMetadata,
} from "./types";
import { getAdhdGameMetadata } from "./gameCatalog";

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

const clamp = (val: number, min = 0, max = 100): number =>
  Math.max(min, Math.min(max, Math.round(val)));

/**
 * Validates trial inputs to prevent automated script injection and impossible data.
 */
export function validateGameTrials(trials: GameTrialInput[], metadata: AdhdGameMetadata): void {
  if (!Array.isArray(trials) || trials.length === 0) {
    throw new ValidationError("Game session must contain at least one completed trial.");
  }

  if (trials.length > 500) {
    throw new ValidationError("Exceeded maximum permitted trial count for a single session.");
  }

  let previousTimestamp = 0;
  for (let i = 0; i < trials.length; i++) {
    const trial = trials[i];

    if (typeof trial.trialNumber !== "number" || trial.trialNumber < 0) {
      throw new ValidationError(`Invalid trial number at index ${i}.`);
    }

    if (typeof trial.reactionTimeMs !== "number" || isNaN(trial.reactionTimeMs)) {
      throw new ValidationError(`Invalid reaction time at trial ${trial.trialNumber}.`);
    }

    // Reaction times < 80ms are physiologically implausible in human visual motor response
    if ((trial.reactionTimeMs > 0 && trial.reactionTimeMs < 80) || trial.reactionTimeMs < 0 || trial.reactionTimeMs > 60000) {
      throw new ValidationError(`Reaction time ${trial.reactionTimeMs}ms at trial ${trial.trialNumber} is outside valid physiological boundaries.`);
    }

    if (trial.difficultyLevel < 1 || trial.difficultyLevel > 50) {
      throw new ValidationError(`Difficulty level ${trial.difficultyLevel} at trial ${trial.trialNumber} is invalid.`);
    }

    const currentTimestamp = new Date(trial.timestamp).getTime();
    if (isNaN(currentTimestamp)) {
      throw new ValidationError(`Invalid trial timestamp at trial ${trial.trialNumber}.`);
    }

    if (previousTimestamp > 0 && currentTimestamp < previousTimestamp - 1000) {
      throw new ValidationError(`Trial timestamps must be strictly monotonic at trial ${trial.trialNumber}.`);
    }
    previousTimestamp = currentTimestamp;
  }
}

export interface ComputedSessionScore {
  score: number; // 0 - 100
  accuracy: number; // 0 - 100%
  performanceScore: number; // 0 - 100 normalized
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  reactionTimeAvg: number;
  reactionTimeMin: number;
  reactionTimeMax: number;
  reactionTimeStdDev: number;
  factorSpecificMetrics: FactorSpecificMetrics;
  factorScores: FactorScores;
}

/**
 * Server-side verified scoring engine.
 * Computes official game performance and factor scores directly from validated trials.
 */
export function calculateServerSideScore(
  gameId: string,
  difficultyLevel: number,
  trials: GameTrialInput[],
  durationSeconds: number,
  baselineFactorScores?: Partial<FactorScores>
): ComputedSessionScore {
  const metadata = getAdhdGameMetadata(gameId);
  if (!metadata) {
    throw new ValidationError(`Unknown ADHD game ID: ${gameId}`);
  }

  validateGameTrials(trials, metadata);

  const totalTrials = trials.length;
  let correctCount = 0;
  let incorrectCount = 0;
  let skippedCount = 0;
  let commissionErrors = 0; // Pressed on No-Go / Non-target
  let omissionErrors = 0;   // Missed a target
  let distractorErrors = 0;
  let ruleSwitchErrors = 0;

  const validReactionTimes: number[] = [];
  const switchTrialRts: number[] = [];
  const repeatTrialRts: number[] = [];

  for (const trial of trials) {
    if (trial.isCorrect) {
      correctCount++;
    } else {
      incorrectCount++;
    }

    if (trial.reactionTimeMs >= 80) {
      validReactionTimes.push(trial.reactionTimeMs);
    }

    // Specific error classification
    if (trial.wasTarget && !trial.isCorrect) {
      omissionErrors++;
    }
    if (!trial.wasTarget && !trial.isCorrect) {
      commissionErrors++;
    }
    if (trial.wasDistractor && !trial.isCorrect) {
      distractorErrors++;
    }
    if (trial.isSwitchTrial && !trial.isCorrect) {
      ruleSwitchErrors++;
    }

    // Switch cost latency tracking
    if (trial.isCorrect && trial.reactionTimeMs >= 80) {
      if (trial.isSwitchTrial) {
        switchTrialRts.push(trial.reactionTimeMs);
      } else {
        repeatTrialRts.push(trial.reactionTimeMs);
      }
    }
  }

  const accuracy = Math.round((correctCount / totalTrials) * 100);

  // RT Statistics
  const reactionTimeMin = validReactionTimes.length ? Math.min(...validReactionTimes) : 0;
  const reactionTimeMax = validReactionTimes.length ? Math.max(...validReactionTimes) : 0;
  const reactionTimeAvg = validReactionTimes.length
    ? Math.round(validReactionTimes.reduce((a, b) => a + b, 0) / validReactionTimes.length)
    : 0;

  // RT Standard Deviation (indicator of cognitive volatility / attentional lapses)
  const variance = validReactionTimes.length > 1
    ? validReactionTimes.reduce((sum, rt) => sum + Math.pow(rt - reactionTimeAvg, 2), 0) / (validReactionTimes.length - 1)
    : 0;
  const reactionTimeStdDev = Math.round(Math.sqrt(variance));

  // Attention Lapses: Trials where RT > 2.0x average RT
  const lapseThreshold = reactionTimeAvg * 2.0;
  const attentionLapses = validReactionTimes.filter((rt) => rt > lapseThreshold && rt > 700).length;

  // Switch Cost in milliseconds
  const avgSwitchRt = switchTrialRts.length ? switchTrialRts.reduce((a, b) => a + b, 0) / switchTrialRts.length : 0;
  const avgRepeatRt = repeatTrialRts.length ? repeatTrialRts.reduce((a, b) => a + b, 0) / repeatTrialRts.length : 0;
  const switchCostMs = avgSwitchRt && avgRepeatRt ? Math.max(0, Math.round(avgSwitchRt - avgRepeatRt)) : 0;

  // Vigilance Decrement (drop in accuracy from 1st half of trials to 2nd half)
  const halfIdx = Math.floor(trials.length / 2);
  const firstHalfCorrect = trials.slice(0, halfIdx).filter((t) => t.isCorrect).length;
  const secondHalfCorrect = trials.slice(halfIdx).filter((t) => t.isCorrect).length;
  const firstHalfAcc = halfIdx > 0 ? firstHalfCorrect / halfIdx : 1;
  const secondHalfAcc = (totalTrials - halfIdx) > 0 ? secondHalfCorrect / (totalTrials - halfIdx) : 1;
  const vigilanceDecrement = Math.max(0, Math.round((firstHalfAcc - secondHalfAcc) * 100));

  // Factor Specific Metrics Bundle
  const factorSpecificMetrics: FactorSpecificMetrics = {
    commissionErrors,
    omissionErrors,
    distractorErrors,
    ruleSwitchErrors,
    switchCostMs,
    attentionLapses,
    reactionTimeStdDev,
    vigilanceDecrement,
    planningAccuracy: metadata.primaryFactor === "executive_function" ? accuracy : undefined,
  };

  // --- Normalized Performance Score Calculation (0 - 100) ---
  let rawPerformanceScore = accuracy;

  switch (metadata.scoringMethod) {
    case "inhibition_weighted": {
      // Go/No-Go: Commission errors (pressing on No-Go) carry a 3x penalty vs omission
      const noGoTrials = trials.filter((t) => !t.wasTarget).length;
      const goTrials = trials.filter((t) => t.wasTarget).length;
      const falseAlarmRate = noGoTrials > 0 ? commissionErrors / noGoTrials : 0;
      const hitRate = goTrials > 0 ? (goTrials - omissionErrors) / goTrials : 0;

      // D-prime style discriminability proxy
      const discriminability = Math.max(0, (hitRate - falseAlarmRate * 1.5)) * 100;
      const speedBonus = reactionTimeAvg > 0 && reactionTimeAvg < 550 ? 5 : 0;
      rawPerformanceScore = discriminability * 0.9 + speedBonus + (difficultyLevel * 2);
      break;
    }

    case "flexibility_switch_cost": {
      // Rule Switch: Penalizes switch cost latency and perseveration errors
      const switchCostPenalty = Math.min(25, Math.round(switchCostMs / 30));
      const perseverationPenalty = ruleSwitchErrors * 4;
      rawPerformanceScore = accuracy - switchCostPenalty - perseverationPenalty + (difficultyLevel * 3);
      break;
    }

    case "working_memory_span": {
      // Sequence Recall: scales with sequence span achieved
      const maxSequenceLength = Math.max(
        ...trials.filter((t) => t.isCorrect).map((t) => {
          const num = Number(t.stimulus.split("").filter((c) => /\d/.test(c)).length);
          return isNaN(num) || num === 0 ? 3 : num;
        }),
        difficultyLevel + 2
      );
      factorSpecificMetrics.memorySpanAchieved = maxSequenceLength;
      rawPerformanceScore = (accuracy * 0.7) + (maxSequenceLength * 5) + (difficultyLevel * 2);
      break;
    }

    case "executive_planning": {
      // Task Planner: Penalizes missed priorities and overtime
      const deadlinePenalty = durationSeconds > (metadata.difficultyLevels[difficultyLevel - 1]?.timeLimitSeconds || 90) ? 10 : 0;
      rawPerformanceScore = accuracy - deadlinePenalty + (difficultyLevel * 2);
      break;
    }

    case "stroop_interference": {
      // Stroop: Measures inhibitory efficiency under cognitive interference
      const conflictTrials = trials.filter((t) => t.stimulus.includes("vs") || t.isSwitchTrial);
      const conflictAccuracy = conflictTrials.length > 0
        ? (conflictTrials.filter((t) => t.isCorrect).length / conflictTrials.length) * 100
        : accuracy;
      rawPerformanceScore = (accuracy * 0.5) + (conflictAccuracy * 0.5) + (difficultyLevel * 2);
      break;
    }

    case "impulse_delay": {
      // Impulse Control: Withholding premature responses and stop-signal compliance
      const commissionPenalty = commissionErrors * 8;
      const waitBonus = reactionTimeAvg > 800 ? 5 : 0;
      rawPerformanceScore = accuracy - commissionPenalty + waitBonus + (difficultyLevel * 2);
      break;
    }

    case "accuracy_rt_balanced":
    default: {
      // Continuous Focus / Distractor Challenge / Rapid Match
      const lapsePenalty = attentionLapses * 3;
      const speedEfficiency = reactionTimeAvg > 0 ? Math.max(0, Math.min(20, Math.round((1200 - reactionTimeAvg) / 35))) : 0;
      rawPerformanceScore = (accuracy * 0.8) + speedEfficiency - lapsePenalty + (difficultyLevel * 2);
      break;
    }
  }

  const performanceScore = clamp(rawPerformanceScore);

  // --- Derive Factor Scores (10 Dimensions, 0 - 100) ---
  const currentFactorScore = performanceScore;
  const factorScores: FactorScores = {
    sustained_attention: baselineFactorScores?.sustained_attention ?? 70,
    selective_attention: baselineFactorScores?.selective_attention ?? 70,
    working_memory: baselineFactorScores?.working_memory ?? 70,
    impulse_control: baselineFactorScores?.impulse_control ?? 70,
    response_inhibition: baselineFactorScores?.response_inhibition ?? 70,
    processing_speed: baselineFactorScores?.processing_speed ?? 70,
    task_switching: baselineFactorScores?.task_switching ?? 70,
    cognitive_flexibility: baselineFactorScores?.cognitive_flexibility ?? 70,
    focus: baselineFactorScores?.focus ?? 70,
    response_consistency: baselineFactorScores?.response_consistency ?? 70,
    executive_function: baselineFactorScores?.executive_function ?? 70,
    inhibitory_control: baselineFactorScores?.inhibitory_control ?? 70,
    response_accuracy: baselineFactorScores?.response_accuracy ?? 70,
    time_management: baselineFactorScores?.time_management ?? 70,
  };

  // Update primary factor directly
  factorScores[metadata.primaryFactor] = currentFactorScore;
  if (metadata.primaryFactor === "response_inhibition" || metadata.primaryFactor === "impulse_control") {
    factorScores.inhibitory_control = currentFactorScore;
  }

  // Update secondary factors with weighted correlation
  for (const sec of metadata.secondaryFactors) {
    if (sec === "response_accuracy") {
      factorScores.response_accuracy = clamp(accuracy);
    } else if (sec === "processing_speed") {
      const speedScore = reactionTimeAvg > 0 ? clamp(Math.round(100 - (reactionTimeAvg / 15))) : 70;
      factorScores.processing_speed = speedScore;
    } else if (sec === "time_management") {
      const timeScore = clamp(100 - (attentionLapses * 8));
      factorScores.time_management = timeScore;
    } else if (sec === "response_consistency") {
      const consistencyScore = clamp(100 - Math.round((reactionTimeStdDev || 0) / 10));
      factorScores.response_consistency = consistencyScore;
    } else {
      const prevSec = factorScores[sec] ?? 70;
      factorScores[sec] = clamp(Math.round(prevSec * 0.4 + currentFactorScore * 0.6));
      if (sec === "response_inhibition" || sec === "impulse_control") {
        factorScores.inhibitory_control = factorScores[sec];
      }
    }
  }

  return {
    score: performanceScore,
    accuracy,
    performanceScore,
    correctCount,
    incorrectCount,
    skippedCount,
    reactionTimeAvg,
    reactionTimeMin,
    reactionTimeMax,
    reactionTimeStdDev,
    factorSpecificMetrics,
    factorScores,
  };
}
