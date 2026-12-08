"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Dialog, DialogContent } from "../ui/dialog";
import { Volume2, RotateCcw } from "lucide-react";
import { triggerHaptic } from "@/lib/mobile/nativeBridge";
import { GameHeader } from "./common/GameHeader";
import { GameCompletionModal, MetricItem } from "./common/GameCompletionModal";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>, shouldClose?: boolean) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

// Pentatonic Chimes: C4, D4, E4, G4, A4
const CHIMES = [
  { id: 0, note: "C4", freq: 261.63, label: "Ruby", color: "bg-rose-500 hover:bg-rose-600", activeBg: "bg-rose-400 ring-4 ring-rose-300 scale-105" },
  { id: 1, note: "D4", freq: 293.66, label: "Amber", color: "bg-amber-500 hover:bg-amber-600", activeBg: "bg-amber-400 ring-4 ring-amber-300 scale-105" },
  { id: 2, note: "E4", freq: 329.63, label: "Jade", color: "bg-emerald-500 hover:bg-emerald-600", activeBg: "bg-emerald-400 ring-4 ring-emerald-300 scale-105" },
  { id: 3, note: "G4", freq: 392.00, label: "Teal", color: "bg-teal-500 hover:bg-teal-600", activeBg: "bg-teal-400 ring-4 ring-teal-300 scale-105" },
  { id: 4, note: "A4", freq: 440.00, label: "Cobalt", color: "bg-blue-500 hover:bg-blue-600", activeBg: "bg-blue-400 ring-4 ring-blue-300 scale-105" },
];

