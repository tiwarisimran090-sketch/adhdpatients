"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Dialog, DialogContent } from "../ui/dialog";
import {
  Sparkles,
  Check,
  ArrowRight,
  Brain,
  Clock,
  HelpCircle,
  Eye,
  Trophy,
  RotateCcw,
  Users,
  Images,
  ListOrdered,
  BookOpen,
  MapPin,
} from "lucide-react";
import { GameHeader } from "./common/GameHeader";
import { GameCompletionModal, MetricItem } from "./common/GameCompletionModal";
import {
  getLevelDifficulty,
  getLevelEmoji,
  generateGameLevelDataset,
  shuffleWithSeed,
  WORD_POOLS,
} from "@/lib/games/levelEngine";

type Props = {
  gameName: string;
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>, shouldClose?: boolean) => Promise<void>;
  family?: Array<{ id: number; name: string; relationship: string; notes: string }>;
  memories?: Array<{ id: number; title: string; description: string; family_member: string }>;
  language?: string;
  t?: Record<string, string>;
};

export function AmnesiaMemoryGame({
  gameName,
  level: initialLevel = 1,
  close,
  save,
  family = [],
  memories = [],
  language = "en",
  t = {},
}: Props) {
  const [currentLevel, setCurrentLevel] = useState<number>(Math.max(1, Math.min(50, initialLevel)));
  const TOTAL_QUESTIONS = 5;

  // Identify normalized game mode
  const normalizedKey = useMemo(() => {
    const n = gameName.toLowerCase().replace(/[\s-_]+/g, "");
    if (n.includes("delayed")) return "delayed_recall";
    if (n.includes("face")) return "face_recognition";
    if (n.includes("picture") || n.includes("scene")) return "picture_memory";
    if (n.includes("location") || n.includes("spatial")) return "location_memory";
    if (n.includes("object") || n.includes("whatchanged") || n.includes("keepsake")) return "object_recognition";
    if (n.includes("sequence") || n.includes("routine")) return "sequence_memory";
    if (n.includes("story")) return "story_memory";
    if (n.includes("word") || n.includes("vocab")) return "word_recall";
    if (n.includes("personal") || n.includes("family") || n.includes("photo")) return "personal_memory";
    return "memory_recall";
  }, [gameName]);

  const levelEmoji = getLevelEmoji(normalizedKey, currentLevel);
  const difficulty = getLevelDifficulty(normalizedKey, currentLevel);

  // Phases: study -> delay (if delayed) -> recall -> levelComplete / gameComplete
  const [phase, setPhase] = useState<"study" | "delay" | "recall" | "levelComplete" | "gameComplete">("study");
  const [questionIndex, setQuestionIndex] = useState(0);

  // Metrics
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [levelStartedAt, setLevelStartedAt] = useState(Date.now());
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [calculatedScore, setCalculatedScore] = useState(0);

  // Timers
  const [studyTimer, setStudyTimer] = useState(6);
  const [delayTimer, setDelayTimer] = useState(6);
  const [interMath, setInterMath] = useState({ q: "5 + 4", a: "9", answered: false });

  // Procedural Dataset for this specific level (1..50)
  const [sessionSeed] = useState(() => Math.floor(Math.random() * 10000));
  const dataset = useMemo(() => {
    return generateGameLevelDataset(normalizedKey, currentLevel, sessionSeed);
  }, [normalizedKey, currentLevel, sessionSeed]);

  const currentTrial = dataset.trials[questionIndex] || dataset.trials[0];

  // Specific Game Mode States
  // 1. Location Memory Grid State
  const [selectedGridCells, setSelectedGridCells] = useState<number[]>([]);
  // 2. Sequence Memory User Order
  const [userSequenceOrder, setUserSequenceOrder] = useState<number[]>([]);
  // 3. User multiple choice answer
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);

  // Initialize or reset level
  const initLevel = useCallback(
    (lvl: number) => {
      setCurrentLevel(lvl);
      setPhase("study");
      setQuestionIndex(0);
      setCorrectAnswers(0);
      setHintsUsed(0);
      setLevelStartedAt(Date.now());
      setSaveStatus("idle");
      setSelectedChoice(null);
      setSelectedGridCells([]);
      setUserSequenceOrder([]);

      const diff = getLevelDifficulty(normalizedKey, lvl);
      setStudyTimer(Math.max(3, Math.round(diff.displayDurationMs / 1000)));
      setDelayTimer(Math.min(10, Math.max(3, Math.round(diff.delayDurationSeconds / 4))));

      const n1 = Math.floor(Math.random() * 8) + 2;
      const n2 = Math.floor(Math.random() * 8) + 2;
      setInterMath({ q: `${n1} + ${n2}`, a: String(n1 + n2), answered: false });
    },
    [normalizedKey]
  );

  useEffect(() => {
    initLevel(currentLevel);
  }, [currentLevel, initLevel]);

  // Study Countdown
  useEffect(() => {
    if (phase !== "study") return;
    const interval = setInterval(() => {
      setStudyTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (normalizedKey === "delayed_recall") {
            setPhase("delay");
          } else {
            setPhase("recall");
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase, normalizedKey, questionIndex]);

  // Delay Countdown (Delayed Recall)
  useEffect(() => {
    if (phase !== "delay") return;
    const interval = setInterval(() => {
      setDelayTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setPhase("recall");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase, questionIndex]);

  // Finalize Level
  const finishLevel = useCallback(
    async (finalCorrect: number) => {
      const duration = Math.max(1, Math.round((Date.now() - levelStartedAt) / 1000));
      const accuracy = Math.round((finalCorrect / TOTAL_QUESTIONS) * 100);
      const score = Math.max(
        10,
        Math.min(100, Math.round(accuracy * 0.85 + Math.min(15, currentLevel * 0.3) - hintsUsed * 2))
      );
      setCalculatedScore(score);
      setSaveStatus("saving");

      try {
        await save(
          score,
          duration,
          {
            level: currentLevel,
            gameId: normalizedKey,
            condition: "amnesia",
            accuracy,
            correctCount: finalCorrect,
            hintsUsed,
            metrics: {
              immediateRecallAccuracy: accuracy,
              delayedRecallAccuracy: normalizedKey === "delayed_recall" ? accuracy : undefined,
              recognitionAccuracy: accuracy,
              itemsRecalled: finalCorrect,
              totalItems: TOTAL_QUESTIONS,
            },
          },
          false // Keep modal open!
        );
        setSaveStatus("saved");
      } catch (err) {
        console.error("Save error:", err);
        setSaveStatus("error");
      }

      if (currentLevel >= 50) {
        setPhase("gameComplete");
      } else {
        setPhase("levelComplete");
      }
    },
    [levelStartedAt, currentLevel, normalizedKey, hintsUsed, save]
  );

  // Advance to next question or complete level
  const advanceQuestion = useCallback(
    (isCorrect: boolean) => {
      const nextCorrect = correctAnswers + (isCorrect ? 1 : 0);
      setCorrectAnswers(nextCorrect);
      setSelectedChoice(null);
      setSelectedGridCells([]);
      setUserSequenceOrder([]);

      if (questionIndex + 1 >= TOTAL_QUESTIONS) {
        finishLevel(nextCorrect);
      } else {
        setQuestionIndex((prev) => prev + 1);
        setPhase("study");
        const diff = getLevelDifficulty(normalizedKey, currentLevel);
        setStudyTimer(Math.max(3, Math.round(diff.displayDurationMs / 1000)));
        setDelayTimer(Math.min(10, Math.max(3, Math.round(diff.delayDurationSeconds / 4))));
      }
    },
    [correctAnswers, questionIndex, finishLevel, normalizedKey, currentLevel]
  );

  // Handle Multiple Choice Selection
  const handleOptionClick = (option: string) => {
    if (selectedChoice !== null) return;
    setSelectedChoice(option);
    const isCorrect = option === currentTrial.correctAnswer;
    setTimeout(() => {
      advanceQuestion(isCorrect);
    }, 450);
  };

  // Handle Location Grid Selection
  const handleGridCellClick = (cellIndex: number) => {
    if (phase !== "recall" || selectedChoice !== null) return;
    const targetCells = (currentTrial.metadata?.occupiedIndices as number[]) || [0, 1];
    const nextCells = selectedGridCells.includes(cellIndex)
      ? selectedGridCells.filter((c) => c !== cellIndex)
      : [...selectedGridCells, cellIndex];

    setSelectedGridCells(nextCells);

    if (nextCells.length === targetCells.length) {
      // Evaluate cell match
      const matched = targetCells.every((c) => nextCells.includes(c));
      setSelectedChoice(matched ? "correct" : "incorrect");
      setTimeout(() => {
        advanceQuestion(matched);
      }, 500);
    }
  };

  // Handle Sequence Order Selection
  const handleSequenceItemClick = (index: number) => {
    if (phase !== "recall" || selectedChoice !== null) return;
    if (userSequenceOrder.includes(index)) return;

    const nextOrder = [...userSequenceOrder, index];
    setUserSequenceOrder(nextOrder);

    const seqLength = Array.isArray(currentTrial.target) ? currentTrial.target.length : 3;
    if (nextOrder.length === seqLength) {
      // Sequence must match 0, 1, 2...
      const isCorrect = nextOrder.every((val, i) => val === i);
      setSelectedChoice(isCorrect ? "correct" : "incorrect");
      setTimeout(() => {
        advanceQuestion(isCorrect);
      }, 500);
    }
  };

  const handleNextLevel = () => {
    if (currentLevel < 50) {
      initLevel(currentLevel + 1);
    }
  };

  const handlePlayAgain = () => {
    initLevel(currentLevel);
  };

  const resultMetrics: MetricItem[] = [
    { label: "Questions Correct", value: `${correctAnswers}/${TOTAL_QUESTIONS}`, color: "success" },
    { label: "Accuracy", value: `${Math.round((correctAnswers / TOTAL_QUESTIONS) * 100)}%`, color: "accent" },
    { label: "Level Escalation", value: difficulty.complexityLabel },
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title={gameName}
          icon="🧠"
          currentLevel={currentLevel}
          maxLevel={50}
          questionIndex={questionIndex}
          totalQuestions={TOTAL_QUESTIONS}
          phase={phase}
          onSelectLevel={(lvl) => initLevel(lvl)}
          onExit={close}
          levelEmoji={levelEmoji}
          customSubtitle={`Memory Rehabilitation · Level ${currentLevel} of 50`}
        />

        {/* 1. STUDY PHASE */}
        {phase === "study" && (
          <div className="py-4 space-y-4 animate-in fade-in duration-200 text-center">
            <div className="flex items-center justify-between p-2.5 bg-[#f8f6f0] border border-[#ded9d0] rounded-2xl text-xs font-bold">
              <span className="flex items-center gap-1.5 text-[#5c52e8]">
                <Clock className="w-4 h-4" /> Study Phase: {studyTimer}s
              </span>
              <span className="text-[#666778]">Task {questionIndex + 1} of {TOTAL_QUESTIONS}</span>
            </div>

            <div className="p-5 bg-white border-2 border-[#ded9d0] rounded-3xl shadow-sm space-y-3">
              <span className="text-xs uppercase font-extrabold tracking-wider text-[#5c52e8] block">
                Memorize carefully
              </span>

              {/* Display items based on mode */}
              {normalizedKey === "location_memory" ? (
                <div
                  className="grid gap-2 max-w-[240px] mx-auto p-2 bg-[#f8f6f0] rounded-2xl border border-[#ded9d0]"
                  style={{
                    gridTemplateColumns: `repeat(${difficulty.gridDimension}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from({ length: difficulty.gridDimension * difficulty.gridDimension }, (_, i) => {
                    const isOccupied = (currentTrial.metadata?.occupiedIndices as number[])?.includes(i);
                    return (
                      <div
                        key={i}
                        className={`h-12 rounded-xl flex items-center justify-center font-bold text-lg border-2 transition ${
                          isOccupied
                            ? "bg-[#5c52e8] border-[#5c52e8] text-white shadow-sm"
                            : "bg-white border-[#ded9d0]"
                        }`}
                      >
                        {isOccupied ? "★" : ""}
                      </div>
                    );
                  })}
                </div>
              ) : normalizedKey === "story_memory" ? (
                <div className="p-4 bg-[#f8f6f0] border border-[#ded9d0] rounded-2xl text-left text-xs sm:text-sm text-[#111827] leading-relaxed">
                  {typeof currentTrial.target === "string" ? currentTrial.target : ""}
                </div>
              ) : Array.isArray(currentTrial.target) ? (
                <div className="flex flex-wrap items-center justify-center gap-2 py-2">
                  {currentTrial.target.map((item, idx) => (
                    <span
                      key={idx}
                      className="px-3.5 py-2 bg-[#ebe9ff] border-2 border-[#5c52e8]/30 rounded-2xl text-sm font-bold text-[#111827] shadow-2xs"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-3xl font-extrabold text-[#111827] py-2 font-['Instrument_Serif',Georgia,serif]">
                  {currentTrial.target}
                </div>
              )}

              <p className="text-xs text-[#666778]">
                {currentTrial.question}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                if (normalizedKey === "delayed_recall") setPhase("delay");
                else setPhase("recall");
              }}
              className="py-2.5 px-6 rounded-2xl bg-[#111827] hover:bg-[#24233a] text-white text-xs font-bold transition shadow-xs"
            >
              I am ready to recall &rarr;
            </button>
          </div>
        )}

        {/* 2. DELAY INTERFERENCE PHASE (Delayed Recall) */}
        {phase === "delay" && (
          <div className="py-6 space-y-4 text-center animate-in fade-in duration-200">
            <div className="w-16 h-16 rounded-3xl bg-[#f8f6f0] border-2 border-[#ded9d0] flex items-center justify-center mx-auto text-3xl">
              ⏱️
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#111827]">Short Distraction Task</h3>
              <p className="text-xs text-[#666778] mt-1">
                Holding memory in background buffer: {delayTimer}s
              </p>
            </div>

            <div className="p-4 bg-[#eff8f4] border-2 border-[#cbded8] rounded-2xl max-w-xs mx-auto">
              <div className="text-xs font-bold text-[#0d6f65]">Solve mentally:</div>
              <div className="text-2xl font-black text-[#111827] my-1 font-mono">{interMath.q}</div>
              <button
                type="button"
                onClick={() => setInterMath((p) => ({ ...p, answered: true }))}
                className="mt-2 text-xs font-bold text-[#0d6f65] underline"
              >
                {interMath.answered ? `Answer: ${interMath.a}` : "Show answer"}
              </button>
            </div>
          </div>
        )}

        {/* 3. RECALL PHASE */}
        {phase === "recall" && (
          <div className="py-2 space-y-4 animate-in fade-in duration-150">
            <div className="p-3 bg-[#f8f6f0] border border-[#ded9d0] rounded-2xl text-center">
              <span className="text-xs font-bold text-[#111827] block">
                {currentTrial.question}
              </span>
            </div>

            {/* Mode: Location Memory Grid Selection */}
            {normalizedKey === "location_memory" ? (
              <div
                className="grid gap-2 max-w-[240px] mx-auto p-2 bg-[#f8f6f0] rounded-2xl border border-[#ded9d0]"
                style={{
                  gridTemplateColumns: `repeat(${difficulty.gridDimension}, minmax(0, 1fr))`,
                }}
              >
                {Array.from({ length: difficulty.gridDimension * difficulty.gridDimension }, (_, i) => {
                  const isSelected = selectedGridCells.includes(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleGridCellClick(i)}
                      className={`h-12 rounded-xl flex items-center justify-center font-bold text-lg border-2 transition active:scale-95 ${
                        isSelected
                          ? "bg-[#5c52e8] border-[#5c52e8] text-white shadow-xs"
                          : "bg-white border-[#ded9d0] hover:border-[#5c52e8]"
                      }`}
                    >
                      {isSelected ? "★" : ""}
                    </button>
                  );
                })}
              </div>
            ) : normalizedKey === "sequence_memory" ? (
              /* Mode: Sequence Memory Ordering */
              <div className="space-y-2 max-w-sm mx-auto">
                <p className="text-xs text-center text-[#666778]">
                  Tap each step in the order it originally appeared:
                </p>
                <div className="grid gap-2">
                  {shuffleWithSeed(
                    (currentTrial.target as string[]) || ["Step 1", "Step 2", "Step 3"],
                    currentLevel * 17
                  ).map((item, idx) => {
                    const pickedIndex = userSequenceOrder.indexOf(idx);
                    const isPicked = pickedIndex !== -1;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSequenceItemClick(idx)}
                        className={`w-full p-3 rounded-2xl border-2 transition flex items-center justify-between text-left text-xs font-bold ${
                          isPicked
                            ? "bg-[#ebe9ff] border-[#5c52e8] text-[#111827]"
                            : "bg-[#f8f6f0] border-[#ded9d0] hover:border-[#5c52e8] text-[#111827]"
                        }`}
                      >
                        <span>{item}</span>
                        {isPicked && (
                          <span className="w-6 h-6 rounded-lg bg-[#5c52e8] text-white text-xs font-bold flex items-center justify-center shrink-0">
                            #{pickedIndex + 1}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Default Multiple Choice Recall */
              <div className="grid grid-cols-2 gap-2.5 max-w-sm mx-auto">
                {currentTrial.options.map((opt, i) => (
                  <button
                    key={`${opt}-${i}`}
                    type="button"
                    onClick={() => handleOptionClick(opt)}
                    className={`p-3.5 rounded-2xl border-2 font-bold text-xs sm:text-sm text-center transition active:scale-95 shadow-2xs ${
                      selectedChoice === opt
                        ? opt === currentTrial.correctAnswer
                          ? "bg-[#eff8f4] border-[#0d6f65] text-[#0d6f65]"
                          : "bg-[#fff1f2] border-[#cb4a33] text-[#cb4a33]"
                        : "bg-white border-[#ded9d0] hover:border-[#5c52e8] text-[#111827]"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => advanceQuestion(false)}
                className="text-xs text-[#666778] hover:text-[#111827] underline transition"
              >
                Can't recall? Skip &rarr;
              </button>
            </div>
          </div>
        )}

        {/* 4. LEVEL COMPLETE / GAME COMPLETE */}
        {(phase === "levelComplete" || phase === "gameComplete") && (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={50}
            score={calculatedScore}
            accuracy={Math.round((correctAnswers / TOTAL_QUESTIONS) * 100)}
            performanceText={
              correctAnswers >= 4
                ? "Excellent associative recognition and episodic retrieval!"
                : "Good effort! Regular recall exercises rebuild episodic associations."
            }
            condition="amnesia"
            metrics={resultMetrics}
            saveStatus={saveStatus}
            onNextLevel={handleNextLevel}
            onPlayAgain={handlePlayAgain}
            onFinish={close}
            levelEmoji={levelEmoji}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
