"use client";

import React from "react";
import { AlertCircle } from "lucide-react";

type Props = {
  open: boolean;
  onConfirmExit: () => void;
  onCancel: () => void;
};

export function GameExitConfirmModal({ open, onConfirmExit, onCancel }: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-sm bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-6 shadow-2xl space-y-4 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#fff1f2] border border-[#fecdd3] text-[#cb4a33] flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h4 className="text-xl font-bold font-['Instrument_Serif',Georgia,serif] text-[#111827]">
          Exit Game?
        </h4>
        <p className="text-xs text-[#666778]">
          Your current level progress may not be saved. Completed levels are already recorded.
        </p>

        <div className="space-y-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="w-full py-3 px-4 rounded-xl bg-[#5c52e8] hover:bg-[#483fd4] text-white font-bold text-xs shadow-md transition"
          >
            Continue Playing
          </button>
          <button
            type="button"
            onClick={onConfirmExit}
            className="w-full py-2.5 px-4 rounded-xl border border-[#ded9d0] bg-[#f8f6f0] hover:bg-[#ece8df] text-xs font-bold text-[#666778] transition"
          >
            Exit to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