export function MusicMemoryGame({ level: initialLevel, close, save, language, t }: Props) {
  const [currentLevel, setCurrentLevel] = useState(initialLevel || 1);
  const TOTAL_ROUNDS = 5; // Exactly 5 rounds per level
  const baseLength = Math.min(5, 2 + Math.floor(currentLevel / 2));

  const [phase, setPhase] = useState<"ready" | "playing_sequence" | "player_turn" | "feedback" | "levelComplete" | "gameComplete">("ready");
  const [round, setRound] = useState(1);
  const [sequence, setSequence] = useState<number[]>([]);
  const [playerSequence, setPlayerSequence] = useState<number[]>([]);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [errors, setErrors] = useState(0);
  const [correctRounds, setCorrectRounds] = useState(0);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastScore, setLastScore] = useState(0);
  const [startedAt, setStartedAt] = useState(Date.now());

  const audioCtxRef = useRef<AudioContext | null>(null);

  const playTone = useCallback((freq: number, durationMs = 380) => {
    try {
      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume();
      }
      if (!audioCtxRef.current) return;

      const osc = audioCtxRef.current.createOscillator();
      const gain = audioCtxRef.current.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, audioCtxRef.current.currentTime);

      gain.gain.setValueAtTime(0, audioCtxRef.current.currentTime);
      gain.gain.linearRampToValueAtTime(0.3, audioCtxRef.current.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtxRef.current.currentTime + durationMs / 1000);

      osc.connect(gain);
      gain.connect(audioCtxRef.current.destination);

      osc.start();
      osc.stop(audioCtxRef.current.currentTime + durationMs / 1000);
    } catch {
      // Audio context restricted
    }
  }, []);

  const triggerPad = useCallback(
    (padId: number, durationMs = 380) => {
      setActivePad(padId);
      playTone(CHIMES[padId].freq, durationMs);
      setTimeout(() => {
        setActivePad((curr) => (curr === padId ? null : curr));
      }, durationMs - 40);
    },
    [playTone]
  );

  const playSequenceNotes = useCallback(
    (seq: number[]) => {
      setPhase("playing_sequence");
      seq.forEach((noteIdx, i) => {
        setTimeout(() => {
          triggerPad(noteIdx, 420);
          if (i === seq.length - 1) {
            setTimeout(() => {
              setPhase("player_turn");
            }, 550);
          }
        }, 650 * (i + 1));
      });
    },
    [triggerPad]
  );

  const startRound = useCallback(
    (roundNum: number) => {
      const len = baseLength + Math.floor((roundNum - 1) / 2);
      const newSeq: number[] = [];
      for (let i = 0; i < len; i++) {
        newSeq.push(Math.floor(Math.random() * CHIMES.length));
      }
      setSequence(newSeq);
      setPlayerSequence([]);
      playSequenceNotes(newSeq);
    },
    [baseLength, playSequenceNotes]
  );

  const finishLevel = useCallback(
    async (roundsWon: number, totalErrors: number) => {
      const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const accuracy = roundsWon / TOTAL_ROUNDS;
      const baseScore = Math.round(accuracy * 80 + Math.max(0, 20 - totalErrors * 5));
      const finalScore = Math.max(30, Math.min(100, baseScore));
      setLastScore(finalScore);
      setSaveStatus("saving");

      try {
        await save(
          finalScore,
          duration,
          {
            level: currentLevel,
            roundsWon,
            totalRounds: TOTAL_ROUNDS,
            errors: totalErrors,
          },
          false // Keep modal open!
        );
        setSaveStatus("saved");
      } catch (err) {
        console.error("Failed to save Music Memory:", err);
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

  const initGame = (lvl: number) => {
    const clamped = Math.max(1, Math.min(5, lvl));
    setCurrentLevel(clamped);
    setRound(1);
    setErrors(0);
    setCorrectRounds(0);
    setSaveStatus("idle");
    setStartedAt(Date.now());
    startRound(1);
  };

  useEffect(() => {
    initGame(currentLevel);
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const handlePadTap = (padId: number) => {
    if (phase !== "player_turn") return;

    triggerPad(padId, 320);
    triggerHaptic("light");
    const nextPlayerSeq = [...playerSequence, padId];
    setPlayerSequence(nextPlayerSeq);

    const stepIndex = nextPlayerSeq.length - 1;

    if (nextPlayerSeq[stepIndex] !== sequence[stepIndex]) {
      triggerHaptic("warning");
      const nextErrors = errors + 1;
      setErrors(nextErrors);
      setPhase("feedback");
      setTimeout(() => {
        if (round < TOTAL_ROUNDS) {
          setRound((r) => r + 1);
          startRound(round + 1);
        } else {
          void finishLevel(correctRounds, nextErrors);
        }
      }, 800);
      return;
    }

    if (nextPlayerSeq.length === sequence.length) {
      triggerHaptic("success");
      const nextCorrect = correctRounds + 1;
      setCorrectRounds(nextCorrect);
      setPhase("feedback");
      setTimeout(() => {
        if (round < TOTAL_ROUNDS) {
          setRound((r) => r + 1);
          startRound(round + 1);
        } else {
          void finishLevel(nextCorrect, errors);
        }
      }, 800);
    }
  };

  const handleSkipRound = () => {
    if (round < TOTAL_ROUNDS) {
      setRound((r) => r + 1);
      startRound(round + 1);
    } else {
      void finishLevel(correctRounds, errors + 1);
    }
  };

  const handleReplayMelody = () => {
    if (phase === "player_turn") {
      setPlayerSequence([]);
      playSequenceNotes(sequence);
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
    { label: "Melodies Matched", value: `${correctRounds}/${TOTAL_ROUNDS}`, color: "success" },
    { label: "Auditory Recall", value: `${lastScore}%`, color: "accent" },
    { label: "Pitch Sequence", value: lastScore >= 70 ? "Accurate" : "Engaged", color: "default" },
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title="Music Memory"
          icon="🎵"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={round - 1}
          totalQuestions={TOTAL_ROUNDS}
          phase={phase}
          onSelectLevel={initGame}
          onExit={close}
          customSubtitle={`Auditory Working Memory & Tone Sequences · Level ${currentLevel}`}
        />

        {phase !== "levelComplete" && phase !== "gameComplete" ? (
          <div className="space-y-4 py-2 text-center animate-in fade-in duration-150">
            {/* Phase Prompt */}
            <div className="text-xs font-semibold">
              {phase === "playing_sequence" && (
                <span className="text-[#5c52e8] flex items-center justify-center gap-1.5 animate-pulse">
                  <Volume2 className="w-4 h-4" /> Listen to the chime melody...
                </span>
              )}
              {phase === "player_turn" && (
                <span className="text-[#0d6f65] flex items-center justify-center gap-1.5">
                  Your turn: Tap the chimes in the same order ({playerSequence.length}/{sequence.length})
                </span>
              )}
              {phase === "feedback" && (
                <span className="text-[#111827]">Evaluating melody...</span>
              )}
            </div>

            {/* Chime Pads */}
            <div className="flex gap-2 sm:gap-3 justify-center py-4">
              {CHIMES.map((chime) => {
                const isActive = activePad === chime.id;
                return (
                  <button
                    key={chime.id}
                    type="button"
                    onClick={() => handlePadTap(chime.id)}
                    disabled={phase !== "player_turn"}
                    className={`w-14 h-32 sm:w-16 sm:h-36 rounded-2xl flex flex-col justify-end p-2 text-white font-bold text-xs transition-all shadow-md active:scale-95 cursor-pointer disabled:cursor-default ${
                      isActive ? chime.activeBg : chime.color
                    }`}
                  >
                    <span className="text-[10px] opacity-90">{chime.note}</span>
                    <span className="text-[10px] truncate">{chime.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-4 text-xs pt-1">
              <button
                type="button"
                onClick={handleReplayMelody}
                disabled={phase !== "player_turn"}
                className="text-[#5c52e8] hover:underline font-bold disabled:opacity-40 flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Replay melody
              </button>

              <button
                type="button"
                onClick={handleSkipRound}
                className="text-[#666778] hover:text-[#111827] underline transition"
              >
                Skip round &rarr;
              </button>
            </div>
          </div>
        ) : (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={lastScore}
            accuracy={lastScore}
            performanceText="Musical chime melodies completed! Auditory sequence recall active."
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
