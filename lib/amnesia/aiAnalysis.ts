import type { AmnesiaAiAnalysisOutput, AmnesiaFactorScores, AmnesiaGameSession } from "./types";
import { computeAmnesiaFactorScores } from "./scoringService";

export function generateAmnesiaAiAnalysis(
  sessions: AmnesiaGameSession[],
  patientName = "Patient"
): AmnesiaAiAnalysisOutput {
  const scores: AmnesiaFactorScores = computeAmnesiaFactorScores(sessions);

  const explanations: string[] = [];
  let observation = "";
  let recommendation = "";
  let trajectory: "improving" | "stable" | "needs_support" = "stable";

  // Identify relative strengths & challenges
  const recognitionVsRecall = scores.recognition - scores.recall;
  const shortVsDelayed = scores.shortTermMemory - scores.delayedRecall;

  if (recognitionVsRecall >= 10) {
    observation = `The activity results show stronger recognition retrieval (${scores.recognition}%) compared to free recall tasks (${scores.recall}%). This suggests visual cues and familiar anchors significantly assist memory access.`;
    recommendation = "Continue with cue-supported recall exercises and paired association games before transitioning to unassisted recall.";
    explanations.push(`Recognition score of ${scores.recognition}% outperforms unprompted recall (${scores.recall}%).`);
  } else if (scores.recall >= 75 && scores.delayedRecall >= 70) {
    observation = `Performance indicates strong memory consolidation across both immediate (${scores.recall}%) and delayed retention intervals (${scores.delayedRecall}%).`;
    recommendation = "Gradually introduce longer retention delays and more complex sequence exercises to maintain cognitive resilience.";
    trajectory = "improving";
    explanations.push("High retention observed across immediate and delayed challenge sets.");
  } else if (shortVsDelayed >= 15) {
    observation = `The session suggests immediate working retention (${scores.shortTermMemory}%) is functional, but performance decreases following delayed intervals (${scores.delayedRecall}%).`;
    recommendation = "Focus on short-delay rehearsal (10–15 seconds) and gradual step-up intervals paired with familiar family photos.";
    trajectory = "needs_support";
    explanations.push(`Retention drop of ${shortVsDelayed}% observed when delay intervals were introduced.`);
  } else {
    observation = `Performance indicates steady baseline recall (${scores.recall}%) and visual recognition (${scores.visualMemory}%) across recent practice sessions.`;
    recommendation = "Maintain regular daily recall sessions with autobiographical story albums and sequence steps.";
    trajectory = "stable";
    explanations.push("Performance remains balanced across autobiographical and visual recall domains.");
  }

  return {
    overallMemoryScore: scores.overallMemoryScore,
    recallScore: scores.recall,
    recognitionScore: scores.recognition,
    visualMemoryScore: scores.visualMemory,
    delayedRecallScore: scores.delayedRecall,
    shortTermMemoryScore: scores.shortTermMemory,
    longTermMemoryScore: scores.longTermMemory,
    observation,
    recommendation,
    explanation: explanations,
    trajectory,
    analyzedAt: new Date().toISOString(),
    disclaimer:
      "Supportive memory performance tracking only. Not a medical evaluation or diagnosis of amnesia. Persistent memory concerns should always be discussed with a qualified medical professional.",
  };
}
