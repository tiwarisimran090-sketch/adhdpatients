"use client";

import React, { useState } from "react";
import {
  SCREENING_QUESTIONS,
  ANSWER_OPTIONS,
  calculateScreeningResult,
  CLINICAL_SCREENING_DISCLAIMER,
} from "@/lib/screening/screeningEngine";
import type { ConditionType, ScreeningResult } from "@/lib/types/condition";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";

interface ScreeningSurveyProps {
  onComplete: (condition: ConditionType, result: ScreeningResult) => void;
  onCancel: () => void;
}

export function ScreeningSurvey({ onComplete, onCancel }: ScreeningSurveyProps) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [result, setResult] = useState<ScreeningResult | null>(null);

  const totalQuestions = SCREENING_QUESTIONS.length;
  const currentQuestion = SCREENING_QUESTIONS[currentIndex];
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const currentAnswer = answers[currentQuestion?.id] ?? null;

  const handleSelectOption = (value: number) => {
    const updated = { ...answers, [currentQuestion.id]: value };
    setAnswers(updated);
    if (!isLastQuestion) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      const computed = calculateScreeningResult(updated);
      setResult(computed);
    }
  };

  const handleBack = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    } else {
      onCancel();
    }
  };

  const handleRestart = () => {
    setAnswers({});
    setCurrentIndex(0);
    setResult(null);
  };

  // If result is calculated, show result screen
  if (result) {
    const badgeColors: Record<ConditionType, { bg: string; text: string; icon: string }> = {
      adhd: { bg: "bg-indigo-100", text: "text-indigo-900", icon: "⚡" },
      amnesia: { bg: "bg-emerald-100", text: "text-emerald-900", icon: "🧠" },
      dementia: { bg: "bg-amber-100", text: "text-amber-900", icon: "🧠" },
    };
    const currentBadge = badgeColors[result.condition];

    return (
      <div className="w-full max-w-3xl mx-auto px-4 py-8 md:py-12 animate-in fade-in duration-300">
        <div className="bg-white border-2 border-[#ded9d0] rounded-3xl p-6 md:p-10 shadow-lg">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#f0ece3] pb-4 mb-6">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5c52e8]">
              <Sparkles className="w-4 h-4" />
              Screening Questionnaire Assessment
            </div>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#666778] hover:text-[#111827]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retake screening
            </button>
          </div>

          {/* Primary Condition Recommendation */}
          <div className="mb-6">
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold mb-3 ${currentBadge.bg} ${currentBadge.text}`}>
              <span className="text-sm">{currentBadge.icon}</span>
              Recommended Pathway: {result.condition.toUpperCase()}
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-[#111827] font-['Instrument_Serif',Georgia,serif] mb-3 leading-snug">
              {result.headline}
            </h2>
            <p className="text-sm md:text-base text-[#666778] leading-relaxed">
              {result.summary}
            </p>
          </div>

          {/* Symptom Score Distribution Breakdown */}
          <div className="bg-[#f8f6f0] border border-[#cbded8] rounded-2xl p-5 mb-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#111827] mb-3">
              Screening Symptom Distribution
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 bg-white rounded-xl border border-[#ded9d0]">
                <div className="text-xs text-[#666778] mb-1">Dementia Symptoms</div>
                <div className="text-xl font-bold text-amber-900">{result.breakdown.dementia}%</div>
                <div className="w-full bg-amber-100 h-1.5 rounded-full mt-2 overflow-hidden">
                  <div className="bg-amber-600 h-full rounded-full" style={{ width: `${result.breakdown.dementia}%` }} />
                </div>
              </div>
              <div className="p-3 bg-white rounded-xl border border-[#ded9d0]">
                <div className="text-xs text-[#666778] mb-1">Amnesia Symptoms</div>
                <div className="text-xl font-bold text-emerald-900">{result.breakdown.amnesia}%</div>
                <div className="w-full bg-emerald-100 h-1.5 rounded-full mt-2 overflow-hidden">
                  <div className="bg-emerald-600 h-full rounded-full" style={{ width: `${result.breakdown.amnesia}%` }} />
                </div>
              </div>
              <div className="p-3 bg-white rounded-xl border border-[#ded9d0]">
                <div className="text-xs text-[#666778] mb-1">ADHD Symptoms</div>
                <div className="text-xl font-bold text-indigo-900">{result.breakdown.adhd}%</div>
                <div className="w-full bg-indigo-100 h-1.5 rounded-full mt-2 overflow-hidden">
                  <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${result.breakdown.adhd}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Non-Diagnostic Disclaimer Box */}
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs md:text-sm leading-relaxed mb-8" role="alert">
            <ShieldAlert className="w-5 h-5 shrink-0 text-amber-700 mt-0.5" />
            <div>
              <strong className="font-semibold block mb-0.5">Medical Disclaimer:</strong>
              {result.disclaimer}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-center gap-3 justify-end pt-4 border-t border-[#f0ece3]">
            <button
              type="button"
              onClick={onCancel}
              className="w-full sm:w-auto px-5 py-3.5 rounded-xl border border-[#ded9d0] font-semibold text-sm text-[#111827] hover:bg-[#f8f6f0] transition-colors"
            >
              Choose a different condition
            </button>
            <button
              type="button"
              onClick={() => onComplete(result.condition, result)}
              className="btn-continue-pathway w-full sm:w-auto px-6 py-3.5 rounded-xl font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer transition-all"
              style={{
                backgroundColor: "#5c52e8",
                color: "#ffffff",
              }}
            >
              <span style={{ color: "#ffffff", fontWeight: 700 }}>
                Continue with {result.condition.toUpperCase()} Pathway
              </span>
              <ArrowRight className="w-4 h-4" style={{ color: "#ffffff", stroke: "#ffffff" }} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Questionnaire questions view
  const progressPercent = Math.round(((currentIndex + 1) / totalQuestions) * 100);

  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-8 md:py-12 animate-in fade-in duration-200">
      {/* Back button & Progress */}
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#666778] hover:text-[#111827] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{currentIndex === 0 ? "Back to conditions" : "Previous question"}</span>
        </button>
        <span className="text-xs font-bold text-[#5c52e8] uppercase tracking-wider">
          Question {currentIndex + 1} of {totalQuestions}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-[#ded9d0]/50 h-2 rounded-full mb-8 overflow-hidden">
        <div
          className="bg-[#5c52e8] h-full rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="bg-white border-2 border-[#ded9d0] rounded-3xl p-6 md:p-10 shadow-md">
        <div className="mb-8">
          <div className="text-xs font-bold uppercase tracking-wider text-[#666778] mb-2">
            Category: {currentQuestion.category.toUpperCase()}
          </div>
          <h2 className="text-xl md:text-2xl font-bold text-[#111827] mb-2 leading-relaxed">
            {currentQuestion.prompt}
          </h2>
          {currentQuestion.description && (
            <p className="text-sm text-[#666778] italic">
              {currentQuestion.description}
            </p>
          )}
        </div>

        {/* Answer Options */}
        <div className="space-y-3" role="radiogroup" aria-label={currentQuestion.prompt}>
          {ANSWER_OPTIONS.map((opt) => {
            const isSelected = currentAnswer === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleSelectOption(opt.value)}
                className={`w-full p-4 rounded-2xl border-2 text-left transition-all duration-150 flex items-center justify-between group focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#5c52e8]/40 ${
                  isSelected
                    ? "border-[#5c52e8] bg-[#ebe9ff]/40 shadow-sm"
                    : "border-[#ded9d0] bg-white hover:border-[#5c52e8] hover:bg-[#fcfaf7]"
                }`}
                role="radio"
                aria-checked={isSelected}
              >
                <span className={`text-base font-medium ${isSelected ? "text-[#29205e] font-semibold" : "text-[#111827]"}`}>
                  {opt.label}
                </span>
                <div
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                    isSelected
                      ? "border-[#5c52e8] bg-[#5c52e8] text-white"
                      : "border-[#ded9d0] group-hover:border-[#5c52e8]"
                  }`}
                >
                  {isSelected && <CheckCircle2 className="w-4 h-4 fill-white text-[#5c52e8]" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Guidance Note */}
        <div className="mt-8 pt-4 border-t border-[#f0ece3] flex items-center gap-2 text-xs text-[#666778]">
          <AlertCircle className="w-4 h-4 text-[#5c52e8] shrink-0" />
          <span>Responses are private and evaluate symptom alignment for pathway recommendation.</span>
        </div>
      </div>
    </div>
  );
}
