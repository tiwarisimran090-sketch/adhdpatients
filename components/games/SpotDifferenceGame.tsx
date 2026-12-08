"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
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

type SceneItem = {
  id: number;
  symbol: string;
  name: string;
  isDifferent: boolean;
  diffSymbol?: string;
};

const THEMES_BY_LEVEL: Record<number, { themeName: string; diffCount: number; items: Array<{ id: number; symbol: string; name: string; diffSymbol: string }> }> = {
  1: {
    themeName: "Sunny Garden",
    diffCount: 3,
    items: [
      { id: 1, symbol: "☀️", name: "Sun", diffSymbol: "🌤️" },
      { id: 2, symbol: "🌸", name: "Flower", diffSymbol: "🌻" },
      { id: 3, symbol: "🏠", name: "House", diffSymbol: "🏡" },
      { id: 4, symbol: "🌳", name: "Tree", diffSymbol: "🌲" },
      { id: 5, symbol: "🦋", name: "Butterfly", diffSymbol: "🐝" },
      { id: 6, symbol: "🍎", name: "Apple", diffSymbol: "🍐" },
    ],
  },
  2: {
    themeName: "Morning Pantry",
    diffCount: 3,
    items: [
      { id: 1, symbol: "🫖", name: "Teapot", diffSymbol: "☕" },
      { id: 2, symbol: "🍞", name: "Bread", diffSymbol: "🥐" },
      { id: 3, symbol: "🥛", name: "Milk", diffSymbol: "🧃" },
      { id: 4, symbol: "🍯", name: "Honey", diffSymbol: "🍓" },
      { id: 5, symbol: "🥣", name: "Bowl", diffSymbol: "🍽️" },
      { id: 6, symbol: "🍊", name: "Orange", diffSymbol: "🍋" },
    ],
  },
  3: {
    themeName: "Courtyard Animals",
    diffCount: 4,
    items: [
      { id: 1, symbol: "🐦", name: "Songbird", diffSymbol: "🦉" },
      { id: 2, symbol: "🐈", name: "Cat", diffSymbol: "🐕" },
      { id: 3, symbol: "🐿️", name: "Squirrel", diffSymbol: "🦔" },
      { id: 4, symbol: "🪴", name: "Plant", diffSymbol: "🌾" },
      { id: 5, symbol: "🧺", name: "Basket", diffSymbol: "📦" },
      { id: 6, symbol: "🪑", name: "Chair", diffSymbol: "🛋️" },
    ],
  },
  4: {
    themeName: "Coastal Harbor",
    diffCount: 4,
    items: [
      { id: 1, symbol: "⛵", name: "Sailboat", diffSymbol: "🚢" },
      { id: 2, symbol: "🐟", name: "Fish", diffSymbol: "🐬" },
      { id: 3, symbol: "⚓", name: "Anchor", diffSymbol: "🧭" },
      { id: 4, symbol: "🏖️", name: "Umbrella", diffSymbol: "⛺" },
      { id: 5, symbol: "🦀", name: "Crab", diffSymbol: "🦞" },
      { id: 6, symbol: "🐚", name: "Seashell", diffSymbol: "🪸" },
    ],
  },
  5: {
    themeName: "Antique Library",
    diffCount: 4,
    items: [
      { id: 1, symbol: "📖", name: "Book", diffSymbol: "📜" },
      { id: 2, symbol: "⌛", name: "Hourglass", diffSymbol: "⏰" },
      { id: 3, symbol: "🕯️", name: "Candle", diffSymbol: "🏮" },
      { id: 4, symbol: "👓", name: "Spectacles", diffSymbol: "🔍" },
      { id: 5, symbol: "✒️", name: "Quill", diffSymbol: "✏️" },
      { id: 6, symbol: "🗝️", name: "Key", diffSymbol: "🔒" },
    ],
  },
};

