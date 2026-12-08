"use client";

import { useState, useRef, useCallback, useEffect } from "react";

export type GameLifecyclePhase = "ready" | "playing" | "submitting" | "levelComplete" | "gameComplete";

type UseGameLifecycleOptions = {
  initialLevel?: number;
  maxLevel?: number;
  totalQuestions?: number;
  save: (score: number, duration: number, rawMetrics?: any, shouldClose?: boolean) => Promise<void>;
  calculateScore?: (correctCount: number, total: number, extraMetrics?: any) => number;
};

export function useGameLifecycle({
  initialLevel = 1,
  maxLevel = 5,
  totalQuestions = 5,
  save,
  calculateScore,
}: UseGameLifecycleOptions) {
  const [currentLevel, setCurrentLevel] = useState(initialLevel || 1);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<GameLifecyclePhase>("playing");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [startedAt, setStartedAt] = useState<number>(Date.now());

  // Ref to guarantee we never use stale level or question indices in callbacks/timeouts
  const stateRef = useRef({
    currentLevel,
    questionIndex,
    correctCount,
    totalQuestions,
    maxLevel,
    startedAt,
    isSubmitting: false,
  });

  useEffect(() => {
    stateRef.current = {
      currentLevel,
      questionIndex,
      correctCount,
      totalQuestions,
      maxLevel,
      startedAt,
      isSubmitting,
    };
  }, [currentLevel, questionIndex, correctCount, totalQuestions, maxLevel, startedAt, isSubmitting]);

  // Reset clock on level change
  const resetLevelClock = useCallback(() => {
    const now = Date.now();
    setStartedAt(now);
    stateRef.current.startedAt = now;
  }, []);

  // Answer handler with strict atomic guard preventing race conditions and stale closures
  const handleAnswer = useCallback(
    async (isCorrect: boolean, extraMetrics: Record<string, any> = {}) => {
      if (stateRef.current.isSubmitting) return;

      setIsSubmitting(true);
      stateRef.current.isSubmitting = true;

      const nextQuestion = stateRef.current.questionIndex + 1;
      const nextCorrect = stateRef.current.correctCount + (isCorrect ? 1 : 0);
      setCorrectCount(nextCorrect);

      if (nextQuestion >= stateRef.current.totalQuestions) {
        // Level complete!
        const durationSeconds = Math.max(1, Math.round((Date.now() - stateRef.current.startedAt) / 1000));
        const finalScore = calculateScore
          ? calculateScore(nextCorrect, stateRef.current.totalQuestions, extraMetrics)
          : Math.round((nextCorrect / stateRef.current.totalQuestions) * 100);

        setScore(finalScore);
        setPhase("submitting");
        setSaveStatus("saving");

        try {
          // Save with shouldClose = false so user sees Level Completion screen!
          await save(
            finalScore,
            durationSeconds,
            {
              level: stateRef.current.currentLevel,
              accuracy: nextCorrect / stateRef.current.totalQuestions,
              correctAnswers: nextCorrect,
              totalQuestions: stateRef.current.totalQuestions,
              ...extraMetrics,
            },
            false
          );
          setSaveStatus("saved");
        } catch (err) {
          console.error("Failed to save level result:", err);
          setSaveStatus("error");
        }

        const isGameComplete = stateRef.current.currentLevel >= stateRef.current.maxLevel;
        setPhase(isGameComplete ? "gameComplete" : "levelComplete");
        setIsSubmitting(false);
        stateRef.current.isSubmitting = false;
      } else {
        // Advance to next question
        setQuestionIndex(nextQuestion);
        setTimeout(() => {
          setIsSubmitting(false);
          stateRef.current.isSubmitting = false;
        }, 250);
      }
    },
    [calculateScore, save]
  );

  // Directly jump or restart at a given level
  const setLevelDirectly = useCallback(
    (newLevel: number) => {
      const clamped = Math.max(1, Math.min(maxLevel, newLevel));
      setCurrentLevel(clamped);
      setQuestionIndex(0);
      setCorrectCount(0);
      setScore(0);
      setPhase("playing");
      setSaveStatus("idle");
      setIsSubmitting(false);
      resetLevelClock();
    },
    [maxLevel, resetLevelClock]
  );

  // Advance to next level
  const startNextLevel = useCallback(() => {
    if (stateRef.current.currentLevel < maxLevel) {
      setLevelDirectly(stateRef.current.currentLevel + 1);
    }
  }, [maxLevel, setLevelDirectly]);

  // Replay current level
  const replayLevel = useCallback(() => {
    setLevelDirectly(stateRef.current.currentLevel);
  }, [setLevelDirectly]);

  // Retry saving in case of network glitch
  const retrySave = useCallback(
    async (extraMetrics: Record<string, any> = {}) => {
      if (saveStatus !== "error") return;
      setSaveStatus("saving");
      try {
        const durationSeconds = Math.max(1, Math.round((Date.now() - stateRef.current.startedAt) / 1000));
        await save(
          score,
          durationSeconds,
          {
            level: stateRef.current.currentLevel,
            accuracy: correctCount / totalQuestions,
            correctAnswers: correctCount,
            totalQuestions,
            ...extraMetrics,
          },
          false
        );
        setSaveStatus("saved");
      } catch (err) {
        console.error("Retry save failed:", err);
        setSaveStatus("error");
      }
    },
    [saveStatus, save, score, correctCount, totalQuestions]
  );

  return {
    currentLevel,
    questionIndex,
    correctCount,
    score,
    phase,
    setPhase,
    isSubmitting,
    saveStatus,
    handleAnswer,
    startNextLevel,
    replayLevel,
    setLevelDirectly,
    retrySave,
    accuracy: totalQuestions > 0 ? (correctCount / totalQuestions) * 100 : 0,
  };
}
