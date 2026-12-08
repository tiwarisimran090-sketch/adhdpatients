"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Dialog, DialogContent } from "../ui/dialog";
import { ArrowUp, ArrowDown, Check, RefreshCw } from "lucide-react";
import { GameHeader } from "./common/GameHeader";
import { GameCompletionModal, MetricItem } from "./common/GameCompletionModal";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>, shouldClose?: boolean) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

type Routine = {
  id: string;
  title: string;
  icon: string;
  steps: string[];
};

const ROUTINES_BY_LEVEL: Record<number, Routine> = {
  1: {
    id: "tea",
    title: "Making Morning Tea",
    icon: "☕",
    steps: [
      "1. Boil water with crushed ginger & cardamom",
      "2. Add black tea leaves to the boiling water",
      "3. Pour in fresh milk and a spoon of sugar",
      "4. Let the tea simmer until rich and golden",
      "5. Strain the hot tea through a sieve into a cup",
    ],
  },
  2: {
    id: "teeth",
    title: "Morning Toothbrushing",
    icon: "🪥",
    steps: [
      "1. Pick up the toothbrush and tube of toothpaste",
      "2. Squeeze a pea-sized amount onto the bristles",
      "3. Brush teeth gently in small circular motions",
      "4. Spit out foam and rinse mouth with fresh water",
      "5. Rinse the brush clean and place it upright to dry",
    ],
  },
  3: {
    id: "breakfast",
    title: "Breakfast & Medicine",
    icon: "🌅",
    steps: [
      "1. Wake up and wash your face with cool water",
      "2. Sit down at the table for a warm breakfast",
      "3. Open the daily morning medicine organizer box",
      "4. Take prescribed morning pills with boiled water",
      "5. Open Neurovia to begin your morning brain exercises",
    ],
  },
  4: {
    id: "garden",
    title: "Evening Garden Care",
    icon: "🪴",
    steps: [
      "1. Put on your gardening gloves and straw hat",
      "2. Check the soil around the flowering jasmine pots",
      "3. Fill the garden watering can at the courtyard tap",
      "4. Gently sprinkle fresh water around all plant roots",
      "5. Wipe the garden tools and hang them in the shed",
    ],
  },
  5: {
    id: "night",
    title: "Night Bedtime Routine",
    icon: "🌙",
    steps: [
      "1. Switch off the television and dining room lights",
      "2. Check and latch the wooden front porch gate",
      "3. Drink a warm half-glass of boiled water",
      "4. Set the bedside morning alarm clock for 7 AM",
      "5. Settle into bed under the warm blanket to sleep",
    ],
  },
};

