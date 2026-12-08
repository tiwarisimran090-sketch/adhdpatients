"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Dialog, DialogContent } from "../ui/dialog";
import { Check, ArrowRight, Clock } from "lucide-react";
import { GameHeader } from "./common/GameHeader";
import { GameCompletionModal, MetricItem } from "./common/GameCompletionModal";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>, shouldClose?: boolean) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

const COLOR_PALETTE = [
  { name: "Rose", color: "#F43F5E", label: "Pink / Red" },
  { name: "Emerald", color: "#10B981", label: "Green" },
  { name: "Sky", color: "#0EA5E9", label: "Blue" },
  { name: "Amber", color: "#F59E0B", label: "Yellow" },
  { name: "Purple", color: "#8B5CF6", label: "Purple" },
  { name: "Orange", color: "#F97316", label: "Orange" },
];

export function ColorRecallGame({ level: initialLevel, close, save, language, t }: Props) {
  const [currentLevel, setCurrentLevel] = useState(Math.max(1, Math.min(5, initialLevel || 1)));
  const TOTAL_ROUNDS = 5;

  const gridSize = currentLevel >= 4 ? 9 : 4; // 2x2 for L1-3, 3x3 for L4-5
  const colorCount = currentLevel <= 2 ? 3 : currentLevel === 3 ? 4 : 5;
  const availableColors = COLOR_PALETTE.slice(0, colorCount);
  const displaySeconds = currentLevel <= 2 ? 4 : currentLevel === 3 ? 3 : 3;

  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<"memorize" | "recall" | "feedback" | "levelComplete" | "gameComplete">("memorize");
  const [targetGrid, setTargetGrid] = useState<string[]>([]);
  const [playerGrid, setPlayerGrid] = useState<string[]>([]);
  const [selectedColor, setSelectedColor] = useState<string>(availableColors[0].color);
  const [correctRounds, setCorrectRounds] = useState(0);
  const [totalErrors, setTotalErrors] = useState(0);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [countdown, setCountdown] = useState(displaySeconds);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [calculatedScore, setCalculatedScore] = useState(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const generateRound = useCallback(
    (lvl: number) => {
      const gSize = lvl >= 4 ? 9 : 4;
      const cCount = lvl <= 2 ? 3 : lvl === 3 ? 4 : 5;
      const colors = COLOR_PALETTE.slice(0, cCount);
      const dSecs = lvl <= 2 ? 4 : 3;

      const grid: string[] = [];
      for (let i = 0; i < gSize; i++) {
        const randomColor = colors[Math.floor(Math.random() * colors.length)].color;
        grid.push(randomColor);
      }
      setTargetGrid(grid);
      setPlayerGrid(new Array(gSize).fill(""));
      setSelectedColor(colors[0].color);
      setPhase("memorize");
      setCountdown(dSecs);
    },
    []
  );

  useEffect(() => {
    generateRound(currentLevel);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [round, currentLevel, generateRound]);

  // Memorize countdown
  useEffect(() => {
    if (phase === "memorize") {
      timerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            setPhase("recall");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase]);

  const handleCellClick = (index: number) => {
    if (phase !== "recall") return;
    const next = [...playerGrid];
    next[index] = selectedColor;
    setPlayerGrid(next);
  };

  const finishLevel = useCallback(
    async (finalCorrectRounds: number, finalErrors: number) => {
      const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const score = Math.max(
        30,
        Math.min(100, Math.round((finalCorrectRounds / TOTAL_ROUNDS) * 80 + Math.max(0, 20 - finalErrors * 2)))
      );
      setCalculatedScore(score);
      setSaveStatus("saving");

      try {
        await save(
          score,
          durationSeconds,
          {
            level: currentLevel,
            accuracy: finalCorrectRounds / TOTAL_ROUNDS,
            errors: finalErrors,
            gridSize,
          },
          false // Keep modal open!
        );
        setSaveStatus("saved");
      } catch (err) {
        console.error("Failed to save Color Recall:", err);
        setSaveStatus("error");
      }

      if (currentLevel >= 5) {
        setPhase("gameComplete");
      } else {
        setPhase("levelComplete");
      }
    },
    [startedAt, currentLevel, gridSize, save]
  );

  const handleCheck = () => {
    let errors = 0;
    for (let i = 0; i < gridSize; i++) {
      if (playerGrid[i] !== targetGrid[i]) errors++;
    }

    const nextErrors = totalErrors + errors;
    setTotalErrors(nextErrors);
    const nextCorrect = correctRounds + (errors === 0 ? 1 : 0);
    if (errors === 0) setCorrectRounds(nextCorrect);

    setPhase("feedback");

    setTimeout(() => {
      if (round >= TOTAL_ROUNDS - 1) {
        void finishLevel(nextCorrect, nextErrors);
      } else {
        setRound((r) => r + 1);
      }
    }, 1200);
  };

  const resetToLevel = (lvl: number) => {
    const clamped = Math.max(1, Math.min(5, lvl));
    setCurrentLevel(clamped);
    setRound(0);
    setCorrectRounds(0);
    setTotalErrors(0);
    setSaveStatus("idle");
    setStartedAt(Date.now());
    generateRound(clamped);
  };

  const handleNextLevel = () => {
    if (currentLevel < 5) {
      resetToLevel(currentLevel + 1);
    }
  };

  const handlePlayAgain = () => {
    resetToLevel(currentLevel);
  };

  const isFilled = playerGrid.every((c) => c !== "");

  const resultMetrics: MetricItem[] = [
    { label: "Grids Recalled", value: `${correctRounds}/${TOTAL_ROUNDS}`, color: "success" },
    { label: "Visual Working Memory", value: `${calculatedScore}%`, color: "accent" },
    { label: "Mismatched Cells", value: totalErrors, color: totalErrors > 3 ? "warning" : "default" },
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title="Color Recall"
          icon="🎨"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={round}
          totalQuestions={TOTAL_ROUNDS}
          phase={phase}
          onSelectLevel={resetToLevel}
          onExit={close}
          customSubtitle={`Visual Memory Grid · Level ${currentLevel} (${gridSize === 9 ? "3×3" : "2×2"} Grid)`}
        />

        {phase !== "levelComplete" && phase !== "gameComplete" ? (
          <div className="space-y-4 py-1 text-center animate-in fade-in duration-150">
            {/* Countdown / Phase Header */}
            <div className="text-xs font-semibold">
              {phase === "memorize" && (
                <span className="text-[#5c52e8] flex items-center justify-center gap-1.5 animate-pulse font-bold">
                  <Clock className="w-4 h-4" /> Memorize the colors: {countdown}s remaining
                </span>
              )}
              {phase === "recall" && (
                <span className="text-[#0d6f65] font-bold">
                  Select a color below, then tap each cell to paint it
                </span>
              )}
              {phase === "feedback" && (
                <span className="text-[#111827] font-bold">
                  Checking your memory...
                </span>
              )}
            </div>

            {/* Grid Display */}
            <div
              className={`grid gap-2 p-3 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-3xl mx-auto shadow-inner transition-all ${
                gridSize === 9 ? "grid-cols-3 w-56 h-56 sm:w-64 sm:h-64" : "grid-cols-2 w-44 h-44 sm:w-52 sm:h-52"
              }`}
            >
              {(phase === "memorize" || phase === "feedback" ? targetGrid : playerGrid).map((c, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleCellClick(i)}
                  disabled={phase !== "recall"}
                  style={{ backgroundColor: c || "#FFFFFF" }}
                  className={`rounded-2xl border-2 transition-all shadow-xs ${
                    phase === "recall"
                      ? "border-[#ded9d0] hover:border-[#5c52e8] active:scale-95 cursor-pointer"
                      : "border-transparent cursor-default"
                  }`}
                />
              ))}
            </div>

            {/* Palette Picker (Visible in recall) */}
            {phase === "recall" && (
              <div className="space-y-3">
                <div className="flex items-center justify-center gap-2.5">
                  {availableColors.map((cp) => (
                    <button
                      key={cp.color}
                      type="button"
                      onClick={() => setSelectedColor(cp.color)}
                      style={{ backgroundColor: cp.color }}
                      className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl shadow-xs transition cursor-pointer ${
                        selectedColor === cp.color
                          ? "ring-4 ring-[#111827] scale-110"
                          : "opacity-80 hover:opacity-100"
                      }`}
                      aria-label={`Select ${cp.name}`}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleCheck}
                  disabled={!isFilled}
                  className="w-full py-3 rounded-2xl bg-[#5c52e8] hover:bg-[#483fd4] active:bg-[#3d33b8] disabled:opacity-40 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-1.5 active:scale-98"
                >
                  <Check className="w-4 h-4" /> Check Pattern
                </button>
              </div>
            )}

            {/* Memorize early skip */}
            {phase === "memorize" && (
              <button
                type="button"
                onClick={() => {
                  if (timerRef.current) clearInterval(timerRef.current);
                  setPhase("recall");
                }}
                className="py-2 px-5 rounded-xl border border-[#ded9d0] hover:bg-[#f8f6f0] text-xs font-bold text-[#666778] transition"
              >
                I'm ready now &rarr;
              </button>
            )}
          </div>
        ) : (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={calculatedScore}
            accuracy={calculatedScore}
            performanceText="Color grid sequence complete! Visual working memory reinforced."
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
