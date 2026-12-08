"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { Dialog, DialogContent } from "../ui/dialog";
import { Mic, MicOff, Send, HelpCircle, ArrowRight, AlertCircle, Loader2 } from "lucide-react";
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

const PICTURES_BY_LEVEL: Record<number, Array<{ icon: string; name: string; synonyms: string[]; hint: string }>> = {
  1: [
    { icon: "🍎", name: "Apple", synonyms: ["apple", "seb", "xeb", "aple", "red apple", "fruit"], hint: "A sweet red fruit you can eat" },
    { icon: "⏰", name: "Clock", synonyms: ["clock", "alarm", "watch", "ghadi", "ghari", "timepiece"], hint: "Tells you what time of day it is" },
    { icon: "🪑", name: "Chair", synonyms: ["chair", "kursi", "seat", "stool", "armchair"], hint: "Something you sit on in a room" },
    { icon: "☕", name: "Cup", synonyms: ["cup", "mug", "tea cup", "chai", "coffee cup"], hint: "Used for drinking hot tea or coffee" },
    { icon: "📖", name: "Book", synonyms: ["book", "kitab", "novel", "reader"], hint: "Full of pages you read" },
  ],
  2: [
    { icon: "🚲", name: "Bicycle", synonyms: ["bicycle", "cycle", "bike"], hint: "Has two wheels and pedals to ride" },
    { icon: "☂️", name: "Umbrella", synonyms: ["umbrella", "chhatri", "parasol", "rain umbrella"], hint: "Protects you from rain and sun" },
    { icon: "👓", name: "Glasses", synonyms: ["glasses", "spectacles", "chashma", "specs"], hint: "Worn over eyes to help see clearly" },
    { icon: "🗝️", name: "Key", synonyms: ["key", "chabi", "latchkey", "lock key"], hint: "Unlocks doors, locks, or chests" },
    { icon: "✂️", name: "Scissors", synonyms: ["scissors", "shears", "kainchi", "cutter"], hint: "Tool used to cut paper or cloth" },
  ],
  3: [
    { icon: "☎️", name: "Telephone", synonyms: ["telephone", "phone", "landline", "durwash"], hint: "Used to call and speak with friends" },
    { icon: "🎸", name: "Guitar", synonyms: ["guitar", "tanpura", "sitar", "instrument"], hint: "A stringed instrument you strum" },
    { icon: "🔨", name: "Hammer", synonyms: ["hammer", "hathoda", "mallet"], hint: "A handheld tool for driving nails" },
    { icon: "📷", name: "Camera", synonyms: ["camera", "cam", "photo camera"], hint: "Captures photographs and memories" },
    { icon: "🏮", name: "Lantern", synonyms: ["lantern", "lamp", "diya", "kandil"], hint: "Portable light with a handle" },
  ],
  4: [
    { icon: "🧭", name: "Compass", synonyms: ["compass", "direction compass", "mariner compass"], hint: "Finds North and guides navigation" },
    { icon: "🔭", name: "Telescope", synonyms: ["telescope", "durbeen", "stargazer"], hint: "Used to observe stars in the night sky" },
    { icon: "📻", name: "Radio", synonyms: ["radio", "transistor", "wireless"], hint: "Broadcasts news and music across airwaves" },
    { icon: "🧲", name: "Magnet", synonyms: ["magnet", "chumbak", "magnetic bar"], hint: "Attracts iron and metal pins" },
    { icon: "⏳", name: "Hourglass", synonyms: ["hourglass", "sand timer", "sand glass"], hint: "Measures minutes with trickling sand" },
  ],
  5: [
    { icon: "🩺", name: "Stethoscope", synonyms: ["stethoscope", "doctor scope", "heart listener"], hint: "Used by doctors to listen to heartbeats" },
    { icon: "🎨", name: "Paint Palette", synonyms: ["palette", "paint palette", "color board"], hint: "Wood board artists hold to mix colors" },
    { icon: "✒️", name: "Quill Pen", synonyms: ["quill", "quill pen", "feather pen", "fountain pen"], hint: "Writing instrument dipped in black ink" },
    { icon: "🌡️", name: "Thermometer", synonyms: ["thermometer", "temperature meter"], hint: "Checks body fever and room heat" },
    { icon: "⚖️", name: "Balance Scale", synonyms: ["scale", "balance", "weighing scale", "taraju"], hint: "Weighs items with two balanced pans" },
  ],
};

type VoiceState = "idle" | "listening" | "processing" | "error";

