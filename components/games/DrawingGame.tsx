"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Dialog, DialogContent } from "../ui/dialog";
import { RotateCcw, Check, Eye, EyeOff, ArrowRight } from "lucide-react";
import { GameHeader } from "./common/GameHeader";
import { GameCompletionModal, MetricItem } from "./common/GameCompletionModal";

type Props = {
  level: number;
  close: () => void;
  save: (score: number, duration: number, raw?: Record<string, unknown>, shouldClose?: boolean) => Promise<void>;
  language: string;
  t: Record<string, string>;
};

const FIGURE_POOLS: Record<number, Array<{ name: string; symbol: string; instruction: string }>> = {
  1: [
    { name: "Circle", symbol: "⭕", instruction: "Draw a simple round circle" },
    { name: "Square", symbol: "🔲", instruction: "Draw a four-sided square" },
    { name: "Triangle", symbol: "🔺", instruction: "Draw a three-sided triangle" },
    { name: "Plus Cross", symbol: "➕", instruction: "Draw a cross with two intersecting lines" },
    { name: "Five-Point Star", symbol: "⭐", instruction: "Draw a five-pointed star" },
  ],
  2: [
    { name: "Warm Sun", symbol: "☀️", instruction: "Draw a round sun with radiating rays" },
    { name: "Cup of Tea", symbol: "☕", instruction: "Draw a warm teacup with a curved handle" },
    { name: "Garden Tree", symbol: "🌳", instruction: "Draw a tree with trunk and leafy crown" },
    { name: "Temple Bell", symbol: "🔔", instruction: "Draw a gentle bell with a flared bottom" },
    { name: "Fresh Apple", symbol: "🍎", instruction: "Draw a round apple with a stem on top" },
  ],
  3: [
    { name: "Village House", symbol: "🏠", instruction: "Draw a house with triangular roof and door" },
    { name: "Wall Clock", symbol: "🕒", instruction: "Draw a round clock face with two hands" },
    { name: "Sunflower", symbol: "🌻", instruction: "Draw a flower with center and petals" },
    { name: "Passenger Bus", symbol: "🚌", instruction: "Draw a rectangular bus with windows and wheels" },
    { name: "Rain Umbrella", symbol: "☂️", instruction: "Draw an opened umbrella with curved handle" },
  ],
  4: [
    { name: "Diamond Pattern", symbol: "💠", instruction: "Draw an interlocking geometric diamond shape" },
    { name: "Royal Crown", symbol: "👑", instruction: "Draw a crown with pointed peaks" },
    { name: "Butterfly", symbol: "🦋", instruction: "Draw a symmetrical butterfly with two wings" },
    { name: "Two-Wheeler Bicycle", symbol: "🚲", instruction: "Draw a bicycle with two wheels and frame" },
    { name: "Old Key", symbol: "🗝️", instruction: "Draw a long key with loop and notched teeth" },
  ],
  5: [
    { name: "Ancient Palace", symbol: "🏰", instruction: "Draw a castle wall with towers and gateway" },
    { name: "Peacock", symbol: "🦚", instruction: "Draw a peacock with crested head and wide tail" },
    { name: "Steam Engine", symbol: "🚂", instruction: "Draw a classic train with chimney and wheels" },
    { name: "Sailboat on Waves", symbol: "⛵", instruction: "Draw a boat hull with triangular sail above" },
    { name: "Classical Sitar", symbol: "🎻", instruction: "Draw a stringed instrument with neck and body" },
  ],
};

