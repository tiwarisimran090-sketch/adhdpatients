"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Dialog, DialogContent } from "../ui/dialog";
import { Users, Sparkles, Check, X, Clock, ArrowRight } from "lucide-react";
import { GameHeader } from "./common/GameHeader";
import { GameCompletionModal, MetricItem } from "./common/GameCompletionModal";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>, shouldClose?: boolean) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

type Person = {
  id: number;
  name: string;
  relation: string;
  avatar: string;
};

const PEOPLE_BY_LEVEL: Record<number, Person[]> = {
  1: [
    { id: 1, name: "Sunita", relation: "Sister", avatar: "👵" },
    { id: 2, name: "Ramesh", relation: "Neighbor", avatar: "👴" },
    { id: 3, name: "Kavita", relation: "Family Doctor", avatar: "👩‍⚕️" },
    { id: 4, name: "Vikram", relation: "Nephew", avatar: "👨" },
    { id: 5, name: "Preeti", relation: "Granddaughter", avatar: "👧" },
  ],
  2: [
    { id: 6, name: "Aarav", relation: "Grandson", avatar: "👦" },
    { id: 7, name: "Meera", relation: "Home Caregiver", avatar: "👩" },
    { id: 8, name: "Dev", relation: "Driver & Helper", avatar: "🧔" },
    { id: 9, name: "Aunt Nirmala", relation: "Cousin", avatar: "👵" },
    { id: 10, name: "Rajiv", relation: "Son-in-law", avatar: "👨‍🍳" },
  ],
  3: [
    { id: 11, name: "Maya", relation: "Elder Daughter", avatar: "👩" },
    { id: 12, name: "David", relation: "Architect Son", avatar: "👨" },
    { id: 13, name: "Kabir", relation: "College Grandson", avatar: "🧑‍🎓" },
    { id: 14, name: "Pooja", relation: "Sitar Teacher", avatar: "👩‍🏫" },
    { id: 15, name: "Dr. Kulkarni", relation: "Neurologist", avatar: "🩺" },
  ],
  4: [
    { id: 16, name: "Brij Mohan", relation: "School Friend", avatar: "👴" },
    { id: 17, name: "Shreya", relation: "Daughter-in-law", avatar: "👩‍🔬" },
    { id: 18, name: "Deepak", relation: "Orchard Neighbor", avatar: "👨" },
    { id: 19, name: "Tara", relation: "Great-Granddaughter", avatar: "👧" },
    { id: 20, name: "Prof. Sen", relation: "Book Club Host", avatar: "👨‍🏫" },
  ],
  5: [
    { id: 21, name: "Kamla Didi", relation: "Elder Matriarch", avatar: "👵" },
    { id: 22, name: "Advait", relation: "Chess Champion Grandson", avatar: "🧑" },
    { id: 23, name: "Lata Ji", relation: "Music Companion", avatar: "👩‍🦳" },
    { id: 24, name: "Nurse Suman", relation: "Wellness Assistant", avatar: "👩‍⚕️" },
    { id: 25, name: "Uncle Alok", relation: "Brother", avatar: "👴" },
  ],
};

function shuffleArray<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

