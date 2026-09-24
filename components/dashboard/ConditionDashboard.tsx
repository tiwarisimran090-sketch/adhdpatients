"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { ConditionType, RoleType } from "@/lib/types/condition";
import { AdhdSpecialistDashboard } from "./AdhdSpecialistDashboard";
import { AdhdPatientDashboard } from "./AdhdPatientDashboard";
import { AdhdCaregiverDashboard } from "./AdhdCaregiverDashboard";
import { AmnesiaPatientDashboard } from "./AmnesiaPatientDashboard";
import { AmnesiaCaregiverDashboard } from "./AmnesiaCaregiverDashboard";
import { AmnesiaDoctorDashboard } from "./AmnesiaDoctorDashboard";
import {
  Brain,
  Zap,
  Sparkles,
  LogOut,
  ChevronDown,
  ShieldCheck,
  CircleUserRound,
  HeartHandshake,
  Stethoscope,
  ArrowLeft,
} from "lucide-react";
import Link from "next/link";

// Lazy-load the massive legacy Dementia NeuroviaApp so it doesn't block the initial load
const LegacyNeuroviaApp = dynamic(() => import("../neurovia-app-wrapper"), {
  ssr: false,
  loading: () => (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-500">
      <div className="w-8 h-8 border-3 border-[#5c52e8] border-t-transparent rounded-full animate-spin" />
      <span className="text-xs font-semibold">Loading Dementia Cognitive Suite…</span>
    </div>
  ),
});

interface Props {
  userEmail?: string;
  userName?: string;
  initialCondition?: ConditionType;
  initialRole?: RoleType;
}

