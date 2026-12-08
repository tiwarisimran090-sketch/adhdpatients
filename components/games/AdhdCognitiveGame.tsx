"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Dialog, DialogContent } from "../ui/dialog";
import {
  Zap,
  Target,
  Sparkles,
  RotateCcw,
  Check,
  AlertCircle,
  Clock,
  Shield,
  Eye,
  Shuffle,
  Timer,
  PauseCircle,
} from "lucide-react";
import { GameHeader } from "./common/GameHeader";
import { GameCompletionModal, MetricItem } from "./common/GameCompletionModal";
import {
  getLevelDifficulty,
  getLevelEmoji,
  generateGameLevelDataset,
  shuffleWithSeed,
  WORD_POOLS,
} from "@/lib/games/levelEngine";

type Props = {
  gameName: string;
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>, shouldClose?: boolean) => Promise<void>;
  language?: string;
  t?: Record<string, string>;
};

const HUNT_ICONS = ["🧭", "💎", "🔑", "🌟", "🎯", "🏆", "🛡️", "🔮", "💡", "🪙"];
const HUNT_DISTRACTORS = [
  "🔍", "🔎", "⏱️", "🧩", "📦", "🔭", "📐", "🔔", "⚓", "🎨", "📻", "🧸", "🪞", "🧲", "🏮", "🧵"
];

const PLANNER_SCENARIO_POOLS = [
  { id: "fire", text: "Turn off smoking kitchen stove burner", urgency: "Immediate Safety", rank: 1, icon: "🔥" },
  { id: "kettle", text: "Turn off whistling boiling kettle", urgency: "Immediate (1 min)", rank: 1, icon: "🚨" },
  { id: "door", text: "Answer urgent front door buzzer", urgency: "Immediate (Now)", rank: 1, icon: "🚪" },
  { id: "pipe", text: "Shut off overflowing sink faucet valve", urgency: "Emergency Water", rank: 1, icon: "🚰" },
  { id: "meds", text: "Take prescribed attention medication", urgency: "Within 10 mins", rank: 2, icon: "💊" },
  { id: "spill", text: "Mop slippery kitchen floor spill", urgency: "Safety Priority", rank: 2, icon: "🧽" },
  { id: "cab", text: "Meet scheduled clinic transport cab", urgency: "Depart in 10 mins", rank: 2, icon: "🚕" },
  { id: "charge", text: "Connect emergency phone to charger", urgency: "Next 15 mins", rank: 2, icon: "🔋" },
  { id: "email", text: "Reply to caregiver morning check-in", urgency: "Before noon", rank: 3, icon: "📩" },
  { id: "tea", text: "Brew relaxing herbal afternoon tea", urgency: "Next 30 mins", rank: 3, icon: "🫖" },
  { id: "files", text: "Sort physician consultation documents", urgency: "This afternoon", rank: 3, icon: "📁" },
  { id: "walk", text: "Put on sneakers for routine afternoon walk", urgency: "Before sunset", rank: 3, icon: "👟" },
  { id: "plants", text: "Water indoor living room ferns", urgency: "Evening routine", rank: 4, icon: "🪴" },
  { id: "dishes", text: "Rinse dinner bowls and ceramic plates", urgency: "After dinner", rank: 4, icon: "🍽️" },
  { id: "grocery", text: "Review weekend nutrition shopping list", urgency: "Tomorrow", rank: 4, icon: "📝" },
  { id: "book", text: "Read bedtime novel chapter", urgency: "Bedtime routine", rank: 4, icon: "📖" },
];

const FOCUS_DISTRACTORS = ["⚪", "🔷", "🔶", "🟩", "🟣", "🔺", "💎", "🟡", "🟥", "🟦"];
const RAPID_SYMBOLS = ["🔷", "🔶", "🟣", "🟩", "⭐", "💎", "🔺", "🔴", "🌙", "⚡", "🍀", "🌸"];

