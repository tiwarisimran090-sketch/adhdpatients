"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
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

type EmotionItem = {
  face: string;
  scenario: string;
  correctEmotion: string;
  options: string[];
};

const EMOTIONS_BY_LEVEL: Record<number, EmotionItem[]> = {
  1: [
    {
      face: "😊",
      scenario: "Receiving a warm hug and fresh homemade sweets from family",
      correctEmotion: "Delighted & Happy",
      options: ["Delighted & Happy", "Angry", "Fearful", "Confused"],
    },
    {
      face: "😢",
      scenario: "Saying goodbye to a dear lifelong friend moving far away",
      correctEmotion: "Sad & Tearful",
      options: ["Sad & Tearful", "Excited", "Sleepy", "Jealous"],
    },
    {
      face: "😠",
      scenario: "Someone cutting aggressively in line with no apology",
      correctEmotion: "Annoyed & Frustrated",
      options: ["Annoyed & Frustrated", "Grateful", "Relaxed", "Bored"],
    },
    {
      face: "😮",
      scenario: "Walking into a surprise birthday celebration with all friends gathered",
      correctEmotion: "Surprised & Astonished",
      options: ["Surprised & Astonished", "Upset", "Tired", "Proud"],
    },
    {
      face: "🥰",
      scenario: "Looking through cherished wedding and milestone photo albums",
      correctEmotion: "Loved & Nostalgic",
      options: ["Loved & Nostalgic", "Anxious", "Impatient", "Frightened"],
    },
  ],
  2: [
    {
      face: "😌",
      scenario: "Sitting on the quiet balcony drinking hot tea after a peaceful walk",
      correctEmotion: "Calm & Content",
      options: ["Calm & Content", "Restless", "Disgusted", "Panicked"],
    },
    {
      face: "😟",
      scenario: "Hearing a loud thunderclap while waiting for a loved one to return",
      correctEmotion: "Worried & Concerned",
      options: ["Worried & Concerned", "Joyful", "Amused", "Energetic"],
    },
    {
      face: "😃",
      scenario: "Receiving an unexpected visit from your favorite grandson",
      correctEmotion: "Overjoyed & Thrilled",
      options: ["Overjoyed & Thrilled", "Gloomy", "Bored", "Suspicious"],
    },
    {
      face: "🥱",
      scenario: "After a long afternoon listening to soothing classical music",
      correctEmotion: "Drowsy & Relaxed",
      options: ["Drowsy & Relaxed", "Furious", "Alert", "Curious"],
    },
    {
      face: "🤔",
      scenario: "Trying to solve a pleasant Sunday crossword puzzle clue",
      correctEmotion: "Thoughtful & Pensive",
      options: ["Thoughtful & Pensive", "Angry", "Heartbroken", "Shy"],
    },
  ],
  3: [
    {
      face: "🥺",
      scenario: "A gentle stray puppy shivering by the garden gate wanting a biscuit",
      correctEmotion: "Compassionate & Moved",
      options: ["Compassionate & Moved", "Proud", "Resentful", "Indifferent"],
    },
    {
      face: "🥳",
      scenario: "Celebrating fifty years of marriage with songs, sweets, and applause",
      correctEmotion: "Celebratory & Jubilant",
      options: ["Celebratory & Jubilant", "Exhausted", "Nervous", "Skeptical"],
    },
    {
      face: "😨",
      scenario: "Misplacing your house keys right before locking the front door",
      correctEmotion: "Anxious & Startled",
      options: ["Anxious & Startled", "Tranquil", "Affectionate", "Playful"],
    },
    {
      face: "🤗",
      scenario: "Welcoming old neighbors who brought fresh mangoes from their grove",
      correctEmotion: "Warm & Welcoming",
      options: ["Warm & Welcoming", "Disheartened", "Stern", "Envious"],
    },
    {
      face: "😇",
      scenario: "Helping water the jasmine plants and making someone's day easier",
      correctEmotion: "Peaceful & Grateful",
      options: ["Peaceful & Grateful", "Frustrated", "Tense", "Defensive"],
    },
  ],
  4: [
    {
      face: "😔",
      scenario: "Remembering a family elder who passed away many years ago",
      correctEmotion: "Melancholic Remembrance",
      options: ["Melancholic Remembrance", "Amused", "Ecstatic", "Hostile"],
    },
    {
      face: "🤩",
      scenario: "Seeing the sparkling lights of the annual festival across the courtyard",
      correctEmotion: "Enchanted & Awestruck",
      options: ["Enchanted & Awestruck", "Bored", "Bitter", "Sulky"],
    },
    {
      face: "🤝",
      scenario: "Reconciling after a minor misunderstanding with your sister",
      correctEmotion: "Relieved & Reassured",
      options: ["Relieved & Reassured", "Furious", "Spiteful", "Terrified"],
    },
    {
      face: "🧐",
      scenario: "Carefully inspecting an antique silver coin found in an old drawer",
      correctEmotion: "Intrigued & Inquisitive",
      options: ["Intrigued & Inquisitive", "Afraid", "Dejected", "Hasty"],
    },
    {
      face: "👏",
      scenario: "Watching your granddaughter receive her school graduation medal",
      correctEmotion: "Proud & Deeply Moved",
      options: ["Proud & Deeply Moved", "Jealous", "Confused", "Impatient"],
    },
  ],
  5: [
    {
      face: "🕊️",
      scenario: "Early morning meditation listening to temple bells in the distance",
      correctEmotion: "Serene & Transcendent",
      options: ["Serene & Transcendent", "Distressed", "Agitated", "Fretful"],
    },
    {
      face: "💔",
      scenario: "Hearing about a hardship faced by a dear childhood companion",
      correctEmotion: "Deeply Empathetic Sorrow",
      options: ["Deeply Empathetic Sorrow", "Content", "Indifferent", "Jubilant"],
    },
    {
      face: "✨",
      scenario: "Witnessing sunset over the mountain horizon with your family",
      correctEmotion: "Reverent & Wonder",
      options: ["Reverent & Wonder", "Cynical", "Hostile", "Restless"],
    },
    {
      face: "🌻",
      scenario: "Giving the first bloom of sweet jasmine to your caregiver",
      correctEmotion: "Affectionate Gratitude",
      options: ["Affectionate Gratitude", "Sulking", "Suspicious", "Tired"],
    },
    {
      face: "🏡",
      scenario: "Returning to your safe home and resting in your favorite armchair",
      correctEmotion: "Deep Comfort & Safety",
      options: ["Deep Comfort & Safety", "Uneasy", "Angry", "Bewildered"],
    },
  ],
};

