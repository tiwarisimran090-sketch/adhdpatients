import type { AmnesiaFactorScores, AmnesiaGameSession } from "./types";

export function computeAmnesiaFactorScores(sessions: AmnesiaGameSession[]): AmnesiaFactorScores {
  if (!sessions || sessions.length === 0) {
    return {
      shortTermMemory: 70,
      longTermMemory: 65,
      recall: 68,
      delayedRecall: 60,
      recognition: 75,
      visualMemory: 72,
      verbalMemory: 70,
      associativeMemory: 68,
      sequenceMemory: 66,
      orientation: 74,
      overallMemoryScore: 68,
    };
  }

  const factorSums: Record<string, { total: number; count: number }> = {
    shortTermMemory: { total: 0, count: 0 },
    longTermMemory: { total: 0, count: 0 },
    recall: { total: 0, count: 0 },
    delayedRecall: { total: 0, count: 0 },
    recognition: { total: 0, count: 0 },
    visualMemory: { total: 0, count: 0 },
    verbalMemory: { total: 0, count: 0 },
    associativeMemory: { total: 0, count: 0 },
    sequenceMemory: { total: 0, count: 0 },
    orientation: { total: 0, count: 0 },
  };

  for (const s of sessions) {
    const score = Math.max(0, Math.min(100, s.score));
    const accuracy = Math.max(0, Math.min(100, s.accuracy));
    const effectiveScore = Math.round(score * 0.6 + accuracy * 0.4);

    switch (s.gameId) {
      case "memory_recall":
      case "Memory Recall":
        factorSums.recall.total += effectiveScore;
        factorSums.recall.count++;
        factorSums.shortTermMemory.total += effectiveScore;
        factorSums.shortTermMemory.count++;
        break;

      case "delayed_recall":
      case "Delayed Recall":
        factorSums.delayedRecall.total += effectiveScore;
        factorSums.delayedRecall.count++;
        factorSums.shortTermMemory.total += effectiveScore;
        factorSums.shortTermMemory.count++;
        break;

      case "face_recognition":
      case "Face Recognition":
      case "Face Memory":
      case "Face & Name":
        factorSums.recognition.total += effectiveScore;
        factorSums.recognition.count++;
        factorSums.longTermMemory.total += effectiveScore;
        factorSums.longTermMemory.count++;
        factorSums.associativeMemory.total += effectiveScore;
        factorSums.associativeMemory.count++;
        break;

      case "picture_memory":
      case "Picture Memory":
        factorSums.visualMemory.total += effectiveScore;
        factorSums.visualMemory.count++;
        factorSums.recognition.total += effectiveScore;
        factorSums.recognition.count++;
        break;

      case "object_recognition":
      case "Object Recognition":
      case "What Changed?":
        factorSums.recognition.total += effectiveScore;
        factorSums.recognition.count++;
        factorSums.visualMemory.total += effectiveScore;
        factorSums.visualMemory.count++;
        break;

      case "location_memory":
      case "Location Memory":
        factorSums.visualMemory.total += effectiveScore;
        factorSums.visualMemory.count++;
        factorSums.orientation.total += effectiveScore;
        factorSums.orientation.count++;
        factorSums.shortTermMemory.total += effectiveScore;
        factorSums.shortTermMemory.count++;
        break;

      case "sequence_memory":
      case "Sequence Memory":
      case "Sequence Steps":
        factorSums.sequenceMemory.total += effectiveScore;
        factorSums.sequenceMemory.count++;
        factorSums.visualMemory.total += effectiveScore;
        factorSums.visualMemory.count++;
        break;

      case "word_recall":
      case "Word Recall":
      case "Word Trail":
        factorSums.verbalMemory.total += effectiveScore;
        factorSums.verbalMemory.count++;
        factorSums.recall.total += effectiveScore;
        factorSums.recall.count++;
        break;

      case "story_memory":
      case "Story Memory":
      case "Story Recall":
        factorSums.verbalMemory.total += effectiveScore;
        factorSums.verbalMemory.count++;
        factorSums.recall.total += effectiveScore;
        factorSums.recall.count++;
        factorSums.orientation.total += effectiveScore;
        factorSums.orientation.count++;
        break;

      case "personal_memory":
      case "Personal Memory":
      case "Photo Memories":
      case "Family Recognition":
        factorSums.longTermMemory.total += effectiveScore;
        factorSums.longTermMemory.count++;
        factorSums.associativeMemory.total += effectiveScore;
        factorSums.associativeMemory.count++;
        factorSums.orientation.total += effectiveScore;
        factorSums.orientation.count++;
        factorSums.recall.total += effectiveScore;
        factorSums.recall.count++;
        break;

      default:
        factorSums.recall.total += effectiveScore;
        factorSums.recall.count++;
        factorSums.shortTermMemory.total += effectiveScore;
        factorSums.shortTermMemory.count++;
        break;
    }
  }

  const avg = (item: { total: number; count: number }, fallback: number) =>
    item.count > 0 ? Math.round(item.total / item.count) : fallback;

  const shortTermMemory = avg(factorSums.shortTermMemory, 70);
  const longTermMemory = avg(factorSums.longTermMemory, 65);
  const recall = avg(factorSums.recall, 68);
  const delayedRecall = avg(factorSums.delayedRecall, 60);
  const recognition = avg(factorSums.recognition, 75);
  const visualMemory = avg(factorSums.visualMemory, 72);
  const verbalMemory = avg(factorSums.verbalMemory, 70);
  const associativeMemory = avg(factorSums.associativeMemory, 68);
  const sequenceMemory = avg(factorSums.sequenceMemory, 66);
  const orientation = avg(factorSums.orientation, 74);

  const overallMemoryScore = Math.round(
    shortTermMemory * 0.15 +
    delayedRecall * 0.15 +
    recall * 0.15 +
    recognition * 0.12 +
    visualMemory * 0.11 +
    verbalMemory * 0.11 +
    longTermMemory * 0.08 +
    sequenceMemory * 0.07 +
    associativeMemory * 0.06
  );

  return {
    shortTermMemory,
    longTermMemory,
    recall,
    delayedRecall,
    recognition,
    visualMemory,
    verbalMemory,
    associativeMemory,
    sequenceMemory,
    orientation,
    overallMemoryScore,
  };
}
