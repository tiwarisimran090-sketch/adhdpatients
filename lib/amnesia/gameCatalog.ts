import type { AmnesiaGameMetadata, AmnesiaDifficultyConfig } from "./types";
import { getLevelDifficulty } from "../games/levelEngine";

// Dynamically generate 50 levels for any Amnesia game
function build50Levels(gameId: string): AmnesiaDifficultyConfig[] {
  return Array.from({ length: 50 }, (_, i) => {
    const lvl = i + 1;
    const diff = getLevelDifficulty(gameId, lvl);
    return {
      level: lvl,
      itemCount: diff.itemCount,
      displayDurationMs: diff.displayDurationMs,
      delayDurationSeconds: diff.delayDurationSeconds,
      distractorCount: diff.distractorCount,
      hintsAllowed: Math.max(0, 3 - Math.floor(lvl / 15)),
    };
  });
}

export const AMNESIA_GAME_CATALOG: Record<string, AmnesiaGameMetadata> = {
  memory_recall: {
    id: "memory_recall",
    name: "Memory Recall",
    category: "Immediate Recall",
    description: "Inspect a set of items, symbols, or words, then reproduce them immediately after presentation.",
    primaryFactor: "recall",
    secondaryFactors: ["short_term_memory", "visual_memory"],
    difficultyLevels: build50Levels("memory_recall"),
  },

  delayed_recall: {
    id: "delayed_recall",
    name: "Delayed Recall",
    category: "Delayed Memory",
    description: "Memorize target items, perform a brief intervening distraction activity, and then recall the original targets.",
    primaryFactor: "delayed_recall",
    secondaryFactors: ["short_term_memory", "recall"],
    difficultyLevels: build50Levels("delayed_recall"),
  },

  face_recognition: {
    id: "face_recognition",
    name: "Face Memory",
    category: "Social & Biographical Memory",
    description: "Identify individuals, recall their names and familial relationships using autobiographical memory anchors.",
    primaryFactor: "recognition",
    secondaryFactors: ["long_term_memory", "visual_memory", "associative_memory"],
    difficultyLevels: build50Levels("face_recognition"),
  },

  picture_memory: {
    id: "picture_memory",
    name: "Picture Memory",
    category: "Visual Scene Memory",
    description: "Inspect complex everyday scenes and verify which items were present versus absent in the visual array.",
    primaryFactor: "visual_memory",
    secondaryFactors: ["short_term_memory", "recognition"],
    difficultyLevels: build50Levels("picture_memory"),
  },

  sequence_memory: {
    id: "sequence_memory",
    name: "Sequence Memory",
    category: "Temporal Ordering",
    description: "Observe a sequence of lights, patterns, or daily steps, and reproduce them in the exact chronological order.",
    primaryFactor: "sequence_memory",
    secondaryFactors: ["short_term_memory", "visual_memory"],
    difficultyLevels: build50Levels("sequence_memory"),
  },

  word_recall: {
    id: "word_recall",
    name: "Word Recall",
    category: "Verbal Learning",
    description: "Read a list of familiar everyday words and recall them accurately from memory amidst semantic lures.",
    primaryFactor: "verbal_memory",
    secondaryFactors: ["recall", "short_term_memory"],
    difficultyLevels: build50Levels("word_recall"),
  },

  object_recognition: {
    id: "object_recognition",
    name: "Object Recognition",
    category: "Visual Discrimination",
    description: "View household and everyday objects, and distinguish the memorized objects from similar visual distractors.",
    primaryFactor: "recognition",
    secondaryFactors: ["visual_memory", "short_term_memory"],
    difficultyLevels: build50Levels("object_recognition"),
  },

  location_memory: {
    id: "location_memory",
    name: "Location Memory",
    category: "Spatial Placement",
    description: "Remember where items were placed on a spatial grid, then locate the exact cell positions after the grid clears.",
    primaryFactor: "visual_memory",
    secondaryFactors: ["short_term_memory", "orientation"],
    difficultyLevels: build50Levels("location_memory"),
  },

  story_memory: {
    id: "story_memory",
    name: "Story Memory",
    category: "Narrative Comprehension",
    description: "Read short cultural stories and answer targeted episodic recall questions about characters, times, and actions.",
    primaryFactor: "recall",
    secondaryFactors: ["verbal_memory", "long_term_memory", "orientation"],
    difficultyLevels: build50Levels("story_memory"),
  },

  personal_memory: {
    id: "personal_memory",
    name: "Personal Memory",
    category: "Autobiographical Anchor",
    description: "Reconnect with saved life events, family photographs, important places, and memorable milestones.",
    primaryFactor: "long_term_memory",
    secondaryFactors: ["recall", "recognition", "orientation", "associative_memory"],
    difficultyLevels: build50Levels("personal_memory"),
  },
};

export function getAmnesiaGameMetadata(id: string): AmnesiaGameMetadata | undefined {
  return AMNESIA_GAME_CATALOG[id] || Object.values(AMNESIA_GAME_CATALOG).find((g) => g.name.toLowerCase() === id.toLowerCase());
}