export function ConditionDashboard({
  userEmail = "user@neurovia.app",
  userName = "User",
  initialCondition,
  initialRole,
}: Props) {
  const router = useRouter();
  const [condition, setCondition] = useState<ConditionType>(initialCondition || "adhd");
  const [role, setRole] = useState<RoleType>(initialRole || "patient");
  const [showSwitcher, setShowSwitcher] = useState(false);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlCondition = params.get("condition") as ConditionType | null;
      const urlRole = params.get("role") as RoleType | null;
      const urlPortal = params.get("portal");

      const storedCondition = (localStorage.getItem("neurovia_condition") as ConditionType) || null;
      const storedRole = (localStorage.getItem("neurovia_role") as RoleType) || null;

      const effectiveCondition = urlCondition || initialCondition || storedCondition || "adhd";
      let effectiveRole = urlRole || initialRole || storedRole || "patient";

      if (urlPortal === "doctor" && !urlRole) {
        effectiveRole = effectiveCondition === "adhd" ? "specialist" : "doctor";
      }

      setCondition(effectiveCondition);
      setRole(effectiveRole);
    } catch {}
  }, [initialCondition, initialRole]);

  const handleSwitch = (newCondition: ConditionType, newRole: RoleType) => {
    setCondition(newCondition);
    setRole(newRole);
    setShowSwitcher(false);

    try {
      localStorage.setItem("neurovia_condition", newCondition);
      localStorage.setItem("neurovia_role", newRole);
    } catch {}

    const search = new URLSearchParams();
    search.set("condition", newCondition);
    search.set("role", newRole);
    if (newRole === "doctor" || newRole === "specialist") {
      search.set("portal", "doctor");
    }
    router.replace(`/dashboard?${search.toString()}`);
  };

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch {}
    window.location.replace("/");
  };

  const conditionBadges: Record<ConditionType, { name: string; icon: string; bg: string; text: string }> = {
    adhd: { name: "ADHD Pathway", icon: "⚡", bg: "bg-indigo-100", text: "text-indigo-900" },
    amnesia: { name: "Amnesia Pathway", icon: "🧠", bg: "bg-emerald-100", text: "text-emerald-900" },
    dementia: { name: "Dementia Pathway", icon: "🧠", bg: "bg-amber-100", text: "text-amber-900" },
  };

  const getRoleDisplayName = (r: RoleType) => {
    if (r === "specialist") return "ADHD Specialist";
    if (r === "caregiver") return "Caregiver";
    if (r === "doctor") return "Doctor";
    return "Patient";
  };

  const activeBadge = conditionBadges[condition] || conditionBadges.adhd;

  return (
    <div className="min-h-screen bg-[#f4f0e8] text-[#111827] flex flex-col justify-between selection:bg-[#5c52e8] selection:text-white">
      {/* Topbar */}
      <header className="sticky top-0 z-40 bg-[#faf8f3]/95 backdrop-blur-md border-b border-[#ded9d0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2.5 text-[#111827]">
              <div className="w-10 h-10 rounded-xl bg-[#111827] text-white flex items-center justify-center shadow-sm">
                <Brain className="w-5 h-5" />
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="font-bold text-lg tracking-tight font-['Instrument_Serif',Georgia,serif]">
                  Neurovia
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider text-[#666778]">
                  Multi-Condition Suite
                </span>
              </div>
            </Link>

            {/* Condition & Role Switcher Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowSwitcher(!showSwitcher)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border border-[#ded9d0] transition-all hover:border-[#5c52e8] shadow-sm ${activeBadge.bg} ${activeBadge.text}`}
                aria-expanded={showSwitcher}
              >
                <span>{activeBadge.icon}</span>
                <span>{activeBadge.name} &bull; {getRoleDisplayName(role)}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>

              {showSwitcher && (
                <div className="absolute left-0 mt-2 w-72 rounded-2xl bg-white border-2 border-[#ded9d0] shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#666778] border-b border-[#f0ece3]">
                    Switch Condition &amp; Role
                  </div>

                  {/* Dementia */}
                  <div className="py-1">
                    <div className="px-3 py-1 text-xs font-bold text-amber-900 flex items-center gap-1.5">
                      <span>🧠</span> Dementia
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSwitch("dementia", "patient")}
                      className="w-full text-left px-4 py-1.5 text-xs text-[#24233a] hover:bg-amber-50 rounded-lg"
                    >
                      Patient Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitch("dementia", "caregiver")}
                      className="w-full text-left px-4 py-1.5 text-xs text-[#24233a] hover:bg-amber-50 rounded-lg"
                    >
                      Caregiver Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitch("dementia", "doctor")}
                      className="w-full text-left px-4 py-1.5 text-xs text-[#24233a] hover:bg-amber-50 rounded-lg"
                    >
                      Doctor Dashboard
                    </button>
                  </div>

                  {/* Amnesia */}
                  <div className="py-1 border-t border-[#f0ece3]">
                    <div className="px-3 py-1 text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                      <span>🧠</span> Amnesia
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSwitch("amnesia", "patient")}
                      className="w-full text-left px-4 py-1.5 text-xs text-[#24233a] hover:bg-emerald-50 rounded-lg"
                    >
                      Patient Dashboard (Recall &amp; Albums)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitch("amnesia", "caregiver")}
                      className="w-full text-left px-4 py-1.5 text-xs text-[#24233a] hover:bg-emerald-50 rounded-lg"
                    >
                      Caregiver Dashboard (Curator)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitch("amnesia", "doctor")}
                      className="w-full text-left px-4 py-1.5 text-xs text-[#24233a] hover:bg-emerald-50 rounded-lg"
                    >
                      Doctor Dashboard (Trajectory)
                    </button>
                  </div>

                  {/* ADHD */}
                  <div className="py-1 border-t border-[#f0ece3]">
                    <div className="px-3 py-1 text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                      <span>⚡</span> ADHD
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSwitch("adhd", "patient")}
                      className="w-full text-left px-4 py-1.5 text-xs text-[#24233a] hover:bg-indigo-50 rounded-lg"
                    >
                      Patient Dashboard (Focus Timer &amp; Tasks)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitch("adhd", "caregiver")}
                      className="w-full text-left px-4 py-1.5 text-xs text-[#24233a] hover:bg-indigo-50 rounded-lg"
                    >
                      Caregiver Dashboard (Trends)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitch("adhd", "specialist")}
                      className="w-full text-left px-4 py-1.5 text-xs text-[#24233a] hover:bg-indigo-50 rounded-lg"
                    >
                      ADHD Specialist Dashboard
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* User profile & Sign out */}
          <div className="flex items-center gap-3">
            <span className="hidden md:inline-block text-xs font-semibold text-[#666778]">
              {userName} ({userEmail})
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#ded9d0] bg-white text-xs font-semibold text-[#111827] hover:border-rose-400 hover:text-rose-700 transition-colors shadow-sm"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* ADHD CONDITION DASHBOARDS */}
        {condition === "adhd" && role === "specialist" && (
          <AdhdSpecialistDashboard specialistName={userName} onSignOut={handleSignOut} />
        )}
        {condition === "adhd" && role === "patient" && (
          <AdhdPatientDashboard patientName={userName} onSignOut={handleSignOut} />
        )}
        {condition === "adhd" && role === "caregiver" && (
          <AdhdCaregiverDashboard patientName="Alex" caregiverName={userName} />
        )}

        {/* AMNESIA CONDITION DASHBOARDS */}
        {condition === "amnesia" && role === "patient" && (
          <AmnesiaPatientDashboard patientName={userName} onSignOut={handleSignOut} />
        )}
        {condition === "amnesia" && role === "caregiver" && (
          <AmnesiaCaregiverDashboard patientName="Patient" caregiverName={userName} />
        )}
        {condition === "amnesia" && role === "doctor" && (
          <AmnesiaDoctorDashboard doctorName={userName} onSignOut={handleSignOut} />
        )}

        {/* DEMENTIA CONDITION DASHBOARDS (Full existing Neurovia cognitive games & suite) */}
        {condition === "dementia" && (
          <LegacyNeuroviaApp />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#ded9d0] bg-[#f8f6f0] py-6 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#666778]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#5c52e8]" />
            <span>Private by design &bull; Neurovia Multi-Condition Support (Dementia, Amnesia, ADHD)</span>
          </div>
          <div>
            Supportive information only — not a substitute for clinical medical evaluation.
          </div>
        </div>
      </footer>
    </div>
  );
}
