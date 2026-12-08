export interface AmnesiaDifficultyDecision {
  currentLevel: number;
  nextLevel: number;
  delta: -1 | 0 | 1;
  confidence: number;
  label: "maintain" | "level_up" | "level_down";
  reasons: string[];
  evaluatedAt: string;
}

export function evaluateAmnesiaDifficulty(
  currentLevel: number,
  accuracy: number,
  hintsUsed: number = 0,
  averageResponseTimeMs: number = 2500
): AmnesiaDifficultyDecision {
  const reasons: string[] = [];
  let delta: -1 | 0 | 1 = 0;
  let confidence = 0.85;

  if (accuracy >= 80 && hintsUsed === 0) {
    if (currentLevel < 5) {
      delta = 1;
      confidence = 0.92;
      reasons.push(`High recall accuracy of ${Math.round(accuracy)}% achieved without hints.`);
      if (averageResponseTimeMs < 3000) {
        reasons.push("Prompt response time indicates solid autobiographical confidence.");
      }
      reasons.push(`Progressing from Level ${currentLevel} to Level ${currentLevel + 1} with expanded item set and subtle delay.`);
    } else {
      delta = 0;
      reasons.push("Highest difficulty level (Level 5) successfully sustained with excellent recall accuracy.");
    }
  } else if (accuracy < 50 || hintsUsed >= 2) {
    if (currentLevel > 1) {
      delta = -1;
      confidence = 0.88;
      reasons.push(`Recent session accuracy (${Math.round(accuracy)}%) shows memory fatigue or recall strain.`);
      if (hintsUsed > 0) {
        reasons.push(`Utilized ${hintsUsed} hints during recall trials.`);
      }
      reasons.push(`Stepping back to Level ${currentLevel - 1} to reinforce foundational anchors and prevent frustration.`);
    } else {
      delta = 0;
      reasons.push("Maintained at baseline Level 1 with supportive hints and extended presentation windows.");
    }
  } else {
    delta = 0;
    confidence = 0.8;
    reasons.push(`Consistent performance (${Math.round(accuracy)}% accuracy) on Level ${currentLevel}.`);
    reasons.push("Maintaining current delay and item count for stable memory consolidation.");
  }

  const nextLevel = Math.max(1, Math.min(5, currentLevel + delta));
  const label = delta === 1 ? "level_up" : delta === -1 ? "level_down" : "maintain";

  return {
    currentLevel,
    nextLevel,
    delta,
    confidence,
    label,
    reasons,
    evaluatedAt: new Date().toISOString(),
  };
}