export function RoutineSequencingGame({ level: initialLevel, close, save, language, t }: Props) {
  const [currentLevel, setCurrentLevel] = useState(initialLevel || 1);
  const currentRoutine = ROUTINES_BY_LEVEL[currentLevel] || ROUTINES_BY_LEVEL[1];

  const [userSteps, setUserSteps] = useState<string[]>([]);
  const [correctSteps, setCorrectSteps] = useState<string[]>([]);
  const [swapsCount, setSwapsCount] = useState(0);
  const [verified, setVerified] = useState(false);
  const [isAllCorrect, setIsAllCorrect] = useState(false);
  const [phase, setPhase] = useState<"playing" | "levelComplete" | "gameComplete">("playing");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastScore, setLastScore] = useState(0);
  const [startedAt, setStartedAt] = useState(Date.now());

  const initGame = (lvl: number) => {
    const clamped = Math.max(1, Math.min(5, lvl));
    setCurrentLevel(clamped);
    const routine = ROUTINES_BY_LEVEL[clamped] || ROUTINES_BY_LEVEL[1];
    setCorrectSteps(routine.steps);
    setSwapsCount(0);
    setVerified(false);
    setIsAllCorrect(false);
    setSaveStatus("idle");
    setStartedAt(Date.now());
    setPhase("playing");

    let shuffled = [...routine.steps];
    while (shuffled.every((s, i) => s === routine.steps[i])) {
      shuffled = shuffled.sort(() => Math.random() - 0.5);
    }
    setUserSteps(shuffled);
  };

  useEffect(() => {
    initGame(currentLevel);
  }, []);

  const moveStep = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= userSteps.length) return;

    const updated = [...userSteps];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;

    setUserSteps(updated);
    setSwapsCount((s) => s + 1);
    setVerified(false);
  };

  const finishLevel = useCallback(
    async (finalScore: number, finalSwaps: number) => {
      const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      setLastScore(finalScore);
      setSaveStatus("saving");

      try {
        await save(
          finalScore,
          duration,
          {
            level: currentLevel,
            routineId: currentRoutine.id,
            swapsCount: finalSwaps,
            isAllCorrect: true,
          },
          false // Keep modal open!
        );
        setSaveStatus("saved");
      } catch (err) {
        console.error("Failed to save Routine Sequencing:", err);
        setSaveStatus("error");
      }

      if (currentLevel >= 5) {
        setPhase("gameComplete");
      } else {
        setPhase("levelComplete");
      }
    },
    [startedAt, currentLevel, currentRoutine.id, save]
  );

  const handleCheckOrder = () => {
    setVerified(true);
    const matches = userSteps.filter((s, i) => s === correctSteps[i]).length;
    const isSuccess = matches === correctSteps.length;
    setIsAllCorrect(isSuccess);

    if (isSuccess) {
      const penalty = Math.max(0, swapsCount - 5) * 4;
      const score = Math.max(50, 100 - penalty);
      setTimeout(() => {
        void finishLevel(score, swapsCount);
      }, 700);
    }
  };

  const handleRevealFinish = () => {
    setUserSteps([...correctSteps]);
    setVerified(true);
    setIsAllCorrect(true);
    setTimeout(() => {
      void finishLevel(60, swapsCount + 5);
    }, 700);
  };

  const handleNextLevel = () => {
    if (currentLevel < 5) {
      initGame(currentLevel + 1);
    }
  };

  const handlePlayAgain = () => {
    initGame(currentLevel);
  };

  const resultMetrics: MetricItem[] = [
    { label: "Steps Reordered", value: "5/5", color: "success" },
    { label: "Executive Planning", value: `${lastScore}%`, color: "accent" },
    { label: "Swaps Used", value: swapsCount, color: swapsCount > 8 ? "warning" : "default" },
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title={currentRoutine.title}
          icon={currentRoutine.icon}
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={verified && isAllCorrect ? 5 : 0}
          totalQuestions={5}
          phase={phase}
          onSelectLevel={initGame}
          onExit={close}
          customSubtitle={`Daily Task Sequencing & Executive Order · Level ${currentLevel}`}
        />

        {phase === "playing" ? (
          <div className="space-y-3.5 py-1 text-center animate-in fade-in duration-200">
            <p className="text-xs text-[#666778]">
              Use the arrows to organize these steps in the correct order (top to bottom):
            </p>

            {/* List of Steps */}
            <div className="space-y-2 text-left">
              {userSteps.map((stepText, idx) => {
                const isCorrectPos = verified && stepText === correctSteps[idx];
                const isWrongPos = verified && stepText !== correctSteps[idx];

                return (
                  <div
                    key={stepText}
                    className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-2 transition ${
                      isCorrectPos
                        ? "bg-[#eff8f4] border-[#0d6f65] text-[#0d6f65]"
                        : isWrongPos
                        ? "bg-[#fff1f2] border-[#cb4a33] text-[#cb4a33]"
                        : "bg-[#f8f6f0] border-[#ded9d0] text-[#111827]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-[#ded9d0]/80 font-bold text-xs flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-semibold truncate">{stepText}</span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveStep(idx, "up")}
                        disabled={idx === 0}
                        className="w-8 h-8 rounded-xl bg-white border border-[#ded9d0] hover:border-[#5c52e8] disabled:opacity-30 flex items-center justify-center text-xs transition"
                        aria-label="Move step up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveStep(idx, "down")}
                        disabled={idx === userSteps.length - 1}
                        className="w-8 h-8 rounded-xl bg-white border border-[#ded9d0] hover:border-[#5c52e8] disabled:opacity-30 flex items-center justify-center text-xs transition"
                        aria-label="Move step down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Verification / Action buttons */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleCheckOrder}
                className="w-full py-3.5 rounded-2xl bg-[#5c52e8] hover:bg-[#483fd4] active:bg-[#3d33b8] text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-1.5 active:scale-98"
              >
                <Check className="w-4 h-4" /> Check Order
              </button>

              <button
                type="button"
                onClick={handleRevealFinish}
                className="text-xs text-[#666778] hover:text-[#111827] underline transition"
              >
                Can't figure it out? Reveal & Finish &rarr;
              </button>
            </div>
          </div>
        ) : (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={lastScore}
            accuracy={lastScore}
            performanceText="Everyday routine organized! Executive sequencing reinforced."
            condition="dementia"
            metrics={resultMetrics}
            saveStatus={saveStatus}
            onNextLevel={handleNextLevel}
            onPlayAgain={handlePlayAgain}
            onFinish={close}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
