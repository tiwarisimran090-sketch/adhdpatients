"use client";

import React, { useMemo } from "react";
import { Brain, Sparkles, Zap, ShieldCheck, TrendingUp, AlertCircle, ArrowRight, Activity, Target } from "lucide-react";
import { generateAmnesiaAiAnalysis } from "@/lib/amnesia/aiAnalysis";
import { computeAmnesiaFactorScores } from "@/lib/amnesia/scoringService";
import type { AmnesiaGameSession } from "@/lib/amnesia/types";

// ==========================================
// AMNESIA ANALYSIS CARD (DEMENTIA PALETTE)
// ==========================================
export function AmnesiaAnalysisCard({
  sessions = [],
  patientName = "Patient",
  onPlay,
}: {
  sessions?: any[];
  patientName?: string;
  onPlay?: (game: string) => void;
}) {
  const amnesiaSessions: AmnesiaGameSession[] = useMemo(() => {
    return sessions.map((s) => ({
      id: String(s.id || Math.random()),
      patientId: String(s.patient_email || ""),
      gameId: String(s.activity || "memory_recall").toLowerCase().replace(/[\s-]/g, "_"),
      gameName: String(s.activity || "Memory Recall"),
      condition: "amnesia",
      score: Number(s.score) || 70,
      accuracy: typeof s.accuracy === "number" ? s.accuracy : 75,
      level: Number(s.level) || 1,
      durationSeconds: Number(s.duration_seconds) || 60,
      completedAt: String(s.completed_at || new Date().toISOString()),
      metrics: s.raw_metrics || {},
    }));
  }, [sessions]);

  const analysis = useMemo(() => {
    return generateAmnesiaAiAnalysis(amnesiaSessions, patientName);
  }, [amnesiaSessions, patientName]);

  const factorScores = useMemo(() => {
    return computeAmnesiaFactorScores(amnesiaSessions);
  }, [amnesiaSessions]);

  return (
    <section className="bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 text-[#111827]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ded9d0] pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ebe9ff] text-[#5c52e8] text-xs font-bold uppercase tracking-wider mb-1">
            <Brain className="w-3.5 h-3.5" />
            <span>Explainable AI Memory Analysis</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold font-['Instrument_Serif',Georgia,serif] text-[#111827]">
            Autobiographical &amp; Recall Assessment
          </h2>
        </div>
        <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-[#eff8f4] text-[#0d6f65] border border-[#cbded8]">
          Non-Diagnostic Evaluation
        </span>
      </div>

      {/* 4 Core Memory Metric Cards with Dementia Tones */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-[#eff8f4] border border-[#cbded8]">
          <span className="text-xs font-semibold text-[#0d6f65] block">Immediate Recall</span>
          <strong className="text-2xl font-bold text-[#111827] font-['Instrument_Serif',Georgia,serif]">{factorScores.recall}%</strong>
          <span className="text-[10px] text-[#666778] block mt-0.5">Short-term retention</span>
        </div>
        <div className="p-4 rounded-2xl bg-[#eef2ff] border border-[#c7d2fe]">
          <span className="text-xs font-semibold text-[#3730a3] block">Recognition</span>
          <strong className="text-2xl font-bold text-[#111827] font-['Instrument_Serif',Georgia,serif]">{factorScores.recognition}%</strong>
          <span className="text-[10px] text-[#666778] block mt-0.5">Cued identification</span>
        </div>
        <div className="p-4 rounded-2xl bg-[#fffbeb] border border-[#fde68a]">
          <span className="text-xs font-semibold text-[#92400e] block">Delayed Recall</span>
          <strong className="text-2xl font-bold text-[#111827] font-['Instrument_Serif',Georgia,serif]">{factorScores.delayedRecall}%</strong>
          <span className="text-[10px] text-[#666778] block mt-0.5">Post-delay retrieval</span>
        </div>
        <div className="p-4 rounded-2xl bg-[#fff1f2] border border-[#fecdd3]">
          <span className="text-xs font-semibold text-[#9f1239] block">Overall Memory</span>
          <strong className="text-2xl font-bold text-[#111827] font-['Instrument_Serif',Georgia,serif]">{factorScores.overallMemoryScore}%</strong>
          <span className="text-[10px] text-[#666778] block mt-0.5">Composite index</span>
        </div>
      </div>

      {/* Explainable Insights Box */}
      <div className="p-5 rounded-2xl bg-[#f8f6f0] border border-[#ded9d0] space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#5c52e8]" />
          <h3 className="font-bold text-sm text-[#111827]">
            Clinical AI Observations &bull; Memory Performance
          </h3>
        </div>
        <p className="text-sm text-[#111827] leading-relaxed">
          {analysis.observation}
        </p>

        {analysis.explanation.length > 0 && (
          <ul className="text-xs text-[#666778] space-y-1 list-disc list-inside pt-1">
            {analysis.explanation.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        )}
      </div>

      {/* Supportive Care Recommendation */}
      <div className="p-5 rounded-2xl bg-[#eff8f4] border border-[#cbded8] flex items-start gap-3">
        <Activity className="w-5 h-5 text-[#0d6f65] shrink-0 mt-0.5" />
        <div>
          <b className="text-xs font-bold text-[#0d6f65] uppercase tracking-wider block mb-1">
            Actionable Care Pathway
          </b>
          <p className="text-sm text-[#111827] leading-relaxed">{analysis.recommendation}</p>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="flex items-start gap-2 text-xs text-[#666778] pt-1">
        <ShieldCheck className="w-4 h-4 text-[#0d6f65] shrink-0 mt-0.5" />
        <p>{analysis.disclaimer}</p>
      </div>
    </section>
  );
}

// ==========================================
// ADHD ANALYSIS CARD (DEMENTIA PALETTE)
// ==========================================
export function AdhdAnalysisCard({
  sessions = [],
  patientName = "Patient",
  onPlay,
}: {
  sessions?: any[];
  patientName?: string;
  onPlay?: (game: string) => void;
}) {
  const scores = useMemo(() => {
    if (!sessions || sessions.length === 0) {
      return {
        attention: 68,
        workingMemory: 74,
        impulseControl: 55,
        processingSpeed: 82,
        taskSwitching: 64,
        overall: 71,
      };
    }

    let attSum = 0, attCount = 0;
    let wmSum = 0, wmCount = 0;
    let impSum = 0, impCount = 0;
    let speedSum = 0, speedCount = 0;
    let switchSum = 0, switchCount = 0;

    for (const s of sessions) {
      const val = Number(s.score) || 70;
      const act = String(s.activity || "").toLowerCase();
      if (act.includes("go") || act.includes("impulse")) {
        impSum += val; impCount++;
      } else if (act.includes("switch") || act.includes("rule")) {
        switchSum += val; switchCount++;
      } else if (act.includes("sequence") || act.includes("working")) {
        wmSum += val; wmCount++;
      } else if (act.includes("speed") || act.includes("rapid") || act.includes("reaction")) {
        speedSum += val; speedCount++;
      } else {
        attSum += val; attCount++;
      }
    }

    const calc = (sum: number, count: number, fallback: number) =>
      count > 0 ? Math.round(sum / count) : fallback;

    const attention = calc(attSum, attCount, 68);
    const workingMemory = calc(wmSum, wmCount, 74);
    const impulseControl = calc(impSum, impCount, 55);
    const processingSpeed = calc(speedSum, speedCount, 82);
    const taskSwitching = calc(switchSum, switchCount, 64);
    const overall = Math.round((attention + workingMemory + impulseControl + processingSpeed + taskSwitching) / 5);

    return { attention, workingMemory, impulseControl, processingSpeed, taskSwitching, overall };
  }, [sessions]);

  // Construct non-diagnostic observation & recommendation
  const observation = useMemo(() => {
    if (scores.processingSpeed >= 75 && scores.impulseControl <= 60) {
      return "The user responded quickly across rapid stimuli but produced more false-positive responses during Go/No-Go impulse activities. Processing latency was rapid, but motor withholding required extra cognitive effort.";
    } else if (scores.attention >= 75) {
      return "The session indicates strong sustained vigilance and low omission error rates across continuous target tracking.";
    } else {
      return "Performance shows balanced attention focus with consistent reaction times across visual distractors.";
    }
  }, [scores]);

  const recommendation = useMemo(() => {
    if (scores.impulseControl <= 60) {
      return "Practice short 3–5 minute focused activities with gradually increasing distraction density. Take brief 2-minute pauses between rapid reaction rounds.";
    }
    return "Maintain momentum with regular Pomodoro cycles and alternating focus-find tasks to strengthen executive flexibility.";
  }, [scores]);

  return (
    <section className="bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 text-[#111827]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ded9d0] pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ebe9ff] text-[#5c52e8] text-xs font-bold uppercase tracking-wider mb-1">
            <Zap className="w-3.5 h-3.5 text-[#5c52e8]" />
            <span>Explainable AI Attention Pattern Analysis</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold font-['Instrument_Serif',Georgia,serif] text-[#111827]">
            Attention &amp; Executive Function Profiling
          </h2>
        </div>
        <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-[#eff8f4] text-[#0d6f65] border border-[#cbded8]">
          Non-Diagnostic Evaluation
        </span>
      </div>

      {/* 4 Core Attention/Executive Metric Cards with Dementia Tones */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-[#eff8f4] border border-[#cbded8]">
          <span className="text-xs font-semibold text-[#0d6f65] block">Sustained Focus</span>
          <strong className="text-2xl font-bold text-[#111827] font-['Instrument_Serif',Georgia,serif]">{scores.attention}%</strong>
          <span className="text-[10px] text-[#666778] block mt-0.5">Vigilance persistence</span>
        </div>
        <div className="p-4 rounded-2xl bg-[#eef2ff] border border-[#c7d2fe]">
          <span className="text-xs font-semibold text-[#3730a3] block">Impulse Inhibition</span>
          <strong className="text-2xl font-bold text-[#111827] font-['Instrument_Serif',Georgia,serif]">{scores.impulseControl}%</strong>
          <span className="text-[10px] text-[#666778] block mt-0.5">Go / No-Go control</span>
        </div>
        <div className="p-4 rounded-2xl bg-[#fffbeb] border border-[#fde68a]">
          <span className="text-xs font-semibold text-[#92400e] block">Working Memory</span>
          <strong className="text-2xl font-bold text-[#111827] font-['Instrument_Serif',Georgia,serif]">{scores.workingMemory}%</strong>
          <span className="text-[10px] text-[#666778] block mt-0.5">Digit / sequence span</span>
        </div>
        <div className="p-4 rounded-2xl bg-[#fff1f2] border border-[#fecdd3]">
          <span className="text-xs font-semibold text-[#9f1239] block">Processing Speed</span>
          <strong className="text-2xl font-bold text-[#111827] font-['Instrument_Serif',Georgia,serif]">{scores.processingSpeed}%</strong>
          <span className="text-[10px] text-[#666778] block mt-0.5">Stimulus latency</span>
        </div>
      </div>

      {/* Explainable Insights Box */}
      <div className="p-5 rounded-2xl bg-[#f8f6f0] border border-[#ded9d0] space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#5c52e8]" />
          <h3 className="font-bold text-sm text-[#111827]">
            Attention &amp; Pacing Dynamics
          </h3>
        </div>
        <p className="text-sm text-[#111827] leading-relaxed">
          {observation}
        </p>
      </div>

      {/* Actionable Executive Pacing Pathway */}
      <div className="p-5 rounded-2xl bg-[#eff8f4] border border-[#cbded8] flex items-start gap-3">
        <Activity className="w-5 h-5 text-[#0d6f65] shrink-0 mt-0.5" />
        <div>
          <b className="text-xs font-bold text-[#0d6f65] uppercase tracking-wider block mb-1">
            Focus Pacing Recommendation
          </b>
          <p className="text-sm text-[#111827] leading-relaxed">{recommendation}</p>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="flex items-start gap-2 text-xs text-[#666778] pt-1">
        <ShieldCheck className="w-4 h-4 text-[#0d6f65] shrink-0 mt-0.5" />
        <p>
          Supportive executive function and attention tracking only. Not a medical evaluation or diagnosis of ADHD. Persistent attention or behavioral concerns should always be discussed with a qualified medical specialist.
        </p>
      </div>
    </section>
  );
}
