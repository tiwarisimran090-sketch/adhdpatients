"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Dialog, DialogContent } from "../ui/dialog";
import { Mic, MicOff, Send, AlertCircle, Loader2 } from "lucide-react";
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

const SCENES_BY_LEVEL = [
  {
    name: "Morning in the Park",
    emojiScene: "🌳 🚶‍♂️ 🐕 🌺 🪑 ☀️ 🐦",
    prompt: "Describe what you notice in this peaceful morning park scene:",
    concepts: ["tree", "dog", "walk", "person", "man", "flower", "bench", "chair", "sun", "bird", "morning", "green", "park"],
  },
  {
    name: "Busy Village Market",
    emojiScene: "🍎 🍌 🛒 👩‍🌾 🧺 🥕 🫖 ☀️",
    prompt: "Describe what you notice in this vibrant market scene:",
    concepts: ["apple", "fruit", "banana", "basket", "vegetable", "carrot", "woman", "farmer", "cart", "market", "tea", "pot"],
  },
  {
    name: "Cozy Living Room",
    emojiScene: "🛋️ 🐱 📖 ☕ 🪴 📻 🕯️",
    prompt: "Describe what you notice in this relaxing cozy room scene:",
    concepts: ["sofa", "couch", "cat", "book", "reading", "tea", "coffee", "cup", "plant", "radio", "music", "candle", "room"],
  },
  {
    name: "Golden Seaside Beach",
    emojiScene: "🏖️ 🌊 ⛵ 🦀 🐚 🌴 ☀️",
    prompt: "Describe what you notice along this calm seaside beach:",
    concepts: ["beach", "sea", "ocean", "water", "wave", "waves", "boat", "sail", "crab", "shell", "palm", "tree", "sun", "sand"],
  },
  {
    name: "Mountain Harvest Courtyard",
    emojiScene: "🏔️ 🌾 🏡 🧺 🍇 🐎 🌻 ⛅",
    prompt: "Describe what you notice in this autumn mountain courtyard:",
    concepts: ["mountain", "field", "house", "basket", "grapes", "horse", "sunflower", "cloud", "harvest", "courtyard", "flower"],
  },
];

type VoiceState = "idle" | "listening" | "processing" | "error";