export function FaceNameGame({ level: initialLevel, close, save, language, t }: Props) {
  const [currentLevel, setCurrentLevel] = useState(initialLevel || 1);
  const TOTAL_QUESTIONS = 5;

  const [currentPairSet, setCurrentPairSet] = useState<Person[]>([]);
  const [recallIndex, setRecallIndex] = useState(0);
  const [options, setOptions] = useState<string[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const [phase, setPhase] = useState<"study" | "recall" | "levelComplete" | "gameComplete">("study");
  const [studyTimer, setStudyTimer] = useState(7);
  const [correctCount, setCorrectCount] = useState(0);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastScore, setLastScore] = useState(0);
  const [startedAt, setStartedAt] = useState(Date.now());

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const setupRecallQuestion = (idx: number, pairSet: Person[]) => {
    const target = pairSet[idx];
    if (!target) return;

    const otherNames = pairSet.filter((p) => p.name !== target.name).map((p) => p.name);
    const candidateOptions = shuffleArray([target.name, ...otherNames.slice(0, 3)]);

    setRecallIndex(idx);
    setOptions(candidateOptions);
    setSelectedAnswer(null);
    setIsCorrect(null);
    setPhase("recall");
  };

  const initGame = (lvl: number) => {
    const clamped = Math.max(1, Math.min(5, lvl));
    setCurrentLevel(clamped);
    const people = PEOPLE_BY_LEVEL[clamped] || PEOPLE_BY_LEVEL[1];
    const shuffled = shuffleArray(people).slice(0, TOTAL_QUESTIONS);
    setCurrentPairSet(shuffled);
    setRecallIndex(0);
    setCorrectCount(0);
    setStudyTimer(7);
    setSaveStatus("idle");
    setStartedAt(Date.now());
    setPhase("study");
  };

  useEffect(() => {
    initGame(currentLevel);
  }, []);

  // Study timer
  useEffect(() => {
    if (phase !== "study") return;
    timerRef.current = setInterval(() => {
      setStudyTimer((t) => {
        if (t <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setupRecallQuestion(0, currentPairSet);
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase, currentPairSet]);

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
        console.error("Failed to save Face & Name:", err);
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

  const handleSelectName = (name: string) => {
    if (phase !== "recall" || selectedAnswer !== null) return;

    const target = currentPairSet[recallIndex];
    const correct = name === target.name;
    const nextCorrect = correctCount + (correct ? 1 : 0);

    setSelectedAnswer(name);
    setIsCorrect(correct);
    if (correct) {
      setCorrectCount(nextCorrect);
    }

    setTimeout(() => {
      if (recallIndex >= TOTAL_QUESTIONS - 1) {
        void finishLevel(nextCorrect);
      } else {
        setupRecallQuestion(recallIndex + 1, currentPairSet);
      }
    }, 600);
  };

  const handleSkipQuestion = () => {
    if (phase !== "recall" || selectedAnswer !== null) return;
    if (recallIndex >= TOTAL_QUESTIONS - 1) {
      void finishLevel(correctCount);
    } else {
      setupRecallQuestion(recallIndex + 1, currentPairSet);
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

  const currentPerson = currentPairSet[recallIndex];

  const resultMetrics: MetricItem[] = [
    { label: "Faces Identified", value: `${correctCount}/${TOTAL_QUESTIONS}`, color: "success" },
    { label: "Associative Binding", value: `${lastScore}%`, color: "accent" },
    { label: "Recognition", value: lastScore >= 70 ? "Accurate" : "Practicing", color: "default" },
  ];

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title="Face & Name"
          icon="👥"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={recallIndex}
          totalQuestions={TOTAL_QUESTIONS}
          phase={phase}
          onSelectLevel={initGame}
          onExit={close}
          customSubtitle={`Associative Memory & Person Recognition · Level ${currentLevel}`}
        />

        {phase === "study" && (
          <div className="space-y-4 py-2 text-center animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#5c52e8] uppercase">
                Memorize People & Names
              </span>
              <span className="px-3 py-1 bg-[#ebe9ff] text-[#5c52e8] text-xs font-bold rounded-xl border border-[#ded9d0]">
                {studyTimer}s remaining
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-w-md mx-auto">
              {currentPairSet.map((person) => (
                <div
                  key={person.id}
                  className="p-3 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl text-center space-y-1"
                >
                  <div className="text-4xl">{person.avatar}</div>
                  <div className="text-xs font-bold text-[#111827]">{person.name}</div>
                  <div className="text-[10px] text-[#666778]">{person.relation}</div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                if (timerRef.current) clearInterval(timerRef.current);
                setupRecallQuestion(0, currentPairSet);
              }}
              className="py-2.5 px-6 rounded-2xl bg-[#5c52e8] hover:bg-[#483fd4] text-white font-bold text-xs shadow-md transition"
            >
              I'm Ready Now &rarr;
            </button>
          </div>
        )}

        {phase === "recall" && currentPerson && (
          <div className="space-y-4 py-2 text-center animate-in fade-in duration-200">
            <div className="w-28 h-28 mx-auto rounded-3xl bg-[#f8f6f0] border-2 border-[#ded9d0] flex items-center justify-center text-6xl shadow-xs select-none">
              {currentPerson.avatar}
            </div>

            <div>
              <span className="text-xs font-bold text-[#5c52e8] uppercase block">
                Relation: {currentPerson.relation}
              </span>
              <h4 className="text-base font-bold text-[#111827] mt-1">
                What is this person's name?
              </h4>
            </div>

            <div className="grid grid-cols-2 gap-2.5 max-w-sm mx-auto">
              {options.map((optName) => {
                const isSelected = selectedAnswer === optName;
                const isTarget = optName === currentPerson.name;
                return (
                  <button
                    key={optName}
                    type="button"
                    onClick={() => handleSelectName(optName)}
                    className={`p-3.5 rounded-2xl border-2 font-bold text-sm transition shadow-xs active:scale-95 ${
                      isSelected
                        ? isTarget
                          ? "bg-[#eff8f4] border-[#0d6f65] text-[#0d6f65]"
                          : "bg-[#fff1f2] border-[#cb4a33] text-[#cb4a33]"
                        : "bg-[#f8f6f0] border-[#ded9d0] hover:border-[#5c52e8] hover:bg-[#ebe9ff] text-[#111827]"
                    }`}
                  >
                    {optName}
                  </button>
                );
              })}
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={handleSkipQuestion}
                className="text-xs text-[#666778] hover:text-[#111827] underline transition"
              >
                Can't remember? Skip person &rarr;
              </button>
            </div>
          </div>
        )}

        {(phase === "levelComplete" || phase === "gameComplete") && (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={lastScore}
            accuracy={lastScore}
            performanceText="Associative face recognition complete! Social recall active."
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
