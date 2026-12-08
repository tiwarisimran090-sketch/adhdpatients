"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Dialog, DialogContent } from "../ui/dialog";
import { Mic, MicOff, Plus, Clock, AlertCircle } from "lucide-react";
import { createSpeechRecognizer } from "../../voice";
import { GameHeader } from "./common/GameHeader";
import { GameCompletionModal, MetricItem } from "./common/GameCompletionModal";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>, shouldClose?: boolean) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

const CATEGORIES_BY_LEVEL = [
  {
    name: "Fruits & Berries",
    icon: "🍎",
    prompt: "Name as many fruits as you can in 30 seconds",
    validList: [
      "apple", "banana", "mango", "orange", "grape", "grapes", "papaya", "guava",
      "watermelon", "pineapple", "strawberry", "pear", "peach", "pomegranate",
      "lemon", "lime", "chikoo", "lychee", "seb", "aam", "kela", "santre", "anar", "berry", "cherry"
    ],
  },
  {
    name: "Animals & Birds",
    icon: "🐘",
    prompt: "Name as many animals or birds as you can in 30 seconds",
    validList: [
      "dog", "cat", "elephant", "cow", "horse", "lion", "tiger", "goat", "sheep",
      "monkey", "deer", "rabbit", "bear", "camel", "fox", "kutta", "billi", "haathi",
      "gai", "sher", "bird", "sparrow", "crow", "parrot", "peacock", "pigeon", "duck"
    ],
  },
  {
    name: "Kitchen & Cooking Items",
    icon: "🍳",
    prompt: "Name items found in a kitchen in 30 seconds",
    validList: [
      "spoon", "fork", "plate", "cup", "knife", "pan", "pot", "stove",
      "refrigerator", "fridge", "bowl", "glass", "kadhai", "tawa", "belan",
      "chimta", "masala", "tray", "jug", "oven", "toaster", "dish", "kettle"
    ],
  },
  {
    name: "Clothing & Footwear",
    icon: "👔",
    prompt: "Name articles of clothing or accessories in 30 seconds",
    validList: [
      "shirt", "pants", "dress", "sari", "kurta", "shoes", "socks", "hat", "cap",
      "scarf", "coat", "jacket", "sweater", "shawl", "chappal", "sandals", "belt",
      "gloves", "dupatta", "pajama", "dhoti"
    ],
  },
  {
    name: "Flowers & Garden Plants",
    icon: "🌻",
    prompt: "Name flowers, trees, or garden plants in 30 seconds",
    validList: [
      "rose", "jasmine", "lotus", "sunflower", "marigold", "tulip", "daisy", "orchid",
      "lily", "hibiscus", "neem", "banyan", "peepal", "mango tree", "tulsi", "fern",
      "gulab", "chameli", "kamal", "genda"
    ],
  },
];

type VoiceState = "idle" | "listening" | "processing" | "error";

