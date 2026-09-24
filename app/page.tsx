"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ConditionSelector } from "@/components/onboarding/ConditionSelector";
import { ScreeningSurvey } from "@/components/onboarding/ScreeningSurvey";
import { RoleSelector } from "@/components/onboarding/RoleSelector";
import type { ConditionType, RoleType, ScreeningResult } from "@/lib/types/condition";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { Brain, ArrowRight, ShieldCheck, UserCheck } from "lucide-react";

type OnboardingStep = "condition" | "screening" | "role";

export default function Home() {
  const router = useRouter();
  const [step, setStep] = useState<OnboardingStep>("condition");
  const [selectedCondition, setSelectedCondition] = useState<ConditionType>("adhd");
  const [screeningResult, setScreeningResult] = useState<ScreeningResult | null>(null);
  const [existingUser, setExistingUser] = useState<string | null>(null);

  useEffect(() => {
    // Quick, non-blocking check for existing session (in case user already logged in)
    try {
      supabase.auth.getSession().then(({ data }) => {
        if (data.session?.user) {
          setExistingUser(
            data.session.user.user_metadata?.full_name ||
            data.session.user.email ||
            "User"
          );
        }
      });
    } catch {
      // Ignore if offline or unconfigured
    }
  }, []);

  const handleSelectCondition = (condition: ConditionType) => {
    setSelectedCondition(condition);
    // Persist intent to localStorage for instant auth pickup
    try {
      localStorage.setItem("neurovia_condition", condition);
    } catch {}
    setStep("role");
  };

  const handleSelectNotSure = () => {
    setStep("screening");
  };

  const handleScreeningComplete = (condition: ConditionType, result: ScreeningResult) => {
    setSelectedCondition(condition);
    setScreeningResult(result);
    try {
      localStorage.setItem("neurovia_condition", condition);
      localStorage.setItem("neurovia_screening_result", JSON.stringify(result));
    } catch {}
    setStep("role");
  };

  const handleSelectRole = (role: RoleType) => {
    try {
      localStorage.setItem("neurovia_role", role);
    } catch {}

    const isDoctorPortal = role === "doctor" || role === "specialist";
    const searchParams = new URLSearchParams();
    searchParams.set("condition", selectedCondition);
    searchParams.set("role", role);
    if (isDoctorPortal) {
      searchParams.set("portal", "doctor");
    }

    router.push(`/auth?${searchParams.toString()}`);
  };

  return (
    <div className="min-h-screen bg-[#f4f0e8] text-[#111827] flex flex-col justify-between selection:bg-[#5c52e8] selection:text-white">
      {/* Accessible Navbar */}
      <header className="sticky top-0 z-30 bg-[#faf8f3]/95 backdrop-blur-md border-b border-[#ded9d0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-[#111827] hover:opacity-90 transition-opacity"
            onClick={(e) => {
              if (step !== "condition") {
                e.preventDefault();
                setStep("condition");
              }
            }}
          >
            <div className="w-10 h-10 rounded-xl bg-[#111827] text-white flex items-center justify-center shadow-sm">
              <Brain className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-lg tracking-tight font-['Instrument_Serif',Georgia,serif]">
                Neurovia
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#666778]">
                Cognitive Care Suite
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            {existingUser ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#111827] text-white text-xs md:text-sm font-bold hover:bg-[#5c52e8] transition-colors shadow-sm"
              >
                <UserCheck className="w-4 h-4" />
                <span>Dashboard ({existingUser})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <Link
                href="/auth"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#ded9d0] bg-white text-xs md:text-sm font-semibold text-[#111827] hover:border-[#5c52e8] hover:text-[#5c52e8] transition-colors"
              >
                <span>Existing account? Sign in</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col justify-center items-center py-6">
        {step === "condition" && (
          <ConditionSelector
            onSelectCondition={handleSelectCondition}
            onSelectNotSure={handleSelectNotSure}
          />
        )}

        {step === "screening" && (
          <ScreeningSurvey
            onComplete={handleScreeningComplete}
            onCancel={() => setStep("condition")}
          />
        )}

        {step === "role" && (
          <RoleSelector
            condition={selectedCondition}
            screeningResult={screeningResult}
            onSelectRole={handleSelectRole}
            onBack={() => setStep("condition")}
          />
        )}
      </main>

      {/* Accessible Footer */}
      <footer className="border-t border-[#ded9d0] bg-[#f8f6f0] py-6 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#666778]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#5c52e8]" />
            <span>Private by design &bull; Neurovia Cognitive Multi-Condition Support</span>
          </div>
          <div>
            Supportive information only — not a substitute for clinical medical evaluation.
          </div>
        </div>
      </footer>
    </div>
  );
}
