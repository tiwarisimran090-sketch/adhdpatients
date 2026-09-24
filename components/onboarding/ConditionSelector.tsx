"use client";

import React from "react";
import { SUPPORTED_CONDITIONS, type ConditionType } from "@/lib/types/condition";
import { Brain, Zap, HelpCircle, ChevronRight, ShieldCheck } from "lucide-react";

interface ConditionSelectorProps {
  onSelectCondition: (condition: ConditionType) => void;
  onSelectNotSure: () => void;
}

export function ConditionSelector({
  onSelectCondition,
  onSelectNotSure,
}: ConditionSelectorProps) {
  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 md:py-12">
      {/* Brand & Badge */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#ebe9ff] text-[#29205e] text-xs font-semibold tracking-wide uppercase mb-4">
          <ShieldCheck className="w-4 h-4 text-[#5c52e8]" />
          Compassionate &amp; Private Cognitive Care
        </div>
        <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-[#111827] font-['Instrument_Serif',Georgia,serif] mb-3">
          What type of support do you need?
        </h1>
        <p className="text-base md:text-lg text-[#666778] max-w-xl mx-auto">
          Choose the specialized care pathway tailored for you, your loved one, or your clinical practice.
        </p>
      </div>

      {/* Main Condition Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6" role="list">
        {/* 1. Dementia Card */}
        <button
          type="button"
          onClick={() => onSelectCondition("dementia")}
          className="group relative flex flex-col justify-between text-left p-6 md:p-8 rounded-3xl bg-white border-2 border-[#ded9d0] hover:border-[#5c52e8] transition-all duration-200 shadow-sm hover:shadow-xl hover:-translate-y-1 focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#5c52e8]/40"
          aria-label="Select Dementia care pathway"
        >
          <div>
            <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-3xl mb-5 group-hover:scale-105 transition-transform">
              🧠
            </div>
            <div className="inline-block px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900 text-xs font-semibold mb-2">
              Dementia Care
            </div>
            <h2 className="text-2xl font-bold text-[#111827] mb-2 font-['Instrument_Serif',Georgia,serif]">
              Dementia
            </h2>
            <p className="text-sm text-[#666778] leading-relaxed mb-4">
              Comprehensive support for memory recall, daily routines, adaptive cognitive stimulation, and family caregiving.
            </p>
          </div>

          <div className="pt-4 border-t border-[#f0ece3] flex items-center justify-between text-sm font-semibold text-[#111827] group-hover:text-[#5c52e8]">
            <span>Explore Dementia Flow</span>
            <ChevronRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
          </div>
        </button>

        {/* 2. Amnesia Card */}
        <button
          type="button"
          onClick={() => onSelectCondition("amnesia")}
          className="group relative flex flex-col justify-between text-left p-6 md:p-8 rounded-3xl bg-white border-2 border-[#ded9d0] hover:border-[#5c52e8] transition-all duration-200 shadow-sm hover:shadow-xl hover:-translate-y-1 focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#5c52e8]/40"
          aria-label="Select Amnesia care pathway"
        >
          <div>
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-3xl mb-5 group-hover:scale-105 transition-transform">
              🧠
            </div>
            <div className="inline-block px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-900 text-xs font-semibold mb-2">
              Memory Recovery
            </div>
            <h2 className="text-2xl font-bold text-[#111827] mb-2 font-['Instrument_Serif',Georgia,serif]">
              Amnesia
            </h2>
            <p className="text-sm text-[#666778] leading-relaxed mb-4">
              Targeted autobiographical memory recall, personal history albums, face-name recognition, and memory rehearsal.
            </p>
          </div>

          <div className="pt-4 border-t border-[#f0ece3] flex items-center justify-between text-sm font-semibold text-[#111827] group-hover:text-[#5c52e8]">
            <span>Explore Amnesia Flow</span>
            <ChevronRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
          </div>
        </button>

        {/* 3. ADHD Card */}
        <button
          type="button"
          onClick={() => onSelectCondition("adhd")}
          className="group relative flex flex-col justify-between text-left p-6 md:p-8 rounded-3xl bg-white border-2 border-[#5c52e8] hover:border-[#4338ca] transition-all duration-200 shadow-md hover:shadow-xl hover:-translate-y-1 focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#5c52e8]/40"
          aria-label="Select ADHD care pathway"
        >
          <div>
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-3xl mb-5 group-hover:scale-105 transition-transform">
              ⚡
            </div>
            <div className="inline-block px-2.5 py-0.5 rounded-md bg-indigo-100 text-indigo-900 text-xs font-semibold mb-2">
              Focus &amp; Attention
            </div>
            <h2 className="text-2xl font-bold text-[#111827] mb-2 font-['Instrument_Serif',Georgia,serif]">
              ADHD
            </h2>
            <p className="text-sm text-[#666778] leading-relaxed mb-4">
              Attention training, structured Pomodoro focus cycles, executive function organizers, and ADHD Specialist support.
            </p>
          </div>

          <div className="pt-4 border-t border-[#f0ece3] flex items-center justify-between text-sm font-semibold text-[#5c52e8] group-hover:text-[#4338ca]">
            <span>Explore ADHD Flow</span>
            <ChevronRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
          </div>
        </button>
      </div>

      {/* 4. "I'm Not Sure" Option Card */}
      <div className="w-full">
        <button
          type="button"
          onClick={onSelectNotSure}
          className="w-full group p-6 rounded-3xl bg-[#f8f6f0] border-2 border-dashed border-[#cbded8] hover:border-[#5c52e8] transition-all duration-200 hover:bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-left shadow-sm hover:shadow-md focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#5c52e8]/40"
          aria-label="Take screening survey: I am not sure what type of support I need"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white border border-[#ded9d0] flex items-center justify-center text-2xl shrink-0 group-hover:scale-105 transition-transform">
              ❓
            </div>
            <div>
              <div className="font-bold text-lg text-[#111827] flex items-center gap-2">
                I&apos;m not sure
                <span className="text-xs bg-[#5c52e8]/10 text-[#5c52e8] font-semibold px-2 py-0.5 rounded-full">
                  2 min screening
                </span>
              </div>
              <p className="text-sm text-[#666778]">
                Answer a few quick questions to receive a guided symptom screening and recommend the most suitable care pathway.
              </p>
            </div>
          </div>

          <div className="shrink-0 flex items-center gap-1.5 font-bold text-sm text-[#5c52e8] group-hover:translate-x-1 transition-transform self-end sm:self-center">
            <span>Start Screening Survey</span>
            <ChevronRight className="w-4 h-4" />
          </div>
        </button>
      </div>
    </div>
  );
}
