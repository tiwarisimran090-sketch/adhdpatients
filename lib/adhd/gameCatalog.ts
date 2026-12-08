import type { AdhdGameMetadata, GameDifficultyConfig } from "./types";
import { getLevelDifficulty } from "../games/levelEngine";

// Dynamically generate 50 levels for any ADHD game
function build50AdhdLevels(gameId: string): GameDifficultyConfig[] {
  return Array.from({ length: 50 }, (_, i) => {
    const lvl = i + 1;
    const diff = getLevelDifficulty(gameId, lvl);
    return {
      level: lvl,
      timeLimitSeconds: Math.min(180, 60 + lvl * 2),
      trialCount: Math.min(60, 20 + lvl),
      stimulusDurationMs: diff.responseWindowMs,
      interStimulusIntervalMs: Math.max(400, 1500 - lvl * 18),
      distractorDensity: diff.distractorDensity,
      parameters: {
        conflictRate: diff.conflictRate,
        gridDimension: diff.gridDimension,
        itemCount: diff.itemCount,
        complexityLabel: diff.complexityLabel,
      },
    };
  });
}

export const ADHD_GAME_CATALOG: Record<string, AdhdGameMetadata> = {
  go_no_go: {
    id: "go_no_go",
    name: "Go No-Go",
    category: "Response Inhibition",
    description:
      "Rapid visual stimulus response test. Tap quickly for Go stimuli while strictly withholding responses for No-Go stimuli. Measures impulse inhibition and commission errors.",
    primaryFactor: "response_inhibition",
    secondaryFactors: [
      "sustained_attention",
      "impulse_control",
      "processing_speed",
      "response_consistency",
    ],
    scoringMethod: "inhibition_weighted",
    difficultyLevels: build50AdhdLevels("go_no_go"),
  },

  continuous_focus: {
    id: "continuous_focus",
    name: "Attention Tracker",
    category: "Sustained Attention",
    description:
      "Prolonged attention tracking. Monitor a central stream of signals over time and flag critical occurrences. Measures vigilance decrement and attention lapses.",
    primaryFactor: "sustained_attention",
    secondaryFactors: [
      "focus",
      "response_consistency",
      "processing_speed",
    ],
    scoringMethod: "accuracy_rt_balanced",
    difficultyLevels: build50AdhdLevels("continuous_focus"),
  },

  target_hunt: {
    id: "target_hunt",
    name: "Focus Find",
    category: "Selective Attention",
    description:
      "Locate target objects in high-density visual search arrays. Measures visual filtering, selective visual attention, and distractor rejection.",
    primaryFactor: "selective_attention",
    secondaryFactors: [
      "focus",
      "processing_speed",
      "working_memory",
    ],
    scoringMethod: "accuracy_rt_balanced",
    difficultyLevels: build50AdhdLevels("target_hunt"),
  },

  distractor_challenge: {
    id: "distractor_challenge",
    name: "Distraction Defender",
    category: "Distraction Resistance",
    description:
      "Maintain central fixation and perform cognitive tasks while moving visual and auditory peripheral distractors attempt to draw attention away.",
    primaryFactor: "focus",
    secondaryFactors: [
      "selective_attention",
      "sustained_attention",
      "impulse_control",
    ],
    scoringMethod: "accuracy_rt_balanced",
    difficultyLevels: build50AdhdLevels("distractor_challenge"),
  },

  sequence_recall: {
    id: "sequence_recall",
    name: "Working Memory Grid",
    category: "Working Memory",
    description:
      "Observe spatial and sequential patterns, hold them in working memory, and reproduce them in forward or reverse order under time pressure.",
    primaryFactor: "working_memory",
    secondaryFactors: [
      "focus",
      "processing_speed",
      "cognitive_flexibility",
    ],
    scoringMethod: "working_memory_span",
    difficultyLevels: build50AdhdLevels("sequence_recall"),
  },

  rule_switch: {
    id: "rule_switch",
    name: "Task Switch",
    category: "Cognitive Flexibility",
    description:
      "Sort multidimensional cards where sorting criteria (color vs shape vs number) alternate unpredictably. Measures task switching latency and perseveration.",
    primaryFactor: "task_switching",
    secondaryFactors: [
      "cognitive_flexibility",
      "processing_speed",
      "working_memory",
    ],
    scoringMethod: "flexibility_switch_cost",
    difficultyLevels: build50AdhdLevels("rule_switch"),
  },

  task_planner: {
    id: "task_planner",
    name: "Rule Change",
    category: "Executive Function",
    description:
      "Sequence multiple goal-oriented steps to complete complex daily missions under shifting resource and time constraints. Measures organizational planning.",
    primaryFactor: "cognitive_flexibility",
    secondaryFactors: [
      "working_memory",
      "task_switching",
      "executive_function",
    ],
    scoringMethod: "executive_planning",
    difficultyLevels: build50AdhdLevels("task_planner"),
  },

  rapid_match: {
    id: "rapid_match",
    name: "Reaction Rush",
    category: "Processing Speed",
    description:
      "High-speed pattern discrimination. Determine if rapidly flashing stimulus pairs are identical or different before the countdown expires.",
    primaryFactor: "processing_speed",
    secondaryFactors: [
      "response_consistency",
      "focus",
      "selective_attention",
    ],
    scoringMethod: "accuracy_rt_balanced",
    difficultyLevels: build50AdhdLevels("rapid_match"),
  },

  stroop_challenge: {
    id: "stroop_challenge",
    name: "Stroop Challenge",
    category: "Cognitive Interference",
    description:
      "Classic color-word conflict test. Identify the ink color of color-words while suppressing the automatic reading of the word text.",
    primaryFactor: "impulse_control",
    secondaryFactors: [
      "response_inhibition",
      "selective_attention",
      "processing_speed",
    ],
    scoringMethod: "stroop_interference",
    difficultyLevels: build50AdhdLevels("stroop_challenge"),
  },

  impulse_control: {
    id: "impulse_control",
    name: "Impulse Control",
    category: "Stop-Signal Inhibition",
    description:
      "Deliberate delay response task. Withhold premature taps until visual cue transitions to green, or execute instant response cancellation on unexpected stop signals.",
    primaryFactor: "impulse_control",
    secondaryFactors: [
      "response_inhibition",
      "sustained_attention",
      "response_consistency",
    ],
    scoringMethod: "impulse_delay",
    difficultyLevels: build50AdhdLevels("impulse_control"),
  },
};

export function getAllAdhdGames(): AdhdGameMetadata[] {
  return Object.values(ADHD_GAME_CATALOG);
}

export function getAdhdGameMetadata(id: string): AdhdGameMetadata | undefined {
  return ADHD_GAME_CATALOG[id] || Object.values(ADHD_GAME_CATALOG).find((g) => g.name.toLowerCase() === id.toLowerCase());
}