export function SpotDifferenceGame({ level: initialLevel, close, save, language, t }: Props) {
  const [currentLevel, setCurrentLevel] = useState(initialLevel || 1);
  const theme = THEMES_BY_LEVEL[currentLevel] || THEMES_BY_LEVEL[1];

  const [items, setItems] = useState<SceneItem[]>([]);
  const [foundIds, setFoundIds] = useState<Set<number>>(new Set());
  const [misses, setMisses] = useState(0);
  const [phase, setPhase] = useState<"playing" | "levelComplete" | "gameComplete">("playing");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastScore, setLastScore] = useState(0);
  const [startedAt, setStartedAt] = useState(Date.now());

  const initGame = (lvl: number) => {
    const clamped = Math.max(1, Math.min(5, lvl));
    setCurrentLevel(clamped);
    const lvlTheme = THEMES_BY_LEVEL[clamped] || THEMES_BY_LEVEL[1];
    setFoundIds(new Set());
    setMisses(0);
    setSaveStatus("idle");
    setStartedAt(Date.now());
    setPhase("playing");

    const pool = lvlTheme.items;
    const diffIndices = new Set<number>();
    while (diffIndices.size < lvlTheme.diffCount) {
      diffIndices.add(Math.floor(Math.random() * pool.length));
    }

    const sceneItems: SceneItem[] = pool.map((base, idx) => ({
      id: base.id,
      symbol: base.symbol,
      name: base.name,
      isDifferent: diffIndices.has(idx),
      diffSymbol: diffIndices.has(idx) ? base.diffSymbol : base.symbol,
    }));

    setItems(sceneItems);
  };

  useEffect(() => {
    initGame(currentLevel);
  }, []);

  const finishLevel = useCallback(
    async (foundCount: number, errorCount: number) => {
      const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const accuracy = theme.diffCount > 0 ? foundCount / (foundCount + errorCount || 1) : 1;
      const finalScore = Math.max(40, Math.min(100, Math.round(accuracy * 100)));
      setLastScore(finalScore);
      setSaveStatus("saving");

      try {
        await save(
          finalScore,
          duration,
          {
            level: currentLevel,
            differencesFound: foundCount,
            totalDifferences: theme.diffCount,
            misses: errorCount,
          },
          false // Keep modal open!
        );
        setSaveStatus("saved");
      } catch (err) {
        console.error("Failed to save Spot The Difference:", err);
        setSaveStatus("error");
      }

      if (currentLevel >= 5) {
        setPhase("gameComplete");
      } else {
        setPhase("levelComplete");
      }
    },
    [startedAt, currentLevel, theme.diffCount, save]
  );

  const handleTapModifiedItem = (item: SceneItem) => {
    if (phase !== "playing") return;

    if (item.isDifferent) {
      if (!foundIds.has(item.id)) {
        const nextFound = new Set(foundIds);
        nextFound.add(item.id);
        setFoundIds(nextFound);

        if (nextFound.size === theme.diffCount) {
          setTimeout(() => {
            void finishLevel(nextFound.size, misses);
          }, 500);
        }
      }
    } else {
      setMisses((m) => m + 1);
    }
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
    { label: "Differences Found", value: `${foundIds.size}/${theme.diffCount}`, color: "success" },
    { label: "Visual Attention", value: `${lastScore}%`, color: "accent" },
    { label: "Missed Taps", value: misses, color: misses > 2 ? "warning" : "default" },
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title="Spot The Difference"
          icon="🔍"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={foundIds.size}
          totalQuestions={theme.diffCount}
          phase={phase}
          onSelectLevel={initGame}
          onExit={close}
          customSubtitle={`${theme.themeName} · Level ${currentLevel}`}
        />

        {phase === "playing" ? (
          <div className="space-y-4 py-1 text-center animate-in fade-in duration-200">
            {/* Header info */}
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#5c52e8] bg-[#ebe9ff] px-3 py-1 rounded-xl border border-[#ded9d0]">
                Theme: {theme.themeName}
              </span>
              <span className="font-bold text-[#0d6f65] bg-[#eff8f4] px-3 py-1 rounded-xl border border-[#cbded8]">
                Found: {foundIds.size} of {theme.diffCount}
              </span>
            </div>

            {/* Side-by-side Scenes */}
            <div className="grid grid-cols-2 gap-2.5">
              {/* Left Panel: Original Reference */}
              <div className="p-3 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl">
                <div className="text-[11px] font-bold text-[#666778] mb-2 uppercase tracking-wider">
                  Original Scene
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="h-14 rounded-xl bg-white border border-[#ded9d0] flex items-center justify-center text-2xl select-none shadow-xs"
                    >
                      {item.symbol}
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Panel: Modified Scene with Differences to Tap */}
              <div className="p-3 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl">
                <div className="text-[11px] font-bold text-[#5c52e8] mb-2 uppercase tracking-wider">
                  Tap Differences Below
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {items.map((item) => {
                    const isFound = foundIds.has(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleTapModifiedItem(item)}
                        className={`h-14 rounded-xl flex items-center justify-center text-2xl transition shadow-xs cursor-pointer active:scale-95 border-2 ${
                          isFound
                            ? "bg-[#eff8f4] border-[#0d6f65] scale-95 ring-2 ring-[#0d6f65]/40"
                            : "bg-white border-[#ded9d0] hover:border-[#5c52e8]"
                        }`}
                      >
                        {isFound ? "✓" : item.diffSymbol}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => finishLevel(theme.diffCount, misses + 1)}
                className="text-xs text-[#666778] hover:text-[#111827] underline transition"
              >
                Can't find the rest? Finish round &rarr;
              </button>
            </div>
          </div>
        ) : (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={lastScore}
            accuracy={lastScore}
            performanceText="Differences spotted! Visual discrimination and comparison active."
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
