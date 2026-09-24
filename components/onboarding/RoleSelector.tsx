"use client";

import React from "react";
import {
  SUPPORTED_CONDITIONS,
  type ConditionType,
  type RoleType,
  type ScreeningResult,
} from "@/lib/types/condition";
import {
  ArrowLeft,
  CircleUserRound,
  HeartHandshake,
  Stethoscope,
  Sparkles,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";

interface RoleSelectorProps {
  condition: ConditionType;
  screeningResult?: ScreeningResult | null;
  onSelectRole: (role: RoleType) => void;
  onBack: () => void;
}

export function RoleSelector({
  condition,
  screeningResult,
  onSelectRole,
  onBack,
}: RoleSelectorProps) {
  const conditionConfig = SUPPORTED_CONDITIONS[condition];

  const getRoleIcon = (roleId: RoleType) => {
    switch (roleId) {
      case "patient":
        return <CircleUserRound className="w-8 h-8 text-[#5c52e8]" />;
      case "caregiver":
        return <HeartHandshake className="w-8 h-8 text-rose-600" />;
      case "specialist":
        return <Sparkles className="w-8 h-8 text-indigo-600" />;
      case "doctor":
      default:
        return <Stethoscope className="w-8 h-8 text-teal-600" />;
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 md:py-12 animate-in fade-in duration-200">
      {/* Top navigation */}
      <div className="flex items-center justify-between mb-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#666778] hover:text-[#111827] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Change condition</span>
        </button>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ebe9ff] text-[#29205e] text-xs font-bold">
          <span>{conditionConfig.icon}</span>
          <span>{conditionConfig.name} Pathway</span>
        </div>
      </div>

      {/* Header */}
      <div className="text-center mb-10">
        <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-[#111827] font-['Instrument_Serif',Georgia,serif] mb-3">
          Select your role for {conditionConfig.name} support
        </h1>
        <p className="text-base md:text-lg text-[#666778] max-w-xl mx-auto">
          We configure dashboards, privacy controls, and specialized tools according to your role.
        </p>
      </div>

      {/* Screening Note (if coming from screening) */}
      {screeningResult && (
        <div className="max-w-2xl mx-auto mb-8 p-4 rounded-2xl bg-[#f8f6f0] border border-[#cbded8] text-xs md:text-sm text-[#24233a] flex items-center justify-between">
          <div>
            <span className="font-bold text-[#5c52e8] block">Screening Completed:</span>
            Your responses aligned closely with the {conditionConfig.name} pathway ({screeningResult.breakdown[condition]}% symptom match).
          </div>
        </div>
      )}

      {/* Role Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8" role="list">
        {conditionConfig.roles.map((role) => (
          <button
            key={role.id}
            type="button"
            onClick={() => onSelectRole(role.id)}
            className="group relative flex flex-col justify-between text-left p-6 md:p-8 rounded-3xl bg-white border-2 border-[#ded9d0] hover:border-[#5c52e8] transition-all duration-200 shadow-sm hover:shadow-xl hover:-translate-y-1 focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#5c52e8]/40"
            aria-label={`Select ${role.title} role for ${conditionConfig.name}`}
          >
            <div>
              <div className="w-16 h-16 rounded-2xl bg-[#f8f6f0] border border-[#ded9d0] flex items-center justify-center mb-6 group-hover:scale-105 transition-transform group-hover:bg-[#ebe9ff]/50">
                {getRoleIcon(role.id)}
              </div>

              <div className="inline-block px-2.5 py-0.5 rounded-md bg-[#ebe9ff] text-[#29205e] text-xs font-semibold mb-2">
                {conditionConfig.name} &bull; {role.title}
              </div>

              <h2 className="text-2xl font-bold text-[#111827] mb-2 font-['Instrument_Serif',Georgia,serif]">
                {role.title}
              </h2>

              <p className="text-sm text-[#666778] leading-relaxed mb-6">
                {role.description}
              </p>
            </div>

            <div className="pt-4 border-t border-[#f0ece3] flex items-center justify-between text-sm font-bold text-[#111827] group-hover:text-[#5c52e8]">
              <span>Continue as {role.title}</span>
              <ChevronRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
            </div>
          </button>
        ))}
      </div>

      {/* Trust & Privacy notice */}
      <div className="text-center text-xs text-[#666778] flex items-center justify-center gap-2">
        <ShieldCheck className="w-4 h-4 text-[#5c52e8]" />
        <span>Role permissions are protected by end-to-end access rules and personal consent.</span>
      </div>
    </div>
  );
}