export function NameThePictureGame({ level: initialLevel, close, save, language, t }: Props) {
  const [currentLevel, setCurrentLevel] = useState(initialLevel || 1);
  const TOTAL_QUESTIONS = 5;

  const sessionPictures = PICTURES_BY_LEVEL[currentLevel] || PICTURES_BY_LEVEL[1];
  const [round, setRound] = useState(0);
  const [inputVal, setInputVal] = useState("");
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [voiceErrorMessage, setVoiceErrorMessage] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [phase, setPhase] = useState<"guessing" | "levelComplete" | "gameComplete">("guessing");
  const [startedAt, setStartedAt] = useState(Date.now());
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [calculatedScore, setCalculatedScore] = useState(0);

  const recognizerRef = useRef<any>(null);
  const autoSubmitTimer = useRef<NodeJS.Timeout | null>(null);
  const target = sessionPictures[round] || sessionPictures[0];

  const stopRecognizer = async () => {
    if (autoSubmitTimer.current) {
      clearTimeout(autoSubmitTimer.current);
      autoSubmitTimer.current = null;
    }
    if (recognizerRef.current) {
      try {
        await recognizerRef.current.stop();
      } catch {
        // ignore
      }
      try {
        if (typeof recognizerRef.current.destroy === "function") {
          await recognizerRef.current.destroy();
        }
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

  const finishLevel = useCallback(
    async (finalCorrect: number, finalHints: number) => {
      const accuracy = finalCorrect / TOTAL_QUESTIONS;
      const hintPenalty = finalHints * 5;
      const score = Math.max(30, Math.min(100, Math.round(accuracy * 100 - hintPenalty)));
      const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));

      setCalculatedScore(score);
      setSaveStatus("saving");

      try {
        await save(
          score,
          durationSeconds,
          {
            level: currentLevel,
            correctCount: finalCorrect,
            hintsUsed: finalHints,
            accuracy,
          },
          false // Keep modal open!
        );
        setSaveStatus("saved");
      } catch (err) {
        console.error("Failed to save Name The Picture level:", err);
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

  const checkAnswer = (text: string) => {
    stopRecognizer();
    setVoiceState("idle");

    const clean = text.trim().toLowerCase();
    const matched = target.synonyms.some((s) => clean.includes(s) || s.includes(clean));
    const nextCorrect = correctCount + (matched ? 1 : 0);

    if (matched) {
      setCorrectCount(nextCorrect);
      setFeedback("Correct! Well remembered. ✓");
    } else {
      setFeedback(`That is a ${target.name}.`);
    }

    setTimeout(() => {
      setFeedback(null);
      setInputVal("");
      setShowHint(false);
      setVoiceErrorMessage(null);

      if (round >= TOTAL_QUESTIONS - 1) {
        void finishLevel(nextCorrect, hintsUsed);
      } else {
        setRound((r) => r + 1);
      }
    }, 1200);
  };

  const handleVoiceToggle = async () => {
    if (voiceState === "listening" || voiceState === "processing") {
      await stopRecognizer();
      setVoiceState("idle");
      return;
    }

    setVoiceErrorMessage(null);
    try {
      const locale = language === "hi" ? "hi-IN" : "en-IN";
      const recognizer = await createSpeechRecognizer("browser", locale);

      recognizer.onTranscript((result: { text: string; final?: boolean }) => {
        if (!result.text) return;
        setInputVal(result.text);

        if (result.final) {
          setVoiceState("processing");
          if (autoSubmitTimer.current) clearTimeout(autoSubmitTimer.current);
          autoSubmitTimer.current = setTimeout(() => {
            checkAnswer(result.text);
          }, 600);
        }
      });

      recognizer.onError((err: { message?: string }) => {
        setVoiceState("error");
        setVoiceErrorMessage(
          err?.message || "Microphone access unavailable. You can type your answer in the box below."
        );
      });

      recognizerRef.current = recognizer;
      await recognizer.start();
      setVoiceState("listening");
    } catch {
      setVoiceState("error");
      setVoiceErrorMessage("Microphone is not supported in this browser. Please type your answer.");
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim() || feedback) return;
    checkAnswer(inputVal);
  };

  const resetToLevel = (lvl: number) => {
    const clamped = Math.max(1, Math.min(5, lvl));
    setCurrentLevel(clamped);
    setRound(0);
    setCorrectCount(0);
    setHintsUsed(0);
    setInputVal("");
    setFeedback(null);
    setShowHint(false);
    setStartedAt(Date.now());
    setSaveStatus("idle");
    setPhase("guessing");
  };

  const handleNextLevel = () => {
    if (currentLevel < 5) {
      resetToLevel(currentLevel + 1);
    }
  };

  const handlePlayAgain = () => {
    resetToLevel(currentLevel);
  };

  const resultMetrics: MetricItem[] = [
    { label: "Named Correctly", value: `${correctCount}/${TOTAL_QUESTIONS}`, color: "success" },
    { label: "Word Retrieval", value: `${calculatedScore}%`, color: "accent" },
    { label: "Hints Used", value: hintsUsed, color: hintsUsed > 1 ? "warning" : "default" },
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title="Name The Picture"
          icon="📸"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={round}
          totalQuestions={TOTAL_QUESTIONS}
          phase={phase}
          onSelectLevel={resetToLevel}
          onExit={close}
          customSubtitle={`Language Naming & Word Retrieval · Level ${currentLevel}`}
        />

        {phase === "guessing" ? (
          <div className="space-y-4 py-2 text-center animate-in fade-in duration-200">
            {/* Picture Card */}
            <div className="w-36 h-36 mx-auto rounded-3xl bg-[#f8f6f0] border-2 border-[#ded9d0] flex items-center justify-center text-7xl shadow-xs select-none">
              {target.icon}
            </div>

            {/* Voice Status Alert */}
            {voiceState === "listening" && (
              <div className="p-3 bg-[#eff8f4] border border-[#cbded8] text-[#0d6f65] rounded-2xl flex items-center justify-center gap-2 text-xs font-bold animate-pulse">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0d6f65] animate-ping" />
                Listening... Speak your answer now
              </div>
            )}

            {voiceState === "processing" && (
              <div className="p-3 bg-[#ebe9ff] border border-[#ded9d0] text-[#5c52e8] rounded-2xl flex items-center justify-center gap-2 text-xs font-bold">
                <Loader2 className="w-4 h-4 animate-spin text-[#5c52e8]" />
                Checking spoken answer...
              </div>
            )}

            {voiceErrorMessage && (
              <div className="p-3 bg-[#fffbeb] border border-[#fde68a] text-[#92400e] rounded-2xl flex items-center gap-2 text-xs text-left">
                <AlertCircle className="w-4 h-4 text-[#92400e] shrink-0" />
                <span>{voiceErrorMessage}</span>
              </div>
            )}

            {feedback && (
              <div className="p-3 bg-[#eff8f4] text-[#0d6f65] font-bold rounded-2xl text-xs border border-[#cbded8] animate-in fade-in">
                {feedback}
              </div>
            )}

            {showHint && (
              <div className="p-3 bg-[#f8f6f0] text-[#111827] text-xs font-medium rounded-2xl border border-[#ded9d0]">
                💡 <b>Hint:</b> {target.hint}
              </div>
            )}

            {/* Input Controls */}
            <form onSubmit={handleTextSubmit} className="space-y-2.5">
              <div className="flex gap-2 items-center">
                <input
                  type="text"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder="Type name or tap microphone..."
                  className="flex-1 px-4 py-3 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl text-sm outline-none focus:border-[#5c52e8] text-[#111827] shadow-xs"
                  disabled={Boolean(feedback)}
                  autoComplete="off"
                />

                <button
                  type="button"
                  onClick={handleVoiceToggle}
                  disabled={Boolean(feedback)}
                  className={`px-3.5 py-3 rounded-2xl flex items-center gap-1.5 text-white text-xs font-bold transition shadow-xs shrink-0 ${
                    voiceState === "listening"
                      ? "bg-[#cb4a33] animate-pulse"
                      : "bg-[#5c52e8] hover:bg-[#483fd4] active:scale-95"
                  }`}
                  aria-label={voiceState === "listening" ? "Stop listening" : "Tap to Speak"}
                >
                  {voiceState === "listening" ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>{voiceState === "listening" ? "Stop" : "Speak"}</span>
                </button>

                <button
                  type="submit"
                  disabled={!inputVal.trim() || Boolean(feedback)}
                  className="w-11 h-11 rounded-2xl bg-[#111827] hover:bg-[#24233a] text-white flex items-center justify-center disabled:opacity-40 transition shadow-xs shrink-0 active:scale-95"
                  aria-label="Submit answer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between text-xs text-[#666778] px-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowHint(true);
                    setHintsUsed((h) => h + 1);
                  }}
                  className="text-[#5c52e8] hover:underline font-bold flex items-center gap-1"
                >
                  <HelpCircle className="w-3.5 h-3.5" /> Gentle Hint
                </button>

                <button
                  type="button"
                  onClick={() => checkAnswer("")}
                  className="hover:text-[#111827] underline transition flex items-center gap-1"
                >
                  Skip &rarr;
                </button>
              </div>
            </form>
          </div>
        ) : (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={calculatedScore}
            accuracy={Math.round((correctCount / TOTAL_QUESTIONS) * 100)}
            performanceText="Confrontation naming complete! Verbal fluency active."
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