export function AdhdCognitiveGame({
  gameName,
  level: initialLevel = 1,
  close,
  save,
  language = "en",
  t = {},
}: Props) {
  const [currentLevel, setCurrentLevel] = useState<number>(Math.max(1, Math.min(50, initialLevel)));
  const TOTAL_TRIALS = 5; // 5 structured trials per level

  // Determine Normalized Game Identity
  const normalizedKey = useMemo(() => {
    const n = gameName.toLowerCase().replace(/[\s-_]+/g, "");
    if (n.includes("stroop")) return "stroop_challenge";
    if (n.includes("impulse") || n.includes("delay") || n.includes("stopsignal")) return "impulse_control";
    if (n.includes("rapid") || n.includes("reactionrush") || n.includes("reaction")) return "rapid_match";
    if (n.includes("switch") || (n.includes("rule") && !n.includes("planner"))) return "rule_switch";
    if (n.includes("planner") || n.includes("task") || n.includes("executive")) return "task_planner";
    if (n.includes("sequence") || n.includes("workingmemory") || n.includes("grid") || n.includes("digit")) return "sequence_recall";
    if (n.includes("distractor") || n.includes("flanker") || n.includes("defender")) return "distractor_challenge";
    if (n.includes("hunt") || n.includes("find") || n.includes("focusfind")) return "target_hunt";
    if (n.includes("focus") || n.includes("attentiontracker") || n.includes("continuous")) return "continuous_focus";
    return "go_no_go";
  }, [gameName]);

  const levelEmoji = getLevelEmoji(normalizedKey, currentLevel);
  const difficulty = getLevelDifficulty(normalizedKey, currentLevel);

  // Friendly title
  const displayTitle = useMemo(() => {
    switch (normalizedKey) {
      case "go_no_go": return "Go No-Go Challenge";
      case "continuous_focus": return "Attention Tracker";
      case "target_hunt": return "Focus Find";
      case "distractor_challenge": return "Distraction Defender";
      case "sequence_recall": return "Working Memory Grid";
      case "rule_switch": return "Task Switch";
      case "task_planner": return "Rule Change / Planner";
      case "rapid_match": return "Reaction Rush";
      case "stroop_challenge": return "Stroop Challenge";
      case "impulse_control": return "Impulse Control";
      default: return gameName;
    }
  }, [normalizedKey, gameName]);

  // Lifecycle state
  const [phase, setPhase] = useState<"ready" | "play" | "levelComplete" | "gameComplete">("ready");
  const [countdown, setCountdown] = useState(2);
  const [trialIndex, setTrialIndex] = useState(0);

  // Performance metrics for current level
  const [reactionTimes, setReactionTimes] = useState<number[]>([]);
  const [commissionErrors, setCommissionErrors] = useState(0);
  const [omissionErrors, setOmissionErrors] = useState(0);
  const [correctHits, setCorrectHits] = useState(0);
  const [levelStartedAt, setLevelStartedAt] = useState(Date.now());
  const [trialStartTime, setTrialStartTime] = useState(Date.now());
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [calculatedScore, setCalculatedScore] = useState(0);

  // Feedback banner
  const [trialFeedback, setTrialFeedback] = useState<{ msg: string; type: "good" | "bad" | "info" } | null>(null);

  // Procedural Dataset from Level Engine
  const [sessionSeed] = useState(() => Math.floor(Math.random() * 10000));
  const dataset = useMemo(() => {
    return generateGameLevelDataset(normalizedKey, currentLevel, sessionSeed);
  }, [normalizedKey, currentLevel, sessionSeed]);

  // Guards against race conditions and double clicks
  const isAdvancingRef = useRef(false);
  const trialIndexRef = useRef(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Game 1: Go No-Go
  const [goTarget, setGoTarget] = useState<{ isGo: boolean; color: string; label: string }>({
    isGo: true,
    color: "#0d6f65",
    label: "TAP NOW! (Go)",
  });
  const [goResponded, setGoResponded] = useState(false);

  // Game 2: Focus
  const [streamSymbol, setStreamSymbol] = useState("⭐");
  const [isStreamTarget, setIsStreamTarget] = useState(true);
  const [streamResponded, setStreamResponded] = useState(false);

  // Game 3: Target Hunt
  const targetHuntConfig = useMemo(() => {
    const iconIdx = (currentLevel - 1) % HUNT_ICONS.length;
    const targetIcon = HUNT_ICONS[iconIdx];
    const targetCount = Math.min(6, Math.max(2, Math.floor(2 + (currentLevel - 1) * 0.1)));
    return { targetIcon, targetCount };
  }, [currentLevel]);
  const [huntGrid, setHuntGrid] = useState<string[]>([]);
  const [huntFound, setHuntFound] = useState<number[]>([]);

  // Game 4: Distractor Challenge (Flanker)
  const [flankerDisplay, setFlankerDisplay] = useState("▶ ▶ ◀ ▶ ▶");
  const [flankerCorrect, setFlankerCorrect] = useState<"LEFT" | "RIGHT">("LEFT");

  // Game 5: Sequence Recall
  const [digitSequence, setDigitSequence] = useState<number[]>([]);
  const [digitDisplayIndex, setDigitDisplayIndex] = useState(-1);
  const [userDigits, setUserDigits] = useState<number[]>([]);

  // Game 6: Rule Switch
  const [ruleType, setRuleType] = useState<"COLOR" | "SHAPE">("COLOR");
  const [ruleStimulus, setRuleStimulus] = useState<{ color: "RED" | "BLUE"; shape: "CIRCLE" | "SQUARE" }>({
    color: "RED",
    shape: "CIRCLE",
  });

  // Game 7: Task Planner
  const [plannerTasks, setPlannerTasks] = useState<Array<{ id: string; text: string; urgency: string; rank: number; icon: string }>>([]);
  const [plannerOrder, setPlannerOrder] = useState<string[]>([]);

  // Game 8: Rapid Match
  const [rapidSymbol, setRapidSymbol] = useState("🔷");
  const [previousRapidSymbol, setPreviousRapidSymbol] = useState("🔷");

  // Game 9: Stroop Challenge
  const currentStroopTrial = useMemo(() => {
    if (normalizedKey !== "stroop_challenge") return null;
    return dataset.trials[trialIndex] || dataset.trials[0];
  }, [normalizedKey, dataset, trialIndex]);

  // Game 10: Impulse Control
  const [impulseState, setImpulseState] = useState<"waiting" | "go" | "stopped" | "withheld">("waiting");
  const currentImpulseTrial = useMemo(() => {
    if (normalizedKey !== "impulse_control") return null;
    return dataset.trials[trialIndex] || dataset.trials[0];
  }, [normalizedKey, dataset, trialIndex]);

  // Keep trialIndexRef synced
  useEffect(() => {
    trialIndexRef.current = trialIndex;
  }, [trialIndex]);

  // Clean timeouts on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, []);

  // Helper to generate a fresh Target Hunt grid (16 cells)
  const generateHuntGrid = useCallback((targetIcon: string, targetCount: number) => {
    const grid = Array(16).fill("");
    const indices = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].sort(() => Math.random() - 0.5);
    const targetIndices = indices.slice(0, targetCount);
    targetIndices.forEach((idx) => {
      grid[idx] = targetIcon;
    });
    const shuffledDistractors = [...HUNT_DISTRACTORS].sort(() => Math.random() - 0.5);
    indices.slice(targetCount).forEach((idx, i) => {
      grid[idx] = shuffledDistractors[i % shuffledDistractors.length];
    });
    return grid;
  }, []);

  // Setup trial
  const startTrial = useCallback(
    (idx: number) => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      isAdvancingRef.current = false;
      setTrialIndex(idx);
      trialIndexRef.current = idx;
      setTrialStartTime(Date.now());
      setTrialFeedback(null);

      if (normalizedKey === "go_no_go") {
        setGoResponded(false);
        // Conflict rate scales with level
        const isNoGo = Math.random() < difficulty.conflictRate;
        const isGo = !isNoGo;
        setGoTarget({
          isGo,
          color: isGo ? "#0d6f65" : "#cb4a33",
          label: isGo ? "TAP NOW! (Go)" : "STOP! DO NOT TAP (No-Go)",
        });

        // Presentation window scales smoothly (1800ms down to 450ms)
        const limitMs = difficulty.responseWindowMs;
        timeoutRef.current = setTimeout(() => {
          if (!isAdvancingRef.current) {
            if (isGo) {
              setOmissionErrors((o) => o + 1);
              setTrialFeedback({ msg: "Missed Go signal! Tap promptly next time.", type: "bad" });
            } else {
              setCorrectHits((c) => c + 1);
              setTrialFeedback({ msg: "Great impulse control! Stopped correctly.", type: "good" });
            }
            advanceTrial();
          }
        }, limitMs);
      } else if (normalizedKey === "continuous_focus") {
        setStreamResponded(false);
        const isTarget = Math.random() < (0.5 - difficulty.conflictRate * 0.2);
        setIsStreamTarget(isTarget);
        if (isTarget) {
          setStreamSymbol("⭐");
        } else {
          const d = FOCUS_DISTRACTORS[Math.floor(Math.random() * FOCUS_DISTRACTORS.length)];
          setStreamSymbol(d);
        }

        const limitMs = Math.max(700, difficulty.responseWindowMs + 200);
        timeoutRef.current = setTimeout(() => {
          if (!isAdvancingRef.current) {
            if (isTarget) {
              setOmissionErrors((o) => o + 1);
              setTrialFeedback({ msg: "Lapse: You missed the Star ⭐!", type: "bad" });
            } else {
              setCorrectHits((c) => c + 1);
              setTrialFeedback({ msg: "Good patience: Ignored distractor.", type: "good" });
            }
            advanceTrial();
          }
        }, limitMs);
      } else if (normalizedKey === "target_hunt") {
        setHuntFound([]);
        setHuntGrid(generateHuntGrid(targetHuntConfig.targetIcon, targetHuntConfig.targetCount));
      } else if (normalizedKey === "distractor_challenge") {
        // Generate flanker array: congruent vs incongruent
        const isCongruent = Math.random() > difficulty.conflictRate;
        const targetDir: "LEFT" | "RIGHT" = Math.random() > 0.5 ? "LEFT" : "RIGHT";
        const flankerDir: "LEFT" | "RIGHT" = isCongruent ? targetDir : (targetDir === "LEFT" ? "RIGHT" : "LEFT");
        const targetArrow = targetDir === "LEFT" ? "◀" : "▶";
        const flankerArrow = flankerDir === "LEFT" ? "◀" : "▶";
        setFlankerDisplay(`${flankerArrow}  ${flankerArrow}  ${targetArrow}  ${flankerArrow}  ${flankerArrow}`);
        setFlankerCorrect(targetDir);
      } else if (normalizedKey === "rule_switch") {
        const currentRule = Math.floor(idx / 2) % 2 === 0 ? "COLOR" : "SHAPE";
        setRuleType(currentRule);
        setRuleStimulus({
          color: Math.random() > 0.5 ? "RED" : "BLUE",
          shape: Math.random() > 0.5 ? "CIRCLE" : "SQUARE",
        });
      } else if (normalizedKey === "sequence_recall") {
        const length = difficulty.sequenceLength;
        const seq = Array.from({ length }, () => Math.floor(Math.random() * 9) + 1);
        setDigitSequence(seq);
        setUserDigits([]);
        setDigitDisplayIndex(0);
      } else if (normalizedKey === "task_planner") {
        setPlannerOrder([]);
        // Pick 4 tasks with 4 distinct ranks (1 to 4)
        const rank1 = PLANNER_SCENARIO_POOLS.filter((t) => t.rank === 1);
        const rank2 = PLANNER_SCENARIO_POOLS.filter((t) => t.rank === 2);
        const rank3 = PLANNER_SCENARIO_POOLS.filter((t) => t.rank === 3);
        const rank4 = PLANNER_SCENARIO_POOLS.filter((t) => t.rank === 4);

        const chosen = [
          rank1[(currentLevel + idx) % rank1.length],
          rank2[(currentLevel + idx) % rank2.length],
          rank3[(currentLevel + idx) % rank3.length],
          rank4[(currentLevel + idx) % rank4.length],
        ].sort(() => Math.random() - 0.5);

        setPlannerTasks(chosen);
      } else if (normalizedKey === "rapid_match") {
        const isSame = Math.random() > 0.5;
        const prev = rapidSymbol;
        const next = isSame ? prev : RAPID_SYMBOLS[Math.floor(Math.random() * RAPID_SYMBOLS.length)];
        setPreviousRapidSymbol(prev);
        setRapidSymbol(next);
      } else if (normalizedKey === "stroop_challenge") {
        // Stroop uses dataset trial metadata directly
        // Timeout based on response window
        const limitMs = Math.max(1400, difficulty.responseWindowMs + 600);
        timeoutRef.current = setTimeout(() => {
          if (!isAdvancingRef.current) {
            setOmissionErrors((o) => o + 1);
            setTrialFeedback({ msg: "Time expired! Read the ink color faster.", type: "bad" });
            advanceTrial();
          }
        }, limitMs);
      } else if (normalizedKey === "impulse_control") {
        // Start in "waiting" amber phase
        setImpulseState("waiting");
        const trialMeta = dataset.trials[idx]?.metadata as { delayMs: number; hasStopSignal: boolean } | undefined;
        const delay = trialMeta?.delayMs || 1500;
        const hasStopSignal = trialMeta?.hasStopSignal || false;

        timeoutRef.current = setTimeout(() => {
          if (isAdvancingRef.current) return;
          if (hasStopSignal) {
            setImpulseState("stopped");
            // Must withhold for 1500ms
            timeoutRef.current = setTimeout(() => {
              if (!isAdvancingRef.current) {
                setCorrectHits((c) => c + 1);
                setTrialFeedback({ msg: "Superb stop-signal inhibition! Held back properly. ✓", type: "good" });
                advanceTrial();
              }
            }, 1400);
          } else {
            setImpulseState("go");
            setTrialStartTime(Date.now());
            // Window to tap
            timeoutRef.current = setTimeout(() => {
              if (!isAdvancingRef.current) {
                setOmissionErrors((o) => o + 1);
                setTrialFeedback({ msg: "Delayed response: Tap faster on green.", type: "bad" });
                advanceTrial();
              }
            }, difficulty.responseWindowMs);
          }
        }, delay);
      }
    },
    [normalizedKey, difficulty, targetHuntConfig, generateHuntGrid, rapidSymbol, dataset, currentLevel]
  );

  // Complete the current level and save results to backend
  const finishLevel = useCallback(async () => {
    const duration = Math.max(1, Math.round((Date.now() - levelStartedAt) / 1000));
    const accuracyPct = Math.round((correctHits / TOTAL_TRIALS) * 100);
    const impulsePenalties = commissionErrors * 15;
    const finalScore = Math.max(25, Math.min(100, Math.round(accuracyPct - impulsePenalties)));

    setCalculatedScore(finalScore);
    setSaveStatus("saving");

    try {
      await save(
        finalScore,
        duration,
        {
          level: currentLevel,
          accuracy: accuracyPct / 100,
          correctHits,
          commissionErrors,
          omissionErrors,
          avgReactionTime: reactionTimes.length
            ? Math.round(reactionTimes.reduce((a, b) => a + b, 0) / reactionTimes.length)
            : 0,
        },
        false
      );
      setSaveStatus("saved");
    } catch (err) {
      console.error("Failed to save ADHD level:", err);
      setSaveStatus("error");
    }

    if (currentLevel >= 50) {
      setPhase("gameComplete");
    } else {
      setPhase("levelComplete");
    }
  }, [levelStartedAt, correctHits, commissionErrors, omissionErrors, reactionTimes, currentLevel, save]);

  // Advance or Complete
  const advanceTrial = useCallback(() => {
    if (isAdvancingRef.current) return;
    isAdvancingRef.current = true;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    const nextIndex = trialIndexRef.current + 1;
    if (nextIndex < TOTAL_TRIALS) {
      setTimeout(() => {
        startTrial(nextIndex);
      }, 550);
    } else {
      setTimeout(() => {
        void finishLevel();
      }, 550);
    }
  }, [startTrial, finishLevel]);

  // Countdown timer to start level
  useEffect(() => {
    if (phase === "ready") {
      setCountdown(2);
      countdownTimerRef.current = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) {
            if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
            setPhase("play");
            startTrial(0);
            return 0;
          }
          return c - 1;
        });
      }, 700);
    }
    return () => {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, [phase, startTrial]);

  // Digit Span sequence flasher
  useEffect(() => {
    if (normalizedKey === "sequence_recall" && phase === "play" && digitDisplayIndex >= 0 && digitDisplayIndex < digitSequence.length) {
      const flasherTimer = setTimeout(() => {
        setDigitDisplayIndex((prev) => prev + 1);
      }, 750);
      return () => clearTimeout(flasherTimer);
    }
  }, [normalizedKey, phase, digitDisplayIndex, digitSequence]);

  // Level Reset / Progression Controls
  const resetToLevel = useCallback((lvl: number) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    const clamped = Math.max(1, Math.min(50, lvl));
    setCurrentLevel(clamped);
    setTrialIndex(0);
    trialIndexRef.current = 0;
    setCorrectHits(0);
    setCommissionErrors(0);
    setOmissionErrors(0);
    setReactionTimes([]);
    setLevelStartedAt(Date.now());
    setSaveStatus("idle");
    setTrialFeedback(null);
    setPhase("ready");
  }, []);

  const handleNextLevel = () => {
    if (currentLevel < 50) {
      resetToLevel(currentLevel + 1);
    }
  };

  const handlePlayAgain = () => {
    resetToLevel(currentLevel);
  };

  const handleFinishSave = () => {
    close();
  };

  // 1. Handle Go/No-Go tap
  const handleGoTap = () => {
    if (goResponded || isAdvancingRef.current) return;
    setGoResponded(true);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    const rt = Date.now() - trialStartTime;
    setReactionTimes((prev) => [...prev, rt]);

    if (goTarget.isGo) {
      setCorrectHits((c) => c + 1);
      setTrialFeedback({ msg: `Quick reaction: ${rt}ms! ✓`, type: "good" });
    } else {
      setCommissionErrors((e) => e + 1);
      setTrialFeedback({ msg: "Impulse error: Tapped on Red Stop!", type: "bad" });
    }
    advanceTrial();
  };

  // 2. Handle Continuous Focus tap
  const handleFocusTap = () => {
    if (streamResponded || isAdvancingRef.current) return;
    setStreamResponded(true);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    const rt = Date.now() - trialStartTime;
    setReactionTimes((prev) => [...prev, rt]);

    if (isStreamTarget) {
      setCorrectHits((c) => c + 1);
      setTrialFeedback({ msg: `Target captured in ${rt}ms! ✓`, type: "good" });
    } else {
      setCommissionErrors((e) => e + 1);
      setTrialFeedback({ msg: "Impulse error: Tapped on distractor!", type: "bad" });
    }
    advanceTrial();
  };

  // 3. Handle Target Hunt cell click
  const handleHuntCellClick = (idx: number) => {
    if (isAdvancingRef.current || huntFound.includes(idx)) return;

    if (huntGrid[idx] === targetHuntConfig.targetIcon) {
      const nextFound = [...huntFound, idx];
      setHuntFound(nextFound);

      if (nextFound.length >= targetHuntConfig.targetCount) {
        setCorrectHits((c) => c + 1);
        setTrialFeedback({ msg: `All ${targetHuntConfig.targetCount} targets found! ✓`, type: "good" });
        advanceTrial();
      }
    } else {
      setCommissionErrors((e) => e + 1);
      setTrialFeedback({ msg: "Distractor tapped, keep searching.", type: "bad" });
    }
  };

  // 4. Handle Flanker Distractor choice
  const handleFlankerAnswer = (chosen: "LEFT" | "RIGHT") => {
    if (isAdvancingRef.current) return;
    const rt = Date.now() - trialStartTime;
    setReactionTimes((prev) => [...prev, rt]);

    if (chosen === flankerCorrect) {
      setCorrectHits((c) => c + 1);
      setTrialFeedback({ msg: "Correct central focus! ✓", type: "good" });
    } else {
      setCommissionErrors((e) => e + 1);
      setTrialFeedback({ msg: "Distracted by outer arrows.", type: "bad" });
    }
    advanceTrial();
  };

  // 5. Handle Sequence Recall (Digit Keypad)
  const handleDigitTap = (digit: number) => {
    if (userDigits.length >= digitSequence.length || isAdvancingRef.current) return;
    setUserDigits([...userDigits, digit]);
  };

  const handleDigitBackspace = () => {
    setUserDigits(userDigits.slice(0, -1));
  };

  const handleDigitClear = () => {
    setUserDigits([]);
  };

  const handleDigitSubmit = () => {
    if (isAdvancingRef.current) return;
    const isCorrect =
      userDigits.length === digitSequence.length &&
      userDigits.every((d, i) => d === digitSequence[i]);

    if (isCorrect) {
      setCorrectHits((c) => c + 1);
      setTrialFeedback({ msg: "Working memory match: Correct sequence! ✓", type: "good" });
    } else {
      setCommissionErrors((e) => e + 1);
      setTrialFeedback({ msg: `Expected: ${digitSequence.join(" ")}`, type: "bad" });
    }
    advanceTrial();
  };

  // 6. Handle Rule Switch choice
  const handleRuleAnswer = (val: string) => {
    if (isAdvancingRef.current) return;
    const rt = Date.now() - trialStartTime;
    setReactionTimes((prev) => [...prev, rt]);

    const isMatch = ruleType === "COLOR" ? val === ruleStimulus.color : val === ruleStimulus.shape;
    if (isMatch) {
      setCorrectHits((c) => c + 1);
      setTrialFeedback({ msg: `Matched by ${ruleType}: Correct! ✓`, type: "good" });
    } else {
      setCommissionErrors((e) => e + 1);
      setTrialFeedback({ msg: `Failed to switch to ${ruleType} rule.`, type: "bad" });
    }
    advanceTrial();
  };

  // 7. Handle Task Planner selection
  const handlePlannerTap = (id: string) => {
    if (isAdvancingRef.current) return;
    if (plannerOrder.includes(id)) {
      setPlannerOrder(plannerOrder.filter((i) => i !== id));
      return;
    }
    setPlannerOrder([...plannerOrder, id]);
  };

  const handlePlannerSubmit = () => {
    if (isAdvancingRef.current || plannerOrder.length < plannerTasks.length) return;
    const correctOrder = [...plannerTasks].sort((a, b) => a.rank - b.rank).map((t) => t.id);
    const matches = plannerOrder.filter((taskId, idx) => taskId === correctOrder[idx]).length;
    const isSuccess = matches >= 3;

    if (isSuccess) {
      setCorrectHits((c) => c + 1);
      setTrialFeedback({ msg: "Executive prioritization: Well organized! ✓", type: "good" });
    } else {
      setCommissionErrors((e) => e + 1);
      setTrialFeedback({ msg: "Priority order needs review.", type: "bad" });
    }
    advanceTrial();
  };

  // 8. Handle Rapid Match button
  const handleRapidAnswer = (match: boolean) => {
    if (isAdvancingRef.current) return;
    const isActuallySame = rapidSymbol === previousRapidSymbol;
    if (match === isActuallySame) {
      setCorrectHits((c) => c + 1);
      setTrialFeedback({ msg: "Rapid match: Correct! ✓", type: "good" });
    } else {
      setCommissionErrors((e) => e + 1);
      setTrialFeedback({ msg: "Speed error: Stimulus did not match.", type: "bad" });
    }
    advanceTrial();
  };

  // 9. Handle Stroop Challenge Choice
  const handleStroopChoice = (chosenColorName: string) => {
    if (isAdvancingRef.current || !currentStroopTrial) return;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    const rt = Date.now() - trialStartTime;
    setReactionTimes((prev) => [...prev, rt]);

    const correctInkName = (currentStroopTrial.metadata as { inkName: string }).inkName;
    if (chosenColorName.toLowerCase() === correctInkName.toLowerCase()) {
      setCorrectHits((c) => c + 1);
      setTrialFeedback({ msg: `Ink identified in ${rt}ms! Conflict resolved. ✓`, type: "good" });
    } else {
      setCommissionErrors((e) => e + 1);
      setTrialFeedback({ msg: `Interference error: Expected ink color "${correctInkName}".`, type: "bad" });
    }
    advanceTrial();
  };

  // 10. Handle Impulse Control Tap
  const handleImpulseTap = () => {
    if (isAdvancingRef.current) return;

    if (impulseState === "waiting") {
      // Premature tap during amber wait phase
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      setCommissionErrors((e) => e + 1);
      setTrialFeedback({ msg: "Premature tap! Wait for the GREEN signal.", type: "bad" });
      advanceTrial();
    } else if (impulseState === "stopped") {
      // Tapped during stop signal!
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      setCommissionErrors((e) => e + 1);
      setTrialFeedback({ msg: "Stop-signal violation: Tapped on Red Stop!", type: "bad" });
      advanceTrial();
    } else if (impulseState === "go") {
      // Valid tap on green
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      const rt = Date.now() - trialStartTime;
      setReactionTimes((prev) => [...prev, rt]);
      setCorrectHits((c) => c + 1);
      setTrialFeedback({ msg: `Quick reaction: ${rt}ms! ✓`, type: "good" });
      advanceTrial();
    }
  };

  // Metrics for Completion Modal
  const avgRt = reactionTimes.length
    ? Math.round(reactionTimes.reduce((a, b) => a + b, 0) / reactionTimes.length)
    : 0;

  const resultMetrics: MetricItem[] = [
    { label: "Correct Tasks", value: `${correctHits}/${TOTAL_TRIALS}`, color: "success" },
    { label: "Impulse Errors", value: commissionErrors, color: commissionErrors > 1 ? "warning" : "default" },
    { label: "Omission Lapses", value: omissionErrors, color: omissionErrors > 0 ? "warning" : "default" },
    { label: "Avg Reaction", value: avgRt > 0 ? `${avgRt}ms` : "—", color: "accent" },
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title={displayTitle}
          icon="⚡"
          levelEmoji={levelEmoji}
          currentLevel={currentLevel}
          maxLevel={50}
          questionIndex={trialIndex}
          totalQuestions={TOTAL_TRIALS}
          phase={phase}
          onSelectLevel={resetToLevel}
          onExit={close}
          customSubtitle={`ADHD Executive & Attention Challenge · Level ${currentLevel}`}
        />

        {/* READY / COUNTDOWN PHASE */}
        {phase === "ready" && (
          <div className="py-12 text-center space-y-4 animate-in fade-in duration-200">
            <div className="w-16 h-16 rounded-3xl bg-[#ebe9ff] text-[#5c52e8] border border-[#ded9d0] flex items-center justify-center mx-auto text-3xl font-black shadow-xs">
              <span className="text-3xl">{levelEmoji}</span>
            </div>
            <div>
              <h3 className="text-xl font-bold font-['Instrument_Serif',Georgia,serif] text-[#111827]">
                Level {currentLevel} Ready · {difficulty.complexityLabel}
              </h3>
              <p className="text-xs text-[#666778] mt-1 max-w-xs mx-auto">
                {normalizedKey === "go_no_go" && "Tap when green GO appears; hold back when red STOP appears."}
                {normalizedKey === "continuous_focus" && "Sustain vigilance and tap only when the Star ⭐ appears."}
                {normalizedKey === "target_hunt" && `Search and find all ${targetHuntConfig.targetCount} targets in the grid.`}
                {normalizedKey === "distractor_challenge" && "Focus strictly on the middle arrow direction."}
                {normalizedKey === "sequence_recall" && "Memorize the flashing digit sequence in order."}
                {normalizedKey === "rule_switch" && "Follow the active rule: sort by color or shape."}
                {normalizedKey === "task_planner" && "Organize daily tasks in order of urgency (highest first)."}
                {normalizedKey === "rapid_match" && "Determine if the current symbol matches the previous one."}
                {normalizedKey === "stroop_challenge" && "Identify the INK COLOR of the word, suppressing the written text."}
                {normalizedKey === "impulse_control" && "Hold back during the amber delay; tap immediately on green or stop on red."}
              </p>
            </div>
            <div className="text-5xl font-black text-[#5c52e8] font-['Instrument_Serif',Georgia,serif] animate-pulse">
              {countdown}
            </div>
          </div>
        )}

        {/* PLAY PHASE */}
        {phase === "play" && (
          <div className="space-y-4 my-2 text-center animate-in fade-in duration-150">
            {/* Feedback Banner */}
            {trialFeedback && (
              <div
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                  trialFeedback.type === "good"
                    ? "bg-[#eff8f4] text-[#0d6f65] border border-[#cbded8]"
                    : "bg-[#fff1f2] text-[#9f1239] border border-[#fecdd3]"
                }`}
              >
                {trialFeedback.msg}
              </div>
            )}

            {/* 1. GO / NO-GO */}
            {normalizedKey === "go_no_go" && (
              <div className="space-y-4 py-2">
                <div
                  className="w-40 h-40 mx-auto rounded-full flex items-center justify-center text-white font-extrabold text-base sm:text-lg shadow-lg select-none transition-transform active:scale-95"
                  style={{ backgroundColor: goTarget.color }}
                >
                  {goTarget.label}
                </div>

                <div className="flex gap-2 max-w-xs mx-auto">
                  <button
                    type="button"
                    onClick={handleGoTap}
                    disabled={goResponded}
                    className="flex-1 py-4 rounded-2xl bg-[#5c52e8] hover:bg-[#483fd4] active:bg-[#3d33b8] disabled:opacity-50 text-white text-base font-bold shadow-md transition active:scale-98"
                  >
                    TAP HERE!
                  </button>
                  <button
                    type="button"
                    onClick={() => advanceTrial()}
                    className="py-4 px-4 rounded-2xl border-2 border-[#ded9d0] hover:bg-[#f8f6f0] text-xs font-bold text-[#666778] transition"
                  >
                    Skip &rarr;
                  </button>
                </div>
              </div>
            )}

            {/* 2. CONTINUOUS FOCUS */}
            {normalizedKey === "continuous_focus" && (
              <div className="space-y-4 py-2">
                <p className="text-xs text-[#666778] font-semibold">
                  Tap ONLY when the <strong>Golden Star ⭐</strong> appears!
                </p>

                <div className="w-36 h-36 mx-auto rounded-3xl bg-[#f8f6f0] border-2 border-[#ded9d0] flex items-center justify-center text-6xl shadow-sm">
                  {streamSymbol}
                </div>

                <div className="flex gap-2 max-w-xs mx-auto">
                  <button
                    type="button"
                    onClick={handleFocusTap}
                    disabled={streamResponded}
                    className={`flex-1 py-4 rounded-2xl text-white text-sm font-bold shadow-md transition ${
                      isStreamTarget
                        ? "bg-[#5c52e8] hover:bg-[#483fd4] ring-4 ring-[#5c52e8]/30 animate-pulse"
                        : "bg-[#111827] hover:bg-[#24233a]"
                    }`}
                  >
                    {isStreamTarget ? "⭐ TAP TARGET NOW!" : "Tap Target"}
                  </button>
                  <button
                    type="button"
                    onClick={() => advanceTrial()}
                    className="py-4 px-4 rounded-2xl border-2 border-[#ded9d0] hover:bg-[#f8f6f0] text-xs font-bold text-[#666778] transition"
                  >
                    Skip &rarr;
                  </button>
                </div>
              </div>
            )}

            {/* 3. TARGET HUNT */}
            {normalizedKey === "target_hunt" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ebe9ff] text-[#5c52e8] text-xs font-bold">
                    <Target className="w-3.5 h-3.5" />
                    <span>Target: Find {targetHuntConfig.targetCount} {targetHuntConfig.targetIcon}</span>
                  </div>
                  <span className="text-xs font-bold text-[#0d6f65] bg-[#eff8f4] px-2.5 py-0.5 rounded-lg border border-[#cbded8]">
                    {huntFound.length} / {targetHuntConfig.targetCount} found
                  </span>
                </div>

                {/* 16-Cell Interactive Grid */}
                <div className="grid grid-cols-4 gap-2.5 p-3 rounded-3xl bg-[#f8f6f0] border-2 border-[#ded9d0] max-w-xs mx-auto">
                  {huntGrid.map((icon, idx) => {
                    const isFound = huntFound.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleHuntCellClick(idx)}
                        className={`h-13 rounded-2xl text-2xl flex items-center justify-center border-2 transition-all shadow-xs ${
                          isFound
                            ? "bg-[#eff8f4] border-[#0d6f65] scale-95 ring-2 ring-[#0d6f65]/40"
                            : "bg-white border-[#ded9d0] hover:border-[#5c52e8] active:scale-95"
                        }`}
                      >
                        {isFound ? "✓" : icon}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => advanceTrial()}
                  className="text-xs text-[#666778] hover:text-[#111827] underline transition"
                >
                  Skip this trial &rarr;
                </button>
              </div>
            )}

            {/* 4. FLANKER DISTRACTOR */}
            {normalizedKey === "distractor_challenge" && (
              <div className="space-y-4 py-2">
                <p className="text-xs text-[#666778] font-semibold">
                  Focus on the <strong>CENTER</strong> arrow only:
                </p>

                <div className="p-5 rounded-3xl bg-[#f8f6f0] border-2 border-[#ded9d0] text-3xl sm:text-4xl font-black text-[#111827] tracking-widest max-w-xs mx-auto shadow-inner">
                  {flankerDisplay}
                </div>

                <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
                  <button
                    type="button"
                    onClick={() => handleFlankerAnswer("LEFT")}
                    className="py-3.5 rounded-2xl bg-[#5c52e8] hover:bg-[#483fd4] active:bg-[#3d33b8] text-white font-bold text-sm shadow-md transition"
                  >
                    ◀ LEFT
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFlankerAnswer("RIGHT")}
                    className="py-3.5 rounded-2xl bg-[#5c52e8] hover:bg-[#483fd4] active:bg-[#3d33b8] text-white font-bold text-sm shadow-md transition"
                  >
                    RIGHT ▶
                  </button>
                </div>
              </div>
            )}

            {/* 5. SEQUENCE RECALL */}
            {normalizedKey === "sequence_recall" && (
              <div className="space-y-4">
                {digitDisplayIndex < digitSequence.length ? (
                  <div className="py-6">
                    <p className="text-xs text-[#666778] font-semibold mb-2">
                      Memorize the digits in order:
                    </p>
                    <div className="text-6xl font-black text-[#5c52e8] font-['Instrument_Serif',Georgia,serif]">
                      {digitSequence[digitDisplayIndex]}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="p-3 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl text-center">
                      <span className="text-[11px] text-[#666778] block">Your entered sequence:</span>
                      <strong className="text-2xl font-bold tracking-widest text-[#111827]">
                        {userDigits.join(" ") || "—"}
                      </strong>
                    </div>

                    {/* Numeric Keypad */}
                    <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => handleDigitTap(num)}
                          className="h-11 rounded-xl bg-white border-2 border-[#ded9d0] hover:border-[#5c52e8] font-bold text-lg text-[#111827] shadow-xs active:scale-95 transition"
                        >
                          {num}
                        </button>
                      ))}
                    </div>

                    {/* Controls */}
                    <div className="flex gap-2 max-w-xs mx-auto">
                      <button
                        type="button"
                        onClick={handleDigitBackspace}
                        className="py-2.5 px-3 rounded-xl border border-[#ded9d0] bg-[#f8f6f0] text-xs font-bold text-[#666778]"
                      >
                        ⌫ Back
                      </button>
                      <button
                        type="button"
                        onClick={handleDigitClear}
                        className="py-2.5 px-3 rounded-xl border border-[#ded9d0] bg-[#f8f6f0] text-xs font-bold text-[#666778]"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={handleDigitSubmit}
                        disabled={userDigits.length === 0}
                        className="flex-1 py-2.5 rounded-xl bg-[#111827] hover:bg-[#24233a] disabled:opacity-40 text-white text-xs font-bold shadow-sm transition"
                      >
                        Submit &rarr;
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 6. RULE SWITCH */}
            {normalizedKey === "rule_switch" && (
              <div className="space-y-4 py-2">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#ebe9ff] text-[#5c52e8] text-xs font-bold">
                  <span>ACTIVE RULE: MATCH BY {ruleType}</span>
                </div>
                <div
                  className="w-32 h-32 mx-auto rounded-3xl border-4 flex items-center justify-center text-4xl shadow-md"
                  style={{
                    borderColor: ruleStimulus.color === "RED" ? "#f43f5e" : "#3b82f6",
                    backgroundColor: ruleStimulus.color === "RED" ? "#fff1f2" : "#eef2ff",
                  }}
                >
                  {ruleStimulus.shape === "CIRCLE" ? "⬤" : "⬛"}
                </div>
                <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
                  {ruleType === "COLOR" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleRuleAnswer("RED")}
                        className="py-3.5 rounded-2xl bg-[#fff1f2] border-2 border-[#fecdd3] text-[#9f1239] font-bold text-sm shadow-xs transition"
                      >
                        RED
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRuleAnswer("BLUE")}
                        className="py-3.5 rounded-2xl bg-[#eef2ff] border-2 border-[#c7d2fe] text-[#3730a3] font-bold text-sm shadow-xs transition"
                      >
                        BLUE
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleRuleAnswer("CIRCLE")}
                        className="py-3.5 rounded-2xl bg-[#f8f6f0] border-2 border-[#ded9d0] text-[#111827] font-bold text-sm shadow-xs transition"
                      >
                        CIRCLE
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRuleAnswer("SQUARE")}
                        className="py-3.5 rounded-2xl bg-[#f8f6f0] border-2 border-[#ded9d0] text-[#111827] font-bold text-sm shadow-xs transition"
                      >
                        SQUARE
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* 7. TASK PLANNER */}
            {normalizedKey === "task_planner" && (
              <div className="space-y-3 text-left">
                <p className="text-xs font-bold text-[#111827] text-center">
                  Tap tasks in order of priority (1st Highest to 4th Lowest):
                </p>
                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                  {plannerTasks.map((task) => {
                    const pickedIdx = plannerOrder.indexOf(task.id);
                    const isSelected = pickedIdx !== -1;
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => handlePlannerTap(task.id)}
                        className={`w-full p-3 rounded-2xl border-2 transition-all flex items-center justify-between text-left ${
                          isSelected
                            ? "bg-[#ebe9ff] border-[#5c52e8] text-[#111827]"
                            : "bg-[#f8f6f0] border-[#ded9d0] hover:border-[#5c52e8] text-[#111827]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-lg">{task.icon}</span>
                          <div>
                            <span className="text-xs font-bold block">{task.text}</span>
                            <span className="text-[10px] text-[#666778]">{task.urgency}</span>
                          </div>
                        </div>
                        {isSelected && (
                          <span className="w-6 h-6 rounded-lg bg-[#5c52e8] text-white text-xs font-bold flex items-center justify-center shrink-0">
                            #{pickedIdx + 1}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handlePlannerSubmit}
                    disabled={plannerOrder.length < plannerTasks.length}
                    className="flex-1 py-3 rounded-2xl bg-[#111827] hover:bg-[#24233a] disabled:opacity-40 text-white text-xs font-bold shadow-md transition"
                  >
                    Submit Priority Order &rarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => advanceTrial()}
                    className="py-3 px-3 rounded-2xl border-2 border-[#ded9d0] hover:bg-[#f8f6f0] text-xs font-bold text-[#666778] transition"
                  >
                    Skip
                  </button>
                </div>
              </div>
            )}

            {/* 8. RAPID MATCH */}
            {normalizedKey === "rapid_match" && (
              <div className="space-y-4 py-2">
                <p className="text-xs text-[#666778] font-semibold">
                  Does this symbol match the previous one?
                </p>
                <div className="w-32 h-32 mx-auto rounded-3xl bg-[#f8f6f0] border-2 border-[#ded9d0] flex items-center justify-center text-6xl shadow-sm">
                  {rapidSymbol}
                </div>
                <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
                  <button
                    type="button"
                    onClick={() => handleRapidAnswer(true)}
                    className="py-3.5 rounded-2xl bg-[#eff8f4] border-2 border-[#cbded8] text-[#0d6f65] font-bold text-sm shadow-xs transition"
                  >
                    ✓ MATCH
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRapidAnswer(false)}
                    className="py-3.5 rounded-2xl bg-[#fff1f2] border-2 border-[#fecdd3] text-[#9f1239] font-bold text-sm shadow-xs transition"
                  >
                    ✕ DIFFERENT
                  </button>
                </div>
              </div>
            )}

            {/* 9. STROOP CHALLENGE */}
            {normalizedKey === "stroop_challenge" && currentStroopTrial && (
              <div className="space-y-4 py-2">
                <p className="text-xs text-[#666778] font-semibold">
                  Tap the <strong>INK COLOR</strong> (ignore the written word):
                </p>

                <div className="p-6 rounded-3xl bg-[#f8f6f0] border-2 border-[#ded9d0] max-w-xs mx-auto shadow-inner flex items-center justify-center">
                  <span
                    className="text-4xl font-black tracking-wider select-none"
                    style={{ color: (currentStroopTrial.metadata as { inkHex: string }).inkHex }}
                  >
                    {(currentStroopTrial.metadata as { word: string }).word}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
                  {currentStroopTrial.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleStroopChoice(opt)}
                      className="py-3 rounded-2xl bg-white border-2 border-[#ded9d0] hover:border-[#5c52e8] text-sm font-bold text-[#111827] shadow-xs active:scale-95 transition"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 10. IMPULSE CONTROL */}
            {normalizedKey === "impulse_control" && currentImpulseTrial && (
              <div className="space-y-4 py-2">
                <p className="text-xs text-[#666778] font-semibold">
                  {impulseState === "waiting" && "Wait patiently for GREEN... DO NOT TAP!"}
                  {impulseState === "go" && "GREEN SIGNAL ACTIVE! TAP IMMEDIATELY!"}
                  {impulseState === "stopped" && "STOP SIGNAL ACTIVE! WITHHOLD ALL TAPS!"}
                </p>

                <div
                  className={`w-40 h-40 mx-auto rounded-full flex flex-col items-center justify-center font-black text-white text-lg shadow-xl select-none transition-all duration-200 cursor-pointer ${
                    impulseState === "waiting"
                      ? "bg-amber-500 animate-pulse border-4 border-amber-300"
                      : impulseState === "go"
                      ? "bg-[#0d6f65] border-4 border-[#34d399] scale-105"
                      : "bg-[#cb4a33] border-4 border-red-300 scale-105"
                  }`}
                  onClick={handleImpulseTap}
                >
                  {impulseState === "waiting" && (
                    <>
                      <PauseCircle className="w-10 h-10 mb-1" />
                      <span>WAIT...</span>
                    </>
                  )}
                  {impulseState === "go" && (
                    <>
                      <Zap className="w-10 h-10 mb-1 animate-bounce" />
                      <span>TAP NOW!</span>
                    </>
                  )}
                  {impulseState === "stopped" && (
                    <>
                      <Shield className="w-10 h-10 mb-1" />
                      <span>STOP!</span>
                    </>
                  )}
                </div>

                <div className="max-w-xs mx-auto">
                  <button
                    type="button"
                    onClick={handleImpulseTap}
                    className={`w-full py-4 rounded-2xl text-white font-bold text-base shadow-md transition ${
                      impulseState === "go"
                        ? "bg-[#5c52e8] hover:bg-[#483fd4] ring-4 ring-[#5c52e8]/30 animate-pulse"
                        : "bg-[#111827] hover:bg-[#24233a]"
                    }`}
                  >
                    {impulseState === "go" ? "TAP HERE NOW!" : "Tap Response Area"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* LEVEL COMPLETE OR GAME COMPLETE MODAL */}
        {(phase === "levelComplete" || phase === "gameComplete") && (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={50}
            levelEmoji={levelEmoji}
            score={calculatedScore}
            accuracy={Math.round((correctHits / TOTAL_TRIALS) * 100)}
            performanceText={
              commissionErrors === 0
                ? "Perfect impulse control and sustained attention across all trials!"
                : "Good effort! Regular practice improves reaction inhibition and cognitive flexibility."
            }
            condition="adhd"
            metrics={resultMetrics}
            saveStatus={saveStatus}
            onNextLevel={handleNextLevel}
            onPlayAgain={handlePlayAgain}
            onFinish={handleFinishSave}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
