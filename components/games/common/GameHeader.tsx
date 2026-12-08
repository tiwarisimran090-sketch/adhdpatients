"use client";

import React, { useState } from "react";
import { DialogHeader, DialogTitle, DialogDescription } from "../../ui/dialog";
import { Progress } from "../../ui/progress";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { GameExitConfirmModal } from "./GameExitConfirmModal";

type Props = {
  title: string;
  icon?: string;
  currentLevel: number;
  maxLevel?: number;
  questionIndex?: number;
  totalQuestions?: number;
  phase: string;
  onSelectLevel?: (lvl: number) => void;
  onExit: () => void;
  customSubtitle?: string;
  levelEmoji?: string;
};

export function GameHeader({
  title,
  icon,
  currentLevel,
  maxLevel = 50,
  questionIndex = 0,
  totalQuestions = 5,
  phase,
  onSelectLevel,
  onExit,
  customSubtitle,
  levelEmoji,
}: Props) {
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const isPlaying = phase !== "levelComplete" && phase !== "gameComplete" && phase !== "result";

  return (
    <>
      <DialogHeader className="text-left pb-3 border-b border-[#ded9d0]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Left: Back button + Title */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (isPlaying) {
                  setShowExitConfirm(true);
                } else {
                  onExit();
                }
              }}
              className="w-8 h-8 rounded-xl bg-[#f8f6f0] hover:bg-[#ece8df] border border-[#ded9d0] flex items-center justify-center text-[#111827] transition shrink-0 active:scale-95"
              aria-label="Exit Game"
              title="Exit Game"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div>
              <DialogTitle className="flex items-center gap-2 font-['Instrument_Serif',Georgia,serif] text-2xl font-bold text-[#111827]">
                {levelEmoji ? (
                  <span className="text-2xl">{levelEmoji}</span>
                ) : (
                  icon && <span>{icon}</span>
                )}
                <span>{title}</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-[#666778]">
                {customSubtitle ||
                  (!isPlaying
                    ? `Level ${currentLevel} of ${maxLevel} Summary`
                    : `Task ${Math.min(questionIndex + 1, totalQuestions)} of ${totalQuestions} · Level ${currentLevel}/${maxLevel}`)}
              </DialogDescription>
            </div>
          </div>

          {/* Right: Level Switcher */}
          {onSelectLevel && (
            <div className="flex items-center gap-1 self-start sm:self-center bg-[#f8f6f0] p-1 rounded-2xl border border-[#ded9d0]">
              {maxLevel <= 5 ? (
                <>
                  <span className="text-[10px] font-bold text-[#666778] uppercase px-1.5">Lvl</span>
                  {Array.from({ length: maxLevel }, (_, i) => i + 1).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onSelectLevel(lvl)}
                      className={`w-7 h-7 rounded-xl text-xs font-bold transition ${
                        currentLevel === lvl
                          ? "bg-[#5c52e8] text-white shadow-xs"
                          : "text-[#666778] hover:bg-[#ded9d0]/60"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </>
              ) : (
                <div className="flex items-center gap-1.5 px-2 py-0.5 text-xs font-bold text-[#111827]">
                  <button
                    type="button"
                    disabled={currentLevel <= 1}
                    onClick={() => onSelectLevel(Math.max(1, currentLevel - 1))}
                    className="w-6 h-6 rounded-lg hover:bg-[#ded9d0] flex items-center justify-center disabled:opacity-30 transition"
                    aria-label="Previous Level"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono text-xs">
                    Lvl {currentLevel}/{maxLevel}
                  </span>
                  <button
                    type="button"
                    disabled={currentLevel >= maxLevel}
                    onClick={() => onSelectLevel(Math.min(maxLevel, currentLevel + 1))}
                    className="w-6 h-6 rounded-lg hover:bg-[#ded9d0] flex items-center justify-center disabled:opacity-30 transition"
                    aria-label="Next Level"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Progress Bar (Visible during play) */}
        {isPlaying && totalQuestions > 0 && (
          <div className="pt-2">
            <Progress
              value={((questionIndex + 1) / totalQuestions) * 100}
              className="h-1.5 bg-[#ded9d0]"
            />
          </div>
        )}
      </DialogHeader>

      {/* Confirmation Modal */}
      <GameExitConfirmModal
        open={showExitConfirm}
        onCancel={() => setShowExitConfirm(false)}
        onConfirmExit={() => {
          setShowExitConfirm(false);
          onExit();
        }}
      />
    </>
  );
}