export function DrawingGame({ level: initialLevel, close, save, language, t }: Props) {
  const [currentLevel, setCurrentLevel] = useState(initialLevel || 1);
  const TOTAL_TASKS = 5;
  const isAdvanced = currentLevel >= 4;

  const [round, setRound] = useState(0);
  const [showReference, setShowReference] = useState(true);
  const [strokeCount, setStrokeCount] = useState(0);
  const [pointCount, setPointCount] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [phase, setPhase] = useState<"drawing" | "levelComplete" | "gameComplete">("drawing");
  const [startedAt, setStartedAt] = useState(Date.now());
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [calculatedScore, setCalculatedScore] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  const sessionFigures = FIGURE_POOLS[currentLevel] || FIGURE_POOLS[1];
  const currentShape = sessionFigures[round % sessionFigures.length];

  useEffect(() => {
    setShowReference(true);
    if (isAdvanced) {
      const timer = setTimeout(() => setShowReference(false), 4500);
      return () => clearTimeout(timer);
    }
  }, [round, isAdvanced]);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setStrokeCount(0);
    setPointCount(0);
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    isDrawingRef.current = true;
    setStrokeCount((s) => s + 1);

    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#111827";
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
    setPointCount((p) => p + 1);
  };

  const stopDrawing = () => {
    isDrawingRef.current = false;
  };

  const finishLevel = useCallback(
    async (finalScores: number[]) => {
      const avg = Math.round(finalScores.reduce((a, b) => a + b, 0) / finalScores.length);
      const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      setCalculatedScore(avg);
      setSaveStatus("saving");

      try {
        await save(
          avg,
          durationSeconds,
          {
            level: currentLevel,
            similarityScore: avg / 100,
            tasksCompleted: TOTAL_TASKS,
            isAdvanced,
          },
          false // Keep modal open!
        );
        setSaveStatus("saved");
      } catch (err) {
        console.error("Failed to save Drawing level:", err);
        setSaveStatus("error");
      }

      if (currentLevel >= 5) {
        setPhase("gameComplete");
      } else {
        setPhase("levelComplete");
      }
    },
    [startedAt, currentLevel, isAdvanced, save]
  );

  const handleSubmitDrawing = () => {
    let structuralScore = 70;
    if (pointCount > 20) structuralScore += 15;
    if (strokeCount >= 1 && strokeCount <= 15) structuralScore += 15;
    const roundScore = Math.min(100, Math.max(50, structuralScore));

    const nextScores = [...scores, roundScore];
    setScores(nextScores);

    if (round >= TOTAL_TASKS - 1) {
      void finishLevel(nextScores);
    } else {
      setRound((r) => r + 1);
      clearCanvas();
    }
  };

  const handleSkipShape = () => {
    const nextScores = [...scores, 50];
    setScores(nextScores);

    if (round >= TOTAL_TASKS - 1) {
      void finishLevel(nextScores);
    } else {
      setRound((r) => r + 1);
      clearCanvas();
    }
  };

  const resetToLevel = (lvl: number) => {
    const clamped = Math.max(1, Math.min(5, lvl));
    setCurrentLevel(clamped);
    setRound(0);
    setScores([]);
    setStartedAt(Date.now());
    setSaveStatus("idle");
    setPhase("drawing");
    clearCanvas();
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
    { label: "Shapes Replicated", value: `${scores.length}/${TOTAL_TASKS}`, color: "success" },
    { label: "Visuospatial Score", value: `${calculatedScore}%`, color: "accent" },
    { label: "Motor Accuracy", value: isAdvanced ? "High Focus" : "Guided", color: "default" },
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title="Copy The Drawing"
          icon="✏️"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={round}
          totalQuestions={TOTAL_TASKS}
          phase={phase}
          onSelectLevel={resetToLevel}
          onExit={close}
          customSubtitle={`Visuospatial & Motor Replication · Level ${currentLevel}`}
        />

        {phase === "drawing" ? (
          <div className="space-y-3 py-1">
            {/* Target Display */}
            <div className="p-3.5 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-white border-2 border-[#ded9d0] flex items-center justify-center text-3xl shadow-xs shrink-0 select-none">
                  {showReference ? currentShape?.symbol : "❓"}
                </div>
                <div className="text-left">
                  <div className="text-sm font-bold text-[#111827]">{currentShape?.name}</div>
                  <div className="text-xs text-[#666778]">{currentShape?.instruction}</div>
                  {isAdvanced && !showReference && (
                    <div className="text-[10px] font-bold text-[#b45309] mt-0.5">
                      Visual memory mode: Target hidden
                    </div>
                  )}
                </div>
              </div>

              {isAdvanced && (
                <button
                  type="button"
                  onClick={() => setShowReference(!showReference)}
                  className="p-2 rounded-xl bg-white border border-[#ded9d0] text-[#666778] hover:text-[#111827] transition shrink-0"
                  aria-label={showReference ? "Hide shape" : "Peek shape"}
                >
                  {showReference ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              )}
            </div>

            {/* Drawing Canvas */}
            <div className="relative border-2 border-[#ded9d0] rounded-2xl bg-white overflow-hidden shadow-inner touch-none">
              <canvas
                ref={canvasRef}
                width={360}
                height={230}
                className="w-full h-[230px] cursor-crosshair block"
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
              />
              {strokeCount === 0 && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-xs text-[#666778]/60 font-medium">
                  Draw the shape here with finger or mouse
                </div>
              )}
            </div>

            {/* Action Bar */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={clearCanvas}
                className="py-3 px-3 rounded-2xl border-2 border-[#ded9d0] bg-[#f8f6f0] hover:bg-[#ece8df] text-xs font-bold text-[#111827] transition flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Clear
              </button>
              <button
                type="button"
                onClick={handleSubmitDrawing}
                disabled={strokeCount === 0}
                className="flex-1 py-3 px-4 rounded-2xl bg-[#5c52e8] hover:bg-[#483fd4] active:bg-[#3d33b8] disabled:opacity-40 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-1.5 active:scale-98"
              >
                <span>Done Drawing</span>
                <Check className="w-4 h-4" />
              </button>
            </div>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={handleSkipShape}
                className="text-xs text-[#666778] hover:text-[#111827] underline transition"
              >
                Skip this shape &rarr;
              </button>
            </div>
          </div>
        ) : (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={calculatedScore}
            accuracy={calculatedScore}
            performanceText="Outstanding visuospatial control and fine-motor replication!"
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