export function DescribeTheSceneGame({ level: initialLevel, close, save, language, t }: Props) {
  const [currentLevel, setCurrentLevel] = useState(initialLevel || 1);
  const scene = SCENES_BY_LEVEL[(currentLevel - 1) % SCENES_BY_LEVEL.length] || SCENES_BY_LEVEL[0];

  const [description, setDescription] = useState("");
  const [interimText, setInterimText] = useState("");
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"active" | "levelComplete" | "gameComplete">("active");
  const [startedAt, setStartedAt] = useState(Date.now());
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [calculatedScore, setCalculatedScore] = useState(0);

  const recognizerRef = useRef<any>(null);
  const textBeforeListenRef = useRef("");

  const initGame = (lvl: number) => {
    const clamped = Math.max(1, Math.min(5, lvl));
    setCurrentLevel(clamped);
    setDescription("");
    setInterimText("");
    setVoiceState("idle");
    setVoiceError(null);
    setSaveStatus("idle");
    setStartedAt(Date.now());
    setPhase("active");
  };

  useEffect(() => {
    initGame(currentLevel);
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

  useEffect(() => {
    return () => {
      stopRecognizer();
    };
  }, []);

  const handleVoiceToggle = async () => {
    if (voiceState === "listening" || voiceState === "processing") {
      await stopRecognizer();
      setVoiceState("idle");
      return;
    }

    setVoiceError(null);
    try {
      const locale = language === "hi" ? "hi-IN" : "en-IN";
      const recognizer = await createSpeechRecognizer("browser", locale);

      textBeforeListenRef.current = description;

      recognizer.onTranscript((result: { text: string; final?: boolean }) => {
        if (!result.text) return;
        if (result.final) {
          setDescription((prev) => {
            const trimmed = prev.trim();
            return trimmed ? `${trimmed} ${result.text}` : result.text;
          });
          setInterimText("");
        } else {
          setInterimText(result.text);
        }
      });

      recognizer.onError((err: { message?: string }) => {
        setVoiceState("error");
        setVoiceError(err?.message || "Microphone access unavailable. You can type observations directly below.");
      });

      recognizerRef.current = recognizer;
      await recognizer.start();
      setVoiceState("listening");
    } catch {
      setVoiceState("error");
      setVoiceError("Speech recognition not supported in this browser. Please type your thoughts.");
    }
  };

  const words = description
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);

  const matchedConcepts = scene.concepts.filter((concept) =>
    description.toLowerCase().includes(concept.toLowerCase())
  );

  const finishLevel = useCallback(async () => {
    await stopRecognizer();
    const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const wordBonus = Math.min(40, words.length * 4);
    const conceptBonus = Math.min(60, matchedConcepts.length * 15);
    const score = Math.max(40, Math.min(100, 30 + wordBonus + conceptBonus));

    setCalculatedScore(score);
    setSaveStatus("saving");

    try {
      await save(
        score,
        duration,
        {
          level: currentLevel,
          sceneName: scene.name,
          wordCount: words.length,
          conceptsCount: matchedConcepts.length,
        },
        false // Keep modal open!
      );
      setSaveStatus("saved");
    } catch (err) {
      console.error("Failed to save Describe The Scene:", err);
      setSaveStatus("error");
    }

    if (currentLevel >= 5) {
      setPhase("gameComplete");
    } else {
      setPhase("levelComplete");
    }
  }, [startedAt, words.length, matchedConcepts.length, currentLevel, scene.name, save]);

  const handleNextLevel = () => {
    if (currentLevel < 5) {
      initGame(currentLevel + 1);
    }
  };

  const handlePlayAgain = () => {
    initGame(currentLevel);
  };

  const resultMetrics: MetricItem[] = [
    { label: "Words Expressed", value: words.length, color: "default" },
    { label: "Concepts Observed", value: matchedConcepts.length, color: "success" },
    { label: "Verbal Organization", value: `${calculatedScore}%`, color: "accent" },
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title="Describe The Scene"
          icon="🌄"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={phase === "active" ? 0 : 4}
          totalQuestions={5}
          phase={phase}
          onSelectLevel={initGame}
          onExit={close}
          customSubtitle={`Verbal Fluency & Scene Observation · Level ${currentLevel}`}
        />

        {phase === "active" ? (
          <div className="space-y-3.5 py-1 text-center animate-in fade-in duration-200">
            {/* Scene Card */}
            <div className="p-4 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl space-y-2">
              <div className="text-3xl sm:text-4xl tracking-widest select-none py-1">
                {scene.emojiScene}
              </div>
              <p className="text-xs font-semibold text-[#111827]">{scene.prompt}</p>
            </div>

            {/* Voice Status Alert */}
            {voiceState === "listening" && (
              <div className="p-2.5 bg-[#eff8f4] border border-[#cbded8] text-[#0d6f65] rounded-xl flex items-center justify-between text-xs font-bold animate-pulse">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0d6f65] animate-ping" />
                  Listening... Speak freely
                </span>
                {interimText && <span className="italic truncate max-w-[140px]">"{interimText}"</span>}
              </div>
            )}

            {voiceError && (
              <div className="p-2.5 bg-[#fffbeb] border border-[#fde68a] text-[#92400e] rounded-xl flex items-center gap-2 text-xs text-left">
                <AlertCircle className="w-4 h-4 text-[#92400e] shrink-0" />
                <span>{voiceError}</span>
              </div>
            )}

            {/* Text Input area */}
            <div className="space-y-2">
              <textarea
                value={interimText ? `${description ? `${description} ` : ""}${interimText}` : description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setInterimText("");
                }}
                rows={3}
                placeholder="Say or type your observations (e.g. I see green trees, a person walking with a friendly dog...)"
                className="w-full p-3 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl text-xs sm:text-sm outline-none focus:border-[#5c52e8] text-[#111827] shadow-xs resize-none"
              />

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleVoiceToggle}
                  className={`px-3.5 py-2 rounded-xl font-bold text-xs text-white transition shadow-xs flex items-center gap-1.5 active:scale-95 ${
                    voiceState === "listening"
                      ? "bg-[#cb4a33] animate-pulse"
                      : "bg-[#5c52e8] hover:bg-[#483fd4]"
                  }`}
                >
                  {voiceState === "listening" ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>{voiceState === "listening" ? "Stop Listening" : "Speak Description"}</span>
                </button>

                <span className="text-xs text-[#666778] font-semibold">
                  {words.length} words · {matchedConcepts.length} concepts
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void finishLevel()}
              className="w-full py-3 rounded-2xl bg-[#111827] hover:bg-[#24233a] text-white font-bold text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2 active:scale-98"
            >
              <Send className="w-4 h-4" /> Complete Observation
            </button>
          </div>
        ) : (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={calculatedScore}
            accuracy={calculatedScore}
            performanceText="Scene observation complete! Verbal richness and expressive detail recorded."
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
