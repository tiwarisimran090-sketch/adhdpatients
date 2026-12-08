"use client";

import React, { useState, useMemo, useCallback } from "react";
import { Dialog, DialogContent } from "../ui/dialog";
import { Volume2, ArrowRight } from "lucide-react";
import { getSpeechSynthesizer } from "../../voice";
import { GameHeader } from "./common/GameHeader";
import { GameCompletionModal, MetricItem } from "./common/GameCompletionModal";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>, shouldClose?: boolean) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

const STORIES_BY_LEVEL = [
  // Level 1: Simple everyday narrative
  {
    title: "A Tuesday Trip",
    text: "Ravi went to the bustling market on Tuesday morning. He wore his favorite green scarf. He bought fresh red apples and a glass bottle of milk. After shopping, he happily returned home by the number 7 bus.",
    questions: [
      { q: "Where did Ravi go on Tuesday?", options: ["To the bustling market", "To the library", "To the clinic", "To the train station"], correct: "To the bustling market" },
      { q: "On which day of the week did Ravi go?", options: ["Tuesday", "Sunday", "Friday", "Monday"], correct: "Tuesday" },
      { q: "What color scarf was Ravi wearing?", options: ["Green", "Blue", "Red", "Yellow"], correct: "Green" },
      { q: "What fresh fruit did Ravi purchase?", options: ["Red apples", "Ripe bananas", "Sweet mangoes", "Green grapes"], correct: "Red apples" },
      { q: "How did Ravi return home?", options: ["By the number 7 bus", "On a bicycle", "On foot", "By taxi"], correct: "By the number 7 bus" },
    ],
  },
  // Level 2: Afternoon tea
  {
    title: "Maya's Afternoon Tea",
    text: "Maya sat on her sunny second-floor balcony at four in the afternoon. Her sister Sunita brought her hot ginger tea and four warm almond biscuits. Together they watched three colorful parrots in the tall neem tree.",
    questions: [
      { q: "Where did Maya sit in the afternoon?", options: ["On the sunny balcony", "In the kitchen", "In the living room", "Under the tree"], correct: "On the sunny balcony" },
      { q: "What time was Maya's afternoon tea?", options: ["Four in the afternoon", "Two in the afternoon", "Six in the evening", "Noon"], correct: "Four in the afternoon" },
      { q: "Who brought Maya her tea?", options: ["Her sister Sunita", "Her neighbor", "Her daughter", "Her doctor"], correct: "Her sister Sunita" },
      { q: "What kind of tea was served?", options: ["Hot ginger tea", "Green tea", "Lemon iced tea", "Black coffee"], correct: "Hot ginger tea" },
      { q: "What birds were seen in the neem tree?", options: ["Three colorful parrots", "Two pigeons", "A flock of sparrows", "Four crows"], correct: "Three colorful parrots" },
    ],
  },
  // Level 3: The Garden Harvest
  {
    title: "Grandfather's Garden",
    text: "Old Mr. Sharma woke up at sunrise to inspect his garden. He carried a wooden watering can to water the flowering white jasmine. He picked six ripe red tomatoes for his grandson Kabir. A yellow butterfly landed right on his straw hat before flying away.",
    questions: [
      { q: "What time did Mr. Sharma wake up?", options: ["At sunrise", "At noon", "At dusk", "Late morning"], correct: "At sunrise" },
      { q: "What did he use to water the jasmine?", options: ["A wooden watering can", "A garden hose", "A copper bucket", "A clay pitcher"], correct: "A wooden watering can" },
      { q: "How many ripe tomatoes did he pick?", options: ["Six", "Three", "Ten", "Four"], correct: "Six" },
      { q: "Who were the tomatoes picked for?", options: ["Grandson Kabir", "Daughter Sunita", "Neighbor Deepak", "His teacher"], correct: "Grandson Kabir" },
      { q: "Where did the yellow butterfly land?", options: ["On his straw hat", "On a jasmine flower", "On the fence", "On his wrist"], correct: "On his straw hat" },
    ],
  },
  // Level 4: Railway Journey
  {
    title: "The Train to Jaipur",
    text: "Anita boarded the blue express train from Platform 4 at 8:15 AM heading to Jaipur. She carried a vintage brown leather suitcase and a small sketchbook. On the journey, she ate roasted peanuts and sketched camel riders across the golden sand dunes.",
    questions: [
      { q: "Which platform did Anita board from?", options: ["Platform 4", "Platform 1", "Platform 7", "Platform 9"], correct: "Platform 4" },
      { q: "What color was the express train?", options: ["Blue", "Red", "Silver", "Green"], correct: "Blue" },
      { q: "What snack did Anita eat during the trip?", options: ["Roasted peanuts", "Samosas", "Fresh fruit", "Biscuits"], correct: "Roasted peanuts" },
      { q: "What was the material of Anita's suitcase?", options: ["Brown leather", "Black plastic", "Silver aluminum", "Canvas cloth"], correct: "Brown leather" },
      { q: "What did Anita sketch across the dunes?", options: ["Camel riders", "Windmills", "Old palaces", "Desert birds"], correct: "Camel riders" },
    ],
  },
  // Level 5: The Family Recipe
  {
    title: "The Golden Halwa",
    text: "For the annual harvest festival, Dadi prepared cardamom-spiced carrot halwa in a heavy brass kadai. She added crushed cashews, plump golden raisins, and two spoonfuls of pure desi ghee. Uncle Vikram arrived wearing a festive saffron kurta just as the dessert finished simmering.",
    questions: [
      { q: "What dessert dish did Dadi prepare?", options: ["Cardamom-spiced carrot halwa", "Rice kheer", "Moong dal halwa", "Besan ladoos"], correct: "Cardamom-spiced carrot halwa" },
      { q: "In what type of utensil was the halwa cooked?", options: ["A heavy brass kadai", "A copper saucepan", "A clay pot", "An iron skillet"], correct: "A heavy brass kadai" },
      { q: "What dry fruits and nuts were added?", options: ["Crushed cashews & golden raisins", "Almonds & pistachios", "Walnuts & dates", "Pine nuts"], correct: "Crushed cashews & golden raisins" },
      { q: "What was Uncle Vikram wearing when he arrived?", options: ["A festive saffron kurta", "A white silk shirt", "A maroon jacket", "A yellow dhoti"], correct: "A festive saffron kurta" },
      { q: "How many spoonfuls of pure desi ghee were added?", options: ["Two spoonfuls", "Five spoonfuls", "One cup", "Three spoonfuls"], correct: "Two spoonfuls" },
    ],
  },
];