export function CategoryChallengeGame({ level: initialLevel, close, save, language, t }: Props) {
  const [currentLevel, setCurrentLevel] = useState(initialLevel || 1);
  const category = CATEGORIES_BY_LEVEL[(currentLevel - 1) % CATEGORIES_BY_LEVEL.length] || CATEGORIES_BY_LEVEL[0];

  const [phase, setPhase] = useState<"ready" | "active" | "levelComplete" | "gameComplete">("ready");
  const [timeLeft, setTimeLeft] = useState(30);
  const [currentWord, setCurrentWord] = useState("");
  const [words, setWords] = useState<string[]>([]);
  const [duplicates, setDuplicates] = useState(0);
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastScore, setLastScore] = useState(0);
  const [startedAt, setStartedAt] = useState(Date.now());

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const recognizerRef = useRef<any>(null);
  const processedTokensRef = useRef<Set<string>>(new Set());

  const initGame = (lvl: number) => {
    const clamped = Math.max(1, Math.min(5, lvl));
    setCurrentLevel(clamped);
    setTimeLeft(30);
    setWords([]);
    setDuplicates(0);
    setCurrentWord("");
    setSaveStatus("idle");
    setStartedAt(Date.now());
    setPhase("ready");
  };

  useEffect(() => {
    initGame(currentLevel);
  }, []);

  const addWord = useCallback((w: string) => {
    const clean = w.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "");
    if (!clean || clean.length < 2) return;

    setWords((prev) => {
      if (prev.includes(clean)) {
        setDuplicates((d) => d + 1);
        return prev;
      }
      return [...prev, clean];
    });
    setCurrentWord("");
  }, []);

  const stopRecognizer = async () => {
    if (recognizerRef.current) {
      try {
        await recognizerRef.current.stop();
      } catch {
        // ignore
      }
      recognizerRef.current = null;
    }
  };

  const finishLevel = useCallback(
    async (finalWords: string[], finalDuplicates: number) => {
      if (timerRef.current) clearInterval(timerRef.current);
      await stopRecognizer();

      const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const validMatches = finalWords.filter((w) =>
        category.validList.some((v) => v.toLowerCase().includes(w) || w.includes(v.toLowerCase()))
      ).length;

      // Scoring: 5 words = 75, 8 words = 90, 10+ words = 100
      const calculated = Math.max(30, Math.min(100, Math.round(validMatches * 10 + finalWords.length * 2 - finalDuplicates * 3)));
      setLastScore(calculated);
      setSaveStatus("saving");

      try {
        await save(
          calculated,
          duration,
          {
            level: currentLevel,
            category: category.name,
            totalWordsCount: finalWords.length,
            validMatchesCount: validMatches,
            duplicatesCount: finalDuplicates,
          },
          false // Keep modal open!
        );
        setSaveStatus("saved");
      } catch (err) {
        console.error("Failed to save Category Challenge:", err);
        setSaveStatus("error");
      }

      if (currentLevel >= 5) {
        setPhase("gameComplete");
      } else {
        setPhase("levelComplete");
      }
    },
    [startedAt, currentLevel, category, save]
  );

  useEffect(() => {
    if (phase === "active") {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            void finishLevel(words, duplicates);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase, words, duplicates, finishLevel]);

  const handleVoiceToggle = async () => {
    if (voiceState === "listening") {
      await stopRecognizer();
      setVoiceState("idle");
      return;
    }

    setVoiceError(null);
    try {
      const locale = language === "hi" ? "hi-IN" : "en-IN";
      const recognizer = await createSpeechRecognizer("browser", locale);

      recognizer.onTranscript((result: { text: string; final?: boolean }) => {
        if (!result.text) return;
        const tokens = result.text.split(/\s+/);
        tokens.forEach((token: string) => {
          const cleanToken = token.trim().toLowerCase();
          if (cleanToken.length >= 2 && !processedTokensRef.current.has(cleanToken)) {
            processedTokensRef.current.add(cleanToken);
            addWord(cleanToken);
          }
        });
      });

      recognizer.onError((err: { message?: string }) => {
        setVoiceState("error");
        setVoiceError(err?.message || "Microphone access unavailable.");
      });

      recognizerRef.current = recognizer;
      await recognizer.start();
      setVoiceState("listening");
    } catch {
      setVoiceState("error");
      setVoiceError("Microphone is not supported in this browser. Please type words.");
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentWord.trim()) return;
    addWord(currentWord);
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
    { label: "Words Named", value: words.length, color: "success" },
    { label: "Verbal Fluency", value: `${lastScore}%`, color: "accent" },
    { label: "Duplicates", value: duplicates, color: duplicates > 2 ? "warning" : "default" },
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title="Category Challenge"
          icon="⏱️"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={phase === "active" ? 30 - timeLeft : 0}
          totalQuestions={30}
          phase={phase}
          onSelectLevel={initGame}
          onExit={close}
          customSubtitle={`Verbal Fluency & Category Association · Level ${currentLevel}`}
        />

        {phase === "ready" && (
          <div className="py-8 text-center space-y-4 animate-in fade-in duration-200">
            <div className="w-20 h-20 rounded-3xl bg-[#f8f6f0] border-2 border-[#ded9d0] flex items-center justify-center mx-auto text-4xl shadow-xs">
              {category.icon}
            </div>
            <div>
              <h3 className="text-xl font-bold font-['Instrument_Serif',Georgia,serif] text-[#111827]">
                {category.name}
              </h3>
              <p className="text-xs text-[#666778] mt-1 max-w-xs mx-auto">
                {category.prompt}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setStartedAt(Date.now());
                setPhase("active");
              }}
              className="py-3 px-8 rounded-2xl bg-[#5c52e8] hover:bg-[#483fd4] active:bg-[#3d33b8] text-white font-bold text-sm shadow-md transition active:scale-98"
            >
              Start 30s Timer &rarr;
            </button>
          </div>
        )}

        {phase === "active" && (
          <div className="space-y-3.5 py-1 animate-in fade-in duration-150">
            {/* Timer and Count Bar */}
            <div className="flex items-center justify-between p-3 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl text-xs font-bold">
              <span className="flex items-center gap-1.5 text-[#5c52e8]">
                <Clock className="w-4 h-4" /> {timeLeft}s remaining
              </span>
              <span className="text-[#0d6f65]">
                {words.length} items named
              </span>
            </div>

            {/* Category Banner */}
            <div className="p-3 bg-[#ebe9ff]/50 border border-[#ded9d0] rounded-2xl flex items-center gap-3">
              <span className="text-3xl">{category.icon}</span>
              <div>
                <span className="text-xs font-bold text-[#111827] block">{category.name}</span>
                <span className="text-[11px] text-[#666778]">{category.prompt}</span>
              </div>
            </div>

            {/* Input Bar */}
            <form onSubmit={handleTextSubmit} className="flex gap-2">
              <input
                type="text"
                value={currentWord}
                onChange={(e) => setCurrentWord(e.target.value)}
                placeholder="Type item and press Enter..."
                className="flex-1 px-4 py-3 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl text-sm outline-none focus:border-[#5c52e8] text-[#111827] shadow-xs"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={handleVoiceToggle}
                className={`px-3 py-3 rounded-2xl text-white text-xs font-bold flex items-center gap-1 transition shadow-xs shrink-0 ${
                  voiceState === "listening" ? "bg-[#cb4a33] animate-pulse" : "bg-[#5c52e8] hover:bg-[#483fd4]"
                }`}
              >
                {voiceState === "listening" ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{voiceState === "listening" ? "Stop" : "Mic"}</span>
              </button>
              <button
                type="submit"
                disabled={!currentWord.trim()}
                className="w-11 h-11 rounded-2xl bg-[#111827] hover:bg-[#24233a] disabled:opacity-40 text-white flex items-center justify-center transition shadow-xs shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            {/* Word Chips */}
            <div className="p-3.5 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl min-h-[90px] max-h-[140px] overflow-y-auto flex flex-wrap gap-1.5">
              {words.length === 0 ? (
                <span className="text-xs text-[#666778] m-auto italic">
                  Words will appear here as you type or speak
                </span>
              ) : (
                words.map((w, i) => (
                  <span
                    key={`${w}-${i}`}
                    className="px-2.5 py-1 bg-white border border-[#ded9d0] rounded-xl text-xs font-bold text-[#111827] shadow-2xs"
                  >
                    {w}
                  </span>
                ))
              )}
            </div>

            <button
              type="button"
              onClick={() => finishLevel(words, duplicates)}
              className="w-full py-2.5 rounded-xl border border-[#ded9d0] hover:bg-[#f8f6f0] text-xs font-bold text-[#666778] transition"
            >
              Finish round early &rarr;
            </button>
          </div>
        )}

        {(phase === "levelComplete" || phase === "gameComplete") && (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={lastScore}
            accuracy={lastScore}
            performanceText="Category fluency round complete! Semantic retrieval active."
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
