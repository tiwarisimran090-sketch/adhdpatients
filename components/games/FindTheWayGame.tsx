"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Dialog, DialogContent } from "../ui/dialog";
import { GameHeader } from "./common/GameHeader";
import { GameCompletionModal, MetricItem } from "./common/GameCompletionModal";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>, shouldClose?: boolean) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

// 5x5 Maze grids: 0 = Path, 1 = Wall, 2 = Start, 3 = Goal
const MAZES = [
  // Maze 1 (Level 1)
  [
    [2, 0, 1, 0, 0],
    [1, 0, 1, 0, 1],
    [0, 0, 0, 0, 1],
    [0, 1, 1, 0, 0],
    [0, 0, 0, 1, 3],
  ],
  // Maze 2 (Level 2)
  [
    [2, 0, 0, 0, 1],
    [1, 1, 1, 0, 1],
    [0, 0, 0, 0, 0],
    [0, 1, 1, 1, 0],
    [0, 0, 0, 1, 3],
  ],
  // Maze 3 (Level 3)
  [
    [2, 0, 0, 1, 0],
    [1, 1, 0, 1, 0],
    [0, 0, 0, 0, 0],
    [0, 1, 1, 0, 1],
    [0, 0, 1, 0, 3],
  ],
  // Maze 4 (Level 4)
  [
    [2, 0, 1, 0, 0],
    [0, 1, 1, 0, 1],
    [0, 0, 0, 0, 0],
    [1, 1, 0, 1, 0],
    [0, 0, 0, 1, 3],
  ],
  // Maze 5 (Level 5)
  [
    [2, 1, 0, 0, 0],
    [0, 1, 0, 1, 0],
    [0, 0, 0, 1, 0],
    [1, 1, 0, 0, 0],
    [0, 0, 1, 1, 3],
  ],
];