function shuffleOptions(opts: string[]) {
  return [...opts].sort(() => Math.random() - 0.5);
}

export function StoryRecallGame({ level: initialLevel, close, save, language, t }: Props) {
  const [currentLevel, setCurrentLevel] = useState(initialLevel || 1);
  const story = STORIES_BY_LEVEL[(currentLevel - 1) % STORIES_BY_LEVEL.length] || STORIES_BY_LEVEL[0];
  const TOTAL_QUESTIONS = 5;

  const [phase, setPhase] = useState<"read" | "questions" | "levelComplete" | "gameComplete">("read");
  const [qIndex, setQIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [calculatedScore, setCalculatedScore] = useState(0);

  // Shuffled options for current question
  const currentOptions = useMemo(() => {
    const q = story.questions[qIndex % story.questions.length];
    return q ? shuffleOptions(q.options) : [];
  }, [story, qIndex]);

  const resetGame = (newLevel = currentLevel) => {
    const clamped = Math.max(1, Math.min(5, newLevel));
    setCurrentLevel(clamped);
    setPhase("read");
    setQIndex(0);
    setCorrectCount(0);
    setSelectedOpt(null);
    setSaveStatus("idle");
    setStartedAt(Date.now());
  };

  const handleReadAloud = () => {
    try {
      const synth = getSpeechSynthesizer();
      synth.speak(story.text, { locale: language === "hi" ? "hi-IN" : "en-IN" });
    } catch {
      // Fallback
    }
  };

  const finishLevel = useCallback(
    async (finalCorrect: number) => {
      const score = Math.round((finalCorrect / TOTAL_QUESTIONS) * 100);
      const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      setCalculatedScore(score);
      setSaveStatus("saving");

      try {
        await save(
          score,
          durationSeconds,
          {
            level: currentLevel,
            accuracy: finalCorrect / TOTAL_QUESTIONS,
            correctAnswers: finalCorrect,
            totalQuestions: TOTAL_QUESTIONS,
          },
          false // Keep modal open!
        );
        setSaveStatus("saved");
      } catch (err) {
        console.error("Failed to save Story Recall level:", err);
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

  const handleOptionClick = (opt: string) => {
    if (selectedOpt) return;
    setSelectedOpt(opt);

    const isCorrect = opt === story.questions[qIndex].correct;
    const nextCorrect = correctCount + (isCorrect ? 1 : 0);
    if (isCorrect) setCorrectCount(nextCorrect);

    setTimeout(() => {
      setSelectedOpt(null);
      if (qIndex >= TOTAL_QUESTIONS - 1) {
        void finishLevel(nextCorrect);
      } else {
        setQIndex((i) => i + 1);
      }
    }, 550);
  };

  const handleSkipQuestion = () => {
    if (selectedOpt) return;
    if (qIndex >= TOTAL_QUESTIONS - 1) {
      void finishLevel(correctCount);
    } else {
      setQIndex((i) => i + 1);
    }
  };

  const handleNextLevel = () => {
    if (currentLevel < 5) {
      resetGame(currentLevel + 1);
    }
  };

  const handlePlayAgain = () => {
    resetGame(currentLevel);
  };

  const resultMetrics: MetricItem[] = [
    { label: "Questions Correct", value: `${correctCount}/${TOTAL_QUESTIONS}`, color: "success" },
    { label: "Narrative Score", value: `${calculatedScore}%`, color: "accent" },
    { label: "Comprehension", value: calculatedScore >= 70 ? "Strong" : "Practicing", color: "default" },
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title="Story Recall"
          icon="📖"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={qIndex}
          totalQuestions={TOTAL_QUESTIONS}
          phase={phase}
          onSelectLevel={resetGame}
          onExit={close}
          customSubtitle={`Verbal Memory & Narrative Comprehension · Level ${currentLevel}`}
        />

        {phase === "read" && (
          <div className="space-y-4 py-2 animate-in fade-in duration-200">
            <div className="p-5 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#5c52e8] uppercase tracking-wider">
                  {story.title}
                </span>
                <button
                  type="button"
                  onClick={handleReadAloud}
                  className="px-3 py-1.5 rounded-xl bg-[#fffdf9] border border-[#ded9d0] text-[#111827] hover:bg-[#ece8df] flex items-center gap-1.5 text-xs font-semibold shadow-xs"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#5c52e8]" /> Read Aloud
                </button>
              </div>
              <p className="text-[#111827] text-sm sm:text-base leading-relaxed font-serif">
                {story.text}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setPhase("questions")}
              className="w-full py-3.5 rounded-2xl bg-[#5c52e8] hover:bg-[#483fd4] text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 active:scale-98"
            >
              <span>I am ready for the questions</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {phase === "questions" && (
          <div className="space-y-3.5 py-1 animate-in fade-in duration-200">
            <div className="p-3.5 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl">
              <p className="font-bold text-[#111827] text-sm sm:text-base font-serif">
                {story.questions[qIndex].q}
              </p>
            </div>

            <div className="grid gap-2">
              {currentOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleOptionClick(opt)}
                  className={`p-3 text-left rounded-2xl border-2 text-xs sm:text-sm font-semibold transition active:scale-98 ${
                    selectedOpt === opt
                      ? opt === story.questions[qIndex].correct
                        ? "bg-[#eff8f4] border-[#0d6f65] text-[#0d6f65]"
                        : "bg-[#fff1f2] border-[#cb4a33] text-[#cb4a33]"
                      : "bg-[#fffdf9] border-[#ded9d0] hover:border-[#5c52e8] hover:bg-[#f8f6f0] text-[#111827]"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={handleSkipQuestion}
                className="text-xs text-[#666778] hover:text-[#111827] underline transition"
              >
                Can't remember? Skip question &rarr;
              </button>
            </div>
          </div>
        )}

        {(phase === "levelComplete" || phase === "gameComplete") && (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={calculatedScore}
            accuracy={Math.round((correctCount / TOTAL_QUESTIONS) * 100)}
            performanceText="Story comprehension complete! Narrative retention active."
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
