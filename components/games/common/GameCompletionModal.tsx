"use client";

import React from "react";
import { Sparkles, Trophy, ArrowRight, RotateCcw, CheckCircle, AlertCircle, Loader2 } from "lucide-react";

export type MetricItem = {
  label: string;
  value: string | number;
  highlight?: boolean;
  color?: "default" | "success" | "warning" | "accent";
};

type Props = {
  level: number;
  maxLevel?: number;
  score: number;
  accuracy?: number;
  performanceText?: string;
  condition?: "dementia" | "adhd" | "amnesia";
  metrics?: MetricItem[];
  streak?: number;
  saveStatus?: "idle" | "saving" | "saved" | "error";
  onNextLevel: () => void;
  onPlayAgain: () => void;
  onFinish: () => void;
  onRetrySave?: () => void;
  levelEmoji?: string;
};

export function GameCompletionModal({
  level,
  maxLevel = 50,
  score,
  accuracy,
  performanceText,
  condition = "dementia",
  metrics = [],
  streak,
  saveStatus = "saved",
  onNextLevel,
  onPlayAgain,
  onFinish,
  onRetrySave,
  levelEmoji,
}: Props) {
  const isFinalLevel = level >= maxLevel;
  const isPassing = score >= 50;

  return (
    <div className="w-full text-center space-y-5 py-2 animate-in fade-in zoom-in-95 duration-200">
      {/* Icon Badge */}
      <div
        className={`w-16 h-16 rounded-3xl flex items-center justify-center mx-auto text-3xl shadow-sm border-2 ${
          isFinalLevel
            ? "bg-[#fffbeb] border-[#fde68a] text-[#b45309]"
            : "bg-[#ebe9ff] border-[#ded9d0] text-[#5c52e8]"
        }`}
      >
        {isFinalLevel ? (
          <Trophy className="w-8 h-8" />
        ) : levelEmoji ? (
          <span>{levelEmoji}</span>
        ) : (
          <Sparkles className="w-8 h-8" />
        )}
      </div>

      {/* Main Title */}
      <div>
        <h3 className="text-2xl sm:text-3xl font-bold font-['Instrument_Serif',Georgia,serif] text-[#111827]">
          {isFinalLevel
            ? `Level ${level} Complete — Mastery Achieved! 🎉`
            : `Level ${level} Complete! 🎉`}
        </h3>
        <p className="text-xs sm:text-sm text-[#666778] mt-1">
          {performanceText ||
            (isPassing
              ? "Outstanding effort! Cognitive markers well engaged."
              : "Completed! Consistent daily practice strengthens recall.")}
        </p>
      </div>

      {/* Score Highlight Card */}
      <div className="p-4 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl max-w-sm mx-auto shadow-xs">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#666778]">
          Level {level} of {maxLevel} Score
        </div>
        <div className="text-4xl sm:text-5xl font-extrabold text-[#5c52e8] font-['Instrument_Serif',Georgia,serif] my-1">
          {score}
          <span className="text-lg font-normal text-[#666778]">/100</span>
        </div>

        {accuracy !== undefined && (
          <div className="text-xs font-semibold text-[#0d6f65] mt-1">
            Accuracy: {Math.round(accuracy)}%
          </div>
        )}
      </div>

      {/* Metric Breakdown Cards */}
      {metrics.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-w-md mx-auto text-center">
          {metrics.map((m, idx) => (
            <div key={idx} className="p-2.5 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-xl">
              <div className="text-[10px] font-bold text-[#666778] uppercase truncate">{m.label}</div>
              <div
                className={`text-base font-black ${
                  m.color === "success"
                    ? "text-[#0d6f65]"
                    : m.color === "warning"
                    ? "text-[#cb4a33]"
                    : m.color === "accent"
                    ? "text-[#5c52e8]"
                    : "text-[#111827]"
                }`}
              >
                {m.value}
              </div>
            </div>
          ))}
          {streak !== undefined && streak > 0 && (
            <div className="p-2.5 bg-[#eff8f4] border-2 border-[#cbded8] rounded-xl col-span-2 sm:col-span-1">
              <div className="text-[10px] font-bold text-[#0d6f65] uppercase">Daily Streak</div>
              <div className="text-base font-black text-[#0d6f65]">{streak} 🔥</div>
            </div>
          )}
        </div>
      )}

      {/* Next Level Indicator Card (if not final) */}
      {!isFinalLevel && (
        <div className="p-3 bg-[#ebe9ff]/50 border border-[#ded9d0] rounded-2xl max-w-sm mx-auto flex items-center justify-between text-left">
          <div>
            <div className="text-[11px] font-bold text-[#5c52e8] uppercase">Next Up</div>
            <div className="text-sm font-bold text-[#111827]">Level {level + 1} of {maxLevel}</div>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white border border-[#ded9d0] text-[#5c52e8]">
            Difficulty: Increased
          </span>
        </div>
      )}

      {/* Save Status / Retry */}
      <div className="min-h-[20px] flex items-center justify-center text-xs">
        {saveStatus === "saving" && (
          <span className="flex items-center gap-1.5 text-[#666778]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5c52e8]" />
            Saving progress...
          </span>
        )}
        {saveStatus === "saved" && (
          <span className="flex items-center gap-1.5 text-[#0d6f65] font-semibold">
            <CheckCircle className="w-3.5 h-3.5 text-[#0d6f65]" />
            Progress saved to profile
          </span>
        )}
        {saveStatus === "error" && (
          <span className="flex items-center gap-2 text-[#cb4a33] font-semibold">
            <AlertCircle className="w-3.5 h-3.5" />
            Could not save progress.
            {onRetrySave && (
              <button
                type="button"
                onClick={onRetrySave}
                className="underline hover:text-[#9f1239] cursor-pointer"
              >
                Retry
              </button>
            )}
          </span>
        )}
      </div>

      {/* Action Buttons */}
      <div className="space-y-2 pt-1 max-w-sm mx-auto">
        {!isFinalLevel ? (
          <>
            <button
              type="button"
              onClick={onNextLevel}
              className="w-full py-4 px-6 rounded-2xl bg-[#5c52e8] hover:bg-[#483fd4] active:bg-[#3d33b8] text-white font-bold text-sm sm:text-base shadow-lg transition flex items-center justify-center gap-2 active:scale-98"
            >
              <span>Continue to Level {level + 1}</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onPlayAgain}
                className="flex-1 py-3 px-3 rounded-2xl border-2 border-[#ded9d0] bg-[#f8f6f0] hover:bg-[#ece8df] text-xs font-bold text-[#111827] transition flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay Level {level}</span>
              </button>
              <button
                type="button"
                onClick={onFinish}
                className="flex-1 py-3 px-3 rounded-2xl bg-[#111827] hover:bg-[#24233a] text-white font-bold text-xs shadow-md transition"
              >
                Save & Exit
              </button>
            </div>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onFinish}
              className="w-full py-4 px-6 rounded-2xl bg-[#111827] hover:bg-[#24233a] active:bg-[#000] text-white font-bold text-sm sm:text-base shadow-lg transition flex items-center justify-center gap-2 active:scale-98"
            >
              <span>Return to Activities</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onPlayAgain}
              className="w-full py-3 px-3 rounded-2xl border-2 border-[#ded9d0] bg-[#f8f6f0] hover:bg-[#ece8df] text-xs font-bold text-[#111827] transition flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Play Again from Level 1</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