function shuffleOptions(opts: string[]): string[] {
  return [...opts].sort(() => Math.random() - 0.5);
}

export function EmotionRecognitionGame({ level: initialLevel, close, save, language, t }: Props) {
  const [currentLevel, setCurrentLevel] = useState(initialLevel || 1);
  const TOTAL_QUESTIONS = 5;

  const currentQuestions = EMOTIONS_BY_LEVEL[currentLevel] || EMOTIONS_BY_LEVEL[1];
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [phase, setPhase] = useState<"question" | "levelComplete" | "gameComplete">("question");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastScore, setLastScore] = useState(0);
  const [startedAt, setStartedAt] = useState(Date.now());

  const currentItem = currentQuestions[currentIndex % currentQuestions.length];

  const shuffledOptions = useMemo(() => {
    return currentItem ? shuffleOptions(currentItem.options) : [];
  }, [currentItem]);

  const initGame = (lvl: number) => {
    const clamped = Math.max(1, Math.min(5, lvl));
    setCurrentLevel(clamped);
    setCurrentIndex(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setSaveStatus("idle");
    setStartedAt(Date.now());
    setPhase("question");
  };

  useEffect(() => {
    initGame(currentLevel);
  }, []);

  const finishLevel = useCallback(
    async (finalCorrect: number) => {
      const score = Math.round((finalCorrect / TOTAL_QUESTIONS) * 100);
      const duration = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      setLastScore(score);
      setSaveStatus("saving");

      try {
        await save(
          score,
          duration,
          {
            level: currentLevel,
            correctCount: finalCorrect,
            totalQuestions: TOTAL_QUESTIONS,
          },
          false // Keep modal open!
        );
        setSaveStatus("saved");
      } catch (err) {
        console.error("Failed to save Emotion Recognition:", err);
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

  const handleSelect = (option: string) => {
    if (selectedOption !== null || phase !== "question") return;
    setSelectedOption(option);

    const isCorrect = option === currentItem.correctEmotion;
    const nextCorrect = correctCount + (isCorrect ? 1 : 0);
    if (isCorrect) setCorrectCount(nextCorrect);

    setTimeout(() => {
      setSelectedOption(null);
      if (currentIndex >= TOTAL_QUESTIONS - 1) {
        void finishLevel(nextCorrect);
      } else {
        setCurrentIndex((i) => i + 1);
      }
    }, 550);
  };

  const handleSkipQuestion = () => {
    if (selectedOption !== null) return;
    if (currentIndex >= TOTAL_QUESTIONS - 1) {
      void finishLevel(correctCount);
    } else {
      setCurrentIndex((i) => i + 1);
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
    { label: "Expressions Identified", value: `${correctCount}/${TOTAL_QUESTIONS}`, color: "success" },
    { label: "Social Empathy Score", value: `${lastScore}%`, color: "accent" },
    { label: "Facial Decoding", value: lastScore >= 70 ? "Accurate" : "Engaged", color: "default" },
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title="Emotion Reading"
          icon="💖"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={currentIndex}
          totalQuestions={TOTAL_QUESTIONS}
          phase={phase}
          onSelectLevel={initGame}
          onExit={close}
          customSubtitle={`Social Cognition & Emotion Recognition · Level ${currentLevel}`}
        />

        {phase === "question" ? (
          <div className="space-y-4 py-2 text-center animate-in fade-in duration-200">
            {/* Emotion Face Stimulus */}
            <div className="w-28 h-28 mx-auto rounded-3xl bg-[#f8f6f0] border-2 border-[#ded9d0] flex items-center justify-center text-6xl shadow-xs select-none">
              {currentItem.face}
            </div>

            {/* Scenario Card */}
            <div className="p-3.5 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl max-w-sm mx-auto">
              <span className="text-[11px] font-bold text-[#5c52e8] uppercase block mb-1">
                Social Context
              </span>
              <p className="text-xs sm:text-sm font-semibold text-[#111827] leading-relaxed">
                "{currentItem.scenario}"
              </p>
            </div>

            {/* Options */}
            <div className="grid grid-cols-2 gap-2.5 max-w-sm mx-auto">
              {shuffledOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleSelect(opt)}
                  className={`p-3.5 rounded-2xl border-2 font-bold text-xs sm:text-sm transition shadow-xs text-center active:scale-95 ${
                    selectedOption === opt
                      ? opt === currentItem.correctEmotion
                        ? "bg-[#eff8f4] border-[#0d6f65] text-[#0d6f65]"
                        : "bg-[#fff1f2] border-[#cb4a33] text-[#cb4a33]"
                      : "bg-white border-[#ded9d0] hover:border-[#5c52e8] hover:bg-[#ebe9ff] text-[#111827]"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={handleSkipQuestion}
                className="text-xs text-[#666778] hover:text-[#111827] underline transition"
              >
                Can't tell? Skip question &rarr;
              </button>
            </div>
          </div>
        ) : (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={lastScore}
            accuracy={lastScore}
            performanceText="Social cues decoded! Emotional recognition and empathy active."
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