export function FindTheWayGame({ level: initialLevel, close, save, language, t }: Props) {
  const [currentLevel, setCurrentLevel] = useState(initialLevel || 1);
  const maze = MAZES[(currentLevel - 1) % MAZES.length] || MAZES[0];
  const [pos, setPos] = useState<[number, number]>([0, 0]);
  const [moves, setMoves] = useState(0);
  const [wrongTurns, setWrongTurns] = useState(0);
  const [hitWall, setHitWall] = useState(false);
  const [phase, setPhase] = useState<"playing" | "levelComplete" | "gameComplete">("playing");
  const [startedAt, setStartedAt] = useState(Date.now());
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [calculatedScore, setCalculatedScore] = useState(0);

  const resetGame = (newLevel = currentLevel) => {
    const clamped = Math.max(1, Math.min(5, newLevel));
    setCurrentLevel(clamped);
    setPos([0, 0]);
    setMoves(0);
    setWrongTurns(0);
    setHitWall(false);
    setPhase("playing");
    setSaveStatus("idle");
    setStartedAt(Date.now());
  };

  const finishLevel = useCallback(
    async (finalMoves: number, finalWrongTurns: number) => {
      const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const score = Math.max(45, Math.min(100, Math.round(100 - finalWrongTurns * 5 - Math.max(0, finalMoves - 10) * 3)));
      setCalculatedScore(score);
      setSaveStatus("saving");

      try {
        await save(
          score,
          duration,
          {
            level: currentLevel,
            moves: finalMoves,
            wrongTurns: finalWrongTurns,
            completionTimeMs: duration * 1000,
          },
          false // Keep modal open!
        );
        setSaveStatus("saved");
      } catch (err) {
        console.error("Failed to save Find The Way level:", err);
        setSaveStatus("error");
      }

      if (currentLevel >= 5) {
        setPhase("gameComplete");
      } else {
        setPhase("levelComplete");
      }
    },
    [startedAt, currentLevel, save]
  );

  const move = useCallback(
    (dr: number, dc: number) => {
      if (phase !== "playing") return;
      const nr = pos[0] + dr;
      const nc = pos[1] + dc;

      // Check boundary and wall
      if (nr < 0 || nr >= 5 || nc < 0 || nc >= 5 || maze[nr][nc] === 1) {
        setWrongTurns((w) => w + 1);
        setHitWall(true);
        setTimeout(() => setHitWall(false), 350);
        return;
      }

      const nextMoves = moves + 1;
      setMoves(nextMoves);
      setPos([nr, nc]);

      if (maze[nr][nc] === 3) {
        void finishLevel(nextMoves, wrongTurns);
      }
    },
    [phase, pos, maze, moves, wrongTurns, finishLevel]
  );

  // Direct tap-on-cell path navigation for mobile
  const handleCellClick = (r: number, c: number) => {
    if (phase !== "playing") return;
    const dr = r - pos[0];
    const dc = c - pos[1];
    // Only allow single step orthogonal moves
    if (Math.abs(dr) + Math.abs(dc) === 1) {
      move(dr, dc);
    }
  };

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phase !== "playing") return;
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
        e.preventDefault();
        move(-1, 0);
      } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
        e.preventDefault();
        move(1, 0);
      } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        move(0, -1);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        move(0, 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [phase, move]);

  const handleNextLevel = () => {
    if (currentLevel < 5) {
      resetGame(currentLevel + 1);
    }
  };

  const handlePlayAgain = () => {
    resetGame(currentLevel);
  };

  const resultMetrics: MetricItem[] = [
    { label: "Steps Taken", value: moves, color: "default" },
    { label: "Blocked Turns", value: wrongTurns, color: wrongTurns > 2 ? "warning" : "default" },
    { label: "Visuospatial Plan", value: `${calculatedScore}%`, color: "success" },
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title="Find The Way"
          icon="🧭"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={phase === "playing" ? 0 : 4}
          totalQuestions={5}
          phase={phase}
          onSelectLevel={resetGame}
          onExit={close}
          customSubtitle={`Visuospatial Planning & Maze Navigation · Level ${currentLevel}`}
        />

        {phase === "playing" ? (
          <div className="space-y-3.5 py-2 text-center animate-in fade-in duration-150">
            {/* 5x5 Maze Display */}
            <div
              className={`inline-grid grid-cols-5 gap-2 p-3 sm:p-4 bg-[#f8f6f0] border-2 ${
                hitWall ? "border-[#cb4a33] bg-[#cb4a33]/5" : "border-[#ded9d0]"
              } rounded-3xl mx-auto shadow-inner transition-colors`}
            >
              {maze.map((row, r) =>
                row.map((cell, c) => {
                  const isPlayer = pos[0] === r && pos[1] === c;
                  const isWall = cell === 1;
                  const isGoal = cell === 3;
                  const isStart = cell === 2;

                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => handleCellClick(r, c)}
                      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center font-bold text-xl sm:text-2xl transition-all select-none cursor-pointer ${
                        isPlayer
                          ? "bg-[#5c52e8] text-white shadow-lg ring-4 ring-[#5c52e8]/20 scale-105 z-10"
                          : isWall
                          ? "bg-[#24233a] text-[#8c857b] border border-[#111827] cursor-not-allowed"
                          : isGoal
                          ? "bg-[#0d6f65] text-white shadow-md animate-bounce"
                          : isStart
                          ? "bg-[#ebe9ff] text-[#5c52e8] border border-[#ded9d0]"
                          : "bg-[#fffdf9] border border-[#ded9d0] shadow-xs hover:border-[#5c52e8]"
                      }`}
                    >
                      {isPlayer ? "🚶" : isGoal ? "🏁" : isStart ? "S" : isWall ? "🧱" : ""}
                    </button>
                  );
                })
              )}
            </div>

            {/* Stats */}
            <div className="flex justify-center items-center gap-3 text-xs font-semibold text-[#666778]">
              <span className="px-3 py-1.5 bg-[#f8f6f0] border border-[#ded9d0] rounded-xl">
                Moves: <b className="text-[#111827]">{moves}</b>
              </span>
              <span className="px-3 py-1.5 bg-[#f8f6f0] border border-[#ded9d0] rounded-xl">
                Blocked: <b className="text-[#cb4a33]">{wrongTurns}</b>
              </span>
            </div>

            {/* Directional Pad */}
            <div className="pt-1">
              <p className="text-[11px] text-[#666778] mb-1.5 font-medium">
                Tap arrows, tap neighbor cell, or use keyboard arrow keys:
              </p>
              <div className="flex flex-col items-center gap-1.5">
                {/* UP Button */}
                <button
                  type="button"
                  onClick={() => move(-1, 0)}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#5c52e8] hover:bg-[#483fd4] active:bg-[#3d33b8] text-white flex flex-col items-center justify-center shadow-md active:scale-95 transition border-2 border-[#5c52e8]/40"
                  aria-label="Move Up"
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m18 15-6-6-6 6" />
                  </svg>
                  <span className="text-[9px] font-extrabold tracking-wider text-white/90">UP</span>
                </button>

                {/* LEFT, DOWN, RIGHT Buttons */}
                <div className="flex gap-2.5 justify-center">
                  <button
                    type="button"
                    onClick={() => move(0, -1)}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#5c52e8] hover:bg-[#483fd4] active:bg-[#3d33b8] text-white flex flex-col items-center justify-center shadow-md active:scale-95 transition border-2 border-[#5c52e8]/40"
                    aria-label="Move Left"
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m15 18-6-6 6-6" />
                    </svg>
                    <span className="text-[9px] font-extrabold tracking-wider text-white/90">LEFT</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => move(1, 0)}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#5c52e8] hover:bg-[#483fd4] active:bg-[#3d33b8] text-white flex flex-col items-center justify-center shadow-md active:scale-95 transition border-2 border-[#5c52e8]/40"
                    aria-label="Move Down"
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                    <span className="text-[9px] font-extrabold tracking-wider text-white/90">DOWN</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => move(0, 1)}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#5c52e8] hover:bg-[#483fd4] active:bg-[#3d33b8] text-white flex flex-col items-center justify-center shadow-md active:scale-95 transition border-2 border-[#5c52e8]/40"
                    aria-label="Move Right"
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m9 18 6-6-6-6" />
                    </svg>
                    <span className="text-[9px] font-extrabold tracking-wider text-white/90">RIGHT</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => finishLevel(moves + 5, wrongTurns)}
                className="text-xs text-[#666778] hover:text-[#111827] underline transition"
              >
                Skip maze & complete level &rarr;
              </button>
            </div>
          </div>
        ) : (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={calculatedScore}
            accuracy={calculatedScore}
            performanceText="Goal reached! Spatial orientation and pathway planning verified."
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
