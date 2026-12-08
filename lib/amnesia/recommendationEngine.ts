import type { AmnesiaFactorScores, AmnesiaRecommendation } from "./types";
import { AMNESIA_GAME_CATALOG } from "./gameCatalog";

export function recommendAmnesiaActivity(
  scores: AmnesiaFactorScores,
  recentGameIds: string[] = []
): AmnesiaRecommendation {
  // Identify lowest performing dimension that wasn't just played
  const candidates: Array<{
    gameId: string;
    factorKey: keyof AmnesiaFactorScores;
    score: number;
    tip: string;
  }> = [
    {
      gameId: "delayed_recall",
      factorKey: "delayedRecall",
      score: scores.delayedRecall,
      tip: "Practicing delayed recall builds synaptic retrieval pathways over time.",
    },
    {
      gameId: "face_recognition",
      factorKey: "recognition",
      score: scores.recognition,
      tip: "Associating names with familiar faces strengthens autobiographical memory networks.",
    },
    {
      gameId: "memory_recall",
      factorKey: "recall",
      score: scores.recall,
      tip: "Immediate recall exercises strengthen short-term working retention buffers.",
    },
    {
      gameId: "object_recognition",
      factorKey: "visualMemory",
      score: scores.visualMemory,
      tip: "Visual discrimination between similar objects sharpens spatial recognition.",
    },
    {
      gameId: "sequence_memory",
      factorKey: "sequenceMemory",
      score: scores.sequenceMemory,
      tip: "Step-by-step sequencing trains chronological retention for daily routines.",
    },
    {
      gameId: "word_recall",
      factorKey: "shortTermMemory",
      score: scores.shortTermMemory,
      tip: "Verbal word retrieval builds semantic association strength.",
    },
    {
      gameId: "personal_memory",
      factorKey: "longTermMemory",
      score: scores.longTermMemory,
      tip: "Exploring personal milestone albums anchors long-term identity memories.",
    },
  ];

  const diverseCandidates = candidates.filter((c) => !recentGameIds.slice(0, 1).includes(c.gameId));
  const pool = diverseCandidates.length > 0 ? diverseCandidates : candidates;
  pool.sort((a, b) => a.score - b.score);

  const topPick = pool[0];
  const metadata = AMNESIA_GAME_CATALOG[topPick.gameId] || AMNESIA_GAME_CATALOG.memory_recall;

  // Determine appropriate level based on score
  const recommendedLevel = Math.max(1, Math.min(5, Math.floor(topPick.score / 20) + 1));

  return {
    recommendedGameId: metadata.id,
    recommendedGameName: metadata.name,
    targetFactor: metadata.primaryFactor,
    recommendedLevel,
    reason: `Recent performance indicates ${metadata.category} (${topPick.score}%) would benefit most from practice today.`,
    exerciseTip: topPick.tip,
  };
}
