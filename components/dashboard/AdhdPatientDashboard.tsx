"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Zap,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Sparkles,
  Flame,
  Brain,
  ListTodo,
  FileEdit,
  Clock,
  Volume2,
  Gamepad2,
  Award,
} from "lucide-react";

interface MicroTask {
  id: string;
  text: string;
  completed: boolean;
}

interface Props {
  patientName?: string;
  onLaunchGame?: (gameName: string) => void;
  onSignOut?: () => void;
  showBanner?: boolean;
}

export function AdhdPatientDashboard({
  patientName = "Alex",
  onLaunchGame,
  onSignOut,
  showBanner = true,
}: Props) {
  // Focus Timer (Pomodoro) State
  const FOCUS_SECONDS = 25 * 60;
  const BREAK_SECONDS = 5 * 60;
  const [timerMode, setTimerMode] = useState<"focus" | "break">("focus");
  const [timeLeft, setTimeLeft] = useState(FOCUS_SECONDS);
  const [isRunning, setIsRunning] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(3);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setIsRunning(false);
            if (timerMode === "focus") {
              setCompletedSessions((s) => s + 1);
              setTimerMode("break");
              return BREAK_SECONDS;
            } else {
              setTimerMode("focus");
              return FOCUS_SECONDS;
            }
          }
          return prev - 1;
        });
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, timerMode]);

  const toggleTimer = () => setIsRunning(!isRunning);

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(timerMode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS);
  };

  const switchMode = (mode: "focus" | "break") => {
    setIsRunning(false);
    setTimerMode(mode);
    setTimeLeft(mode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS);
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  // Executive Function Task Breakdown State
  const [taskInput, setTaskInput] = useState("");
  const [tasks, setTasks] = useState<MicroTask[]>([
    { id: "1", text: "Open workspace & clear desk items", completed: true },
    { id: "2", text: "Read section 1 and highlight key terms (10 min)", completed: true },
    { id: "3", text: "Summarize 3 bullet points into notes", completed: false },
    { id: "4", text: "Do a 5-minute cognitive impulse game", completed: false },
  ]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskInput.trim()) return;
    setTasks([
      ...tasks,
      { id: Date.now().toString(), text: taskInput.trim(), completed: false },
    ]);
    setTaskInput("");
  };

  const toggleTask = (id: string) => {
    setTasks(
      tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter((t) => t.id !== id));
  };

  // Quick Distraction Parking Lot (Brain Dump)
  const [distractions, setDistractions] = useState<string[]>([
    "Remember to buy coffee beans",
    "Look up that documentary about deep sea biology",
  ]);
  const [distractionInput, setDistractionInput] = useState("");

  const handleAddDistraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!distractionInput.trim()) return;
    setDistractions([distractionInput.trim(), ...distractions]);
    setDistractionInput("");
  };

  const removeDistraction = (idx: number) => {
    setDistractions(distractions.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 w-full">
      {/* Welcome Banner (when standalone) or Section Head (when embedded on overview page) */}
      {showBanner ? (
        <div className="bg-[radial-gradient(circle_at_90%_20%,rgba(112,99,246,0.54),transparent_33%),linear-gradient(135deg,#101728,#191930_75%)] border border-[#25233c] text-white p-6 sm:p-8 rounded-3xl shadow-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ebe9ff] text-[#5c52e8] text-xs font-bold uppercase tracking-wider mb-2">
                <Zap className="w-3.5 h-3.5" />
                ADHD Focus &amp; Executive Workspace
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold font-['Instrument_Serif',Georgia,serif]">
                Welcome back, {patientName}
              </h1>
              <p className="text-sm text-slate-300 mt-1 max-w-xl">
                Break tasks into micro-steps, build your dopamine streak with focused sprints, and train impulse control.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-[#fde68a] text-sm font-bold">
                <Flame className="w-5 h-5 text-[#f59e0b] fill-[#f59e0b]" />
                <span>5 Day Streak</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-[#ebe9ff] text-sm font-bold">
                <Award className="w-5 h-5 text-[#a594fd]" />
                <span>{completedSessions * 25} Focus Mins</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#ded9d0] pb-4">
          <div>
            <p className="eyebrow text-[#5c52e8] text-xs font-bold uppercase tracking-wider">
              Focus &amp; Executive Tools
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold font-['Instrument_Serif',Georgia,serif] text-[#111827] mt-1">
              Focus Sprint &amp; Executive Organizer
            </h2>
          </div>
          <p className="text-xs text-[#666778]">
            Work in structured 25-minute sprints and break complex tasks into actionable micro-steps.
          </p>
        </div>
      )}

      {/* Main Grid: Focus Timer + Executive Function Organizer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Focus Sprint Timer */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-6 md:p-8 text-center shadow-sm">
            {/* Mode Switcher */}
            <div className="inline-flex p-1 rounded-2xl bg-[#f8f6f0] border border-[#ded9d0] mb-6">
              <button
                type="button"
                onClick={() => switchMode("focus")}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  timerMode === "focus"
                    ? "bg-[#111827] text-white shadow-sm"
                    : "text-[#666778] hover:text-[#111827]"
                }`}
              >
                Focus Sprint (25m)
              </button>
              <button
                type="button"
                onClick={() => switchMode("break")}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  timerMode === "break"
                    ? "bg-[#5c52e8] text-white shadow-sm"
                    : "text-[#666778] hover:text-[#111827]"
                }`}
              >
                Micro Break (5m)
              </button>
            </div>

            {/* Huge Clock */}
            <div className="py-4">
              <div className="text-6xl sm:text-7xl font-mono font-bold tracking-tight text-[#111827]">
                {formattedTime}
              </div>
              <div className="text-xs uppercase font-bold tracking-wider text-[#666778] mt-2">
                {timerMode === "focus" ? "🎯 Single-task focus block" : "☕ Stand up & stretch"}
              </div>
            </div>

            {/* Timer Controls */}
            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={toggleTimer}
                className={`px-8 py-3.5 rounded-2xl font-bold text-sm text-white flex items-center gap-2 shadow-md transition-all ${
                  isRunning
                    ? "bg-[#92400e] hover:bg-[#78350f]"
                    : "bg-[#111827] hover:bg-[#24233a]"
                }`}
              >
                {isRunning ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-white" />
                    <span>Start Focus</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={resetTimer}
                className="p-3.5 rounded-2xl border border-[#ded9d0] bg-[#f8f6f0] hover:bg-[#ebe9ff]/40 text-[#666778] hover:text-[#111827] transition-colors"
                aria-label="Reset timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {/* Completed sessions today */}
            <div className="mt-8 pt-4 border-t border-[#ded9d0] flex items-center justify-between text-xs text-[#666778]">
              <span>Completed blocks today:</span>
              <span className="font-bold text-[#111827]">{completedSessions} cycles ({(completedSessions * 25)} mins)</span>
            </div>
          </div>

          {/* Attention & Cognitive Training Launchpad */}
          <div className="bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-6 shadow-sm">
            <h2 className="font-bold text-base text-[#111827] flex items-center gap-2 mb-3 font-['Instrument_Serif',Georgia,serif] text-xl">
              <Gamepad2 className="w-5 h-5 text-[#5c52e8]" />
              ADHD Cognitive &amp; Impulse Games
            </h2>
            <p className="text-xs text-[#666778] mb-4">
              Condition-specific games scientifically tuned for reaction speed, impulse suppression, and working memory.
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { name: "Go No-Go", desc: "Impulse inhibition & stop response" },
                { name: "Continuous Focus", desc: "Sustained vigilance stream" },
                { name: "Target Hunt", desc: "Visual search in clutter" },
                { name: "Distractor Challenge", desc: "Interference filtering" },
                { name: "Sequence Recall", desc: "Working memory digit span" },
                { name: "Rule Switch", desc: "Cognitive flexibility" },
                { name: "Task Planner", desc: "Executive prioritization" },
                { name: "Rapid Match", desc: "Processing speed" },
              ].map((game) => (
                <button
                  key={game.name}
                  type="button"
                  onClick={() => onLaunchGame && onLaunchGame(game.name)}
                  className="p-3 rounded-2xl bg-[#f8f6f0] hover:bg-[#ebe9ff]/50 border border-[#ded9d0] hover:border-[#5c52e8] text-left transition-all group"
                >
                  <div className="font-bold text-xs text-[#111827] group-hover:text-[#5c52e8]">
                    {game.name}
                  </div>
                  <div className="text-[11px] text-[#666778] mt-0.5">{game.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Executive Function Organizer & Brain Dump */}
        <div className="lg:col-span-7 space-y-6">
          {/* Executive Function Task Breakdown */}
          <div className="bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-6 md:p-8 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-[#111827] flex items-center gap-2 font-['Instrument_Serif',Georgia,serif]">
                  <ListTodo className="w-5 h-5 text-[#5c52e8]" />
                  Executive Function Micro-Steps
                </h2>
                <p className="text-xs text-[#666778] mt-0.5">
                  Defeat task paralysis by breaking overwhelming projects into 5-minute micro-actions.
                </p>
              </div>
            </div>

            {/* Input Form */}
            <form onSubmit={handleAddTask} className="flex gap-2 mb-4">
              <input
                type="text"
                placeholder="Enter a small next step (e.g. 'Open laptop and review email 1')…"
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-[#ded9d0] text-sm text-[#111827] bg-[#f8f6f0] focus:outline-none focus:border-[#5c52e8]"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#111827] hover:bg-[#24233a] text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add Step</span>
              </button>
            </form>

            {/* Tasks List */}
            <div className="space-y-2">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                    task.completed
                      ? "bg-[#f8f6f0]/60 border-[#ded9d0] opacity-60"
                      : "bg-[#f8f6f0] border-[#ded9d0] hover:border-[#5c52e8]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    className="flex items-center gap-3 text-left flex-1"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-[#0d6f65] fill-[#eff8f4] shrink-0" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#666778] shrink-0" />
                    )}
                    <span
                      className={`text-sm ${
                        task.completed ? "line-through text-[#666778]" : "font-medium text-[#111827]"
                      }`}
                    >
                      {task.text}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteTask(task.id)}
                    className="text-[#666778] hover:text-rose-600 p-1 rounded-lg"
                    aria-label="Delete task"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Distraction Parking Lot (Brain Dump) */}
          <div className="bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-base text-[#111827] flex items-center gap-2 font-['Instrument_Serif',Georgia,serif] text-xl">
                <FileEdit className="w-5 h-5 text-[#5c52e8]" />
                Distraction Parking Lot (Brain Dump)
              </h2>
              <span className="text-xs text-[#666778]">Keep focus clear</span>
            </div>
            <p className="text-xs text-[#666778] mb-4">
              Got a sudden urge to look something up? Park it here now so your brain can relax and return to your focus sprint.
            </p>

            <form onSubmit={handleAddDistraction} className="flex gap-2 mb-3">
              <input
                type="text"
                placeholder="Park a distracting idea or chore for later…"
                value={distractionInput}
                onChange={(e) => setDistractionInput(e.target.value)}
                className="flex-1 px-3.5 py-2 rounded-xl border border-[#ded9d0] bg-[#f8f6f0] text-xs text-[#111827] focus:outline-none focus:border-[#5c52e8]"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-[#111827] hover:bg-[#24233a] text-white font-bold text-xs transition-colors"
              >
                Park Thought
              </button>
            </form>

            <div className="space-y-1.5">
              {distractions.map((item, idx) => (
                <div
                  key={idx}
                  className="px-3 py-2 bg-[#f8f6f0] rounded-xl border border-[#ded9d0] text-xs text-[#24233a] flex items-center justify-between"
                >
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => removeDistraction(idx)}
                    className="text-[#666778] hover:text-[#0d6f65] text-[11px] font-semibold"
                  >
                    Done
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
