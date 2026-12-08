"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Brain,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  User,
  Users,
  Stethoscope,
  Lock,
  Mail,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Zap,
  Activity,
  Heart,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { ConditionType, RoleType } from "@/lib/types/condition";

interface RoleOption {
  id: RoleType;
  label: string;
  badge: string;
  desc: string;
  icon: React.ReactNode;
}

interface ConditionAuthConfig {
  condition: ConditionType;
  title: string;
  subtitle: string;
  tagline: string;
  badge: string;
  accentColor: string;
  accentBg: string;
  accentBorder: string;
  buttonClass: string;
  roles: RoleOption[];
  otherConditions: Array<{ name: string; href: string }>;
}

const CONDITION_CONFIGS: Record<ConditionType, ConditionAuthConfig> = {
  dementia: {
    condition: "dementia",
    title: "Neurovia Dementia Care",
    subtitle: "Dignified Cognitive Stimulation & Caregiver Support",
    tagline: "Gentle reminiscence, 24/7 safe zone monitoring, and compassionate daily routines.",
    badge: "Dementia Care Suite",
    accentColor: "#0d6f65",
    accentBg: "#eff8f4",
    accentBorder: "#cbded8",
    buttonClass: "bg-[#0d6f65] hover:bg-[#0a5850] text-white",
    roles: [
      {
        id: "patient",
        label: "Patient",
        badge: "Stimulation & Recall",
        desc: "Calming visual games, familiar memories, and structured reminders.",
        icon: <User className="w-5 h-5 text-[#0d6f65]" />,
      },
      {
        id: "caregiver",
        label: "Caregiver",
        badge: "Safety & Assistance",
        desc: "Real-time safe zone geofence, SOS alert management, and care reminders.",
        icon: <Users className="w-5 h-5 text-[#0d6f65]" />,
      },
      {
        id: "doctor",
        label: "Doctor",
        badge: "Clinical Progression",
        desc: "Cognitive stability tracking, decline indices, and telemedicine appointments.",
        icon: <Stethoscope className="w-5 h-5 text-[#0d6f65]" />,
      },
    ],
    otherConditions: [
      { name: "Amnesia Reconstruction", href: "/amnesia/login" },
      { name: "ADHD Executive Function", href: "/adhd/login" },
    ],
  },
  amnesia: {
    condition: "amnesia",
    title: "Neurovia Amnesia Suite",
    subtitle: "Memory Reconstruction & Neuroplasticity Training",
    tagline: "Targeted retrieval protocols, autobiographical milestone albums, and retention curve analytics.",
    badge: "Amnesia Memory Suite",
    accentColor: "#be185d",
    accentBg: "#fdf2f8",
    accentBorder: "#fbcfe8",
    buttonClass: "bg-[#be185d] hover:bg-[#9d174d] text-white",
    roles: [
      {
        id: "patient",
        label: "Patient",
        badge: "Memory Retrieval",
        desc: "Immediate & delayed recall, face-name pairs, and autobiographical albums.",
        icon: <User className="w-5 h-5 text-[#be185d]" />,
      },
      {
        id: "caregiver",
        label: "Caregiver",
        badge: "Vault & Prompts",
        desc: "Curate personal memory vaults, safe zone alerts, and daily orientation.",
        icon: <Users className="w-5 h-5 text-[#be185d]" />,
      },
      {
        id: "doctor",
        label: "Doctor",
        badge: "Neuroplasticity Analytics",
        desc: "Longitudinal retention graphs, factor-specific memory scores, and consultations.",
        icon: <Stethoscope className="w-5 h-5 text-[#be185d]" />,
      },
    ],
    otherConditions: [
      { name: "Dementia Care", href: "/dementia/login" },
      { name: "ADHD Executive Function", href: "/adhd/login" },
    ],
  },
  adhd: {
    condition: "adhd",
    title: "Neurovia ADHD Suite",
    subtitle: "Executive Function & Attention Optimization",
    tagline: "Sustained attention drills, impulse inhibition challenges, and TreeSHAP explainable analytics.",
    badge: "ADHD Executive Suite",
    accentColor: "#5c52e8",
    accentBg: "#ebe9ff",
    accentBorder: "#ded9d0",
    buttonClass: "bg-[#5c52e8] hover:bg-[#483fd4] text-white",
    roles: [
      {
        id: "patient",
        label: "Patient",
        badge: "Focus & Inhibition",
        desc: "Go No-Go drills, Stroop conflict tasks, working memory, and impulse control.",
        icon: <User className="w-5 h-5 text-[#5c52e8]" />,
      },
      {
        id: "caregiver",
        label: "Caregiver",
        badge: "Focus Routines",
        desc: "Schedule micro-tasks, monitor attention consistency, and coordinate care.",
        icon: <Users className="w-5 h-5 text-[#5c52e8]" />,
      },
      {
        id: "specialist",
        label: "Specialist",
        badge: "Attention Profiles",
        desc: "Clinical factor attribution, latency variance, and behavioral appointment reviews.",
        icon: <Zap className="w-5 h-5 text-[#5c52e8]" />,
      },
    ],
    otherConditions: [
      { name: "Dementia Care", href: "/dementia/login" },
      { name: "Amnesia Reconstruction", href: "/amnesia/login" },
    ],
  },
};

export function ConditionAuthView({ condition }: { condition: ConditionType }) {
  const router = useRouter();
  const config = CONDITION_CONFIGS[condition];

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [selectedRole, setSelectedRole] = useState<RoleType>(config.roles[0].id);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Check if session already exists
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data?.session) {
        const meta = data.session.user.user_metadata || {};
        const targetCond = meta.condition || condition;
        const targetRole = meta.role || selectedRole;
        try {
          localStorage.setItem("neurovia_condition", targetCond);
          localStorage.setItem("neurovia_role", targetRole);
          if (data.session.user.email) {
            localStorage.setItem("neurovia_user_email", data.session.user.email);
          }
          if (meta.full_name) {
            localStorage.setItem("neurovia_user_name", meta.full_name);
          }
        } catch {}
        router.replace(`/dashboard?condition=${targetCond}&role=${targetRole}`);
      }
    });
  }, [condition, router, selectedRole]);

  const handleDemoSignIn = (role: RoleType) => {
    const demoName =
      role === "patient"
        ? `${condition.toUpperCase()} Patient`
        : role === "caregiver"
        ? `${condition.toUpperCase()} Family Caregiver`
        : `${condition.toUpperCase()} ${role === "specialist" ? "Specialist" : "Doctor"}`;
    const demoEmail = `${condition}.${role}.demo@neurovia.app`;

    try {
      document.cookie = `neurovia_local_session=1; path=/; max-age=2592000; SameSite=Lax`;
      localStorage.setItem("neurovia_condition", condition);
      localStorage.setItem("neurovia_role", role);
      localStorage.setItem("neurovia_user_name", demoName);
      localStorage.setItem("neurovia_user_email", demoEmail);
    } catch {}

    router.replace(`/dashboard?condition=${condition}&role=${role}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === "login") {
        let authUser: any = null;
        let isOffline = false;

        try {
          const { data, error: loginErr } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });
          if (loginErr) {
            const m = loginErr.message || "";
            if (m.includes("Load failed") || m.includes("Failed to fetch") || m.includes("NetworkError")) {
              isOffline = true;
            } else {
              throw loginErr;
            }
          } else {
            authUser = data.user;
          }
        } catch (fetchErr: any) {
          const m = fetchErr?.message || String(fetchErr);
          if (m.includes("Load failed") || m.includes("Failed to fetch") || m.includes("NetworkError")) {
            isOffline = true;
          } else {
            throw fetchErr;
          }
        }

        const userMeta = authUser?.user_metadata || {};
        const activeCondition = userMeta.condition || condition;
        const activeRole = userMeta.role || selectedRole;
        const finalEmail = authUser?.email || email.trim();
        const finalName = userMeta.full_name || email.trim().split("@")[0] || "User";

        try {
          document.cookie = `neurovia_local_session=1; path=/; max-age=2592000; SameSite=Lax`;
          localStorage.setItem("neurovia_condition", activeCondition);
          localStorage.setItem("neurovia_role", activeRole);
          localStorage.setItem("neurovia_user_email", finalEmail);
          localStorage.setItem("neurovia_user_name", finalName);
        } catch {}

        router.replace(`/dashboard?condition=${activeCondition}&role=${activeRole}`);
        return;
      } else {
        let isOffline = false;
        try {
          const { data, error: signupErr } = await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
              data: {
                full_name: fullName.trim() || undefined,
                condition,
                role: selectedRole,
              },
              emailRedirectTo: `${window.location.origin}/auth/callback`,
            },
          });
          if (signupErr) {
            const m = signupErr.message || "";
            if (m.includes("Load failed") || m.includes("Failed to fetch") || m.includes("NetworkError")) {
              isOffline = true;
            } else {
              throw signupErr;
            }
          } else if (data.session) {
            isOffline = true;
          } else {
            setMessage("Account created! Check your email inbox to confirm your address.");
            return;
          }
        } catch (fetchErr: any) {
          const m = fetchErr?.message || String(fetchErr);
          if (m.includes("Load failed") || m.includes("Failed to fetch") || m.includes("NetworkError")) {
            isOffline = true;
          } else {
            throw fetchErr;
          }
        }

        if (isOffline) {
          try {
            document.cookie = `neurovia_local_session=1; path=/; max-age=2592000; SameSite=Lax`;
            localStorage.setItem("neurovia_condition", condition);
            localStorage.setItem("neurovia_role", selectedRole);
            localStorage.setItem("neurovia_user_email", email.trim());
            localStorage.setItem("neurovia_user_name", fullName.trim() || email.trim().split("@")[0] || "User");
          } catch {}
          router.replace(`/dashboard?condition=${condition}&role=${selectedRole}`);
          return;
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication error occurred";
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f0e8] text-[#111827] flex flex-col justify-between selection:bg-[#5c52e8] selection:text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-[#faf8f3]/95 backdrop-blur-md border-b border-[#ded9d0]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 text-[#111827] hover:opacity-90 transition">
            <div className="w-10 h-10 rounded-xl bg-[#111827] text-white flex items-center justify-center shadow-sm">
              <Brain className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-lg tracking-tight font-['Instrument_Serif',Georgia,serif]">
                Neurovia
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#666778]">
                {config.badge}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-xs font-semibold text-[#666778] hover:text-[#111827] transition"
            >
              Switch Condition
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex flex-col justify-center items-center py-8 px-4">
        <div className="w-full max-w-xl bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-6 sm:p-8 shadow-xl">
          {/* Header */}
          <div className="text-center mb-6 space-y-2">
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border"
              style={{
                backgroundColor: config.accentBg,
                borderColor: config.accentBorder,
                color: config.accentColor,
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{config.badge}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-['Instrument_Serif',Georgia,serif] text-[#111827]">
              {config.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#666778] max-w-md mx-auto">
              {config.tagline}
            </p>
          </div>

          {/* Role Selection Tabs */}
          <div className="mb-6">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#666778] mb-2 text-center">
              Select Your Access Portal
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {config.roles.map((r) => {
                const isSelected = selectedRole === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRole(r.id)}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center text-center transition-all ${
                      isSelected
                        ? "bg-[#faf8f3] border-[#111827] shadow-sm scale-102 ring-2 ring-[#111827]/10"
                        : "bg-white border-[#ded9d0] hover:border-[#111827]/40 opacity-75 hover:opacity-100"
                    }`}
                  >
                    <div className="mb-1">{r.icon}</div>
                    <span className="text-xs font-bold text-[#111827]">{r.label}</span>
                    <span className="text-[10px] text-[#666778] mt-0.5 line-clamp-1">{r.badge}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mode Switch Tabs (Sign In vs Sign Up) */}
          <div className="flex border-b border-[#ded9d0] mb-5">
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`flex-1 pb-3 text-sm font-bold border-b-2 transition ${
                mode === "login"
                  ? "border-[#111827] text-[#111827]"
                  : "border-transparent text-[#666778] hover:text-[#111827]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`flex-1 pb-3 text-sm font-bold border-b-2 transition ${
                mode === "signup"
                  ? "border-[#111827] text-[#111827]"
                  : "border-transparent text-[#666778] hover:text-[#111827]"
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Feedback messages */}
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-[#fff1f2] border border-[#fecdd3] text-[#9f1239] text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {message && (
            <div className="mb-4 p-3 rounded-xl bg-[#eff8f4] border border-[#cbded8] text-[#0d6f65] text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="block text-xs font-bold text-[#111827] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Eleanor Vance"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#ded9d0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#111827]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#111827] mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#666778]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#ded9d0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#111827]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111827] mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#666778]" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[#ded9d0] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#111827]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666778] hover:text-[#111827]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className={`w-full py-3 rounded-2xl font-bold text-sm shadow-md transition flex items-center justify-center gap-2 ${config.buttonClass} disabled:opacity-50`}
            >
              <span>{busy ? "Authenticating…" : mode === "login" ? `Sign In as ${selectedRole.toUpperCase()}` : "Register Account"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Instant Demo Access Divider */}
          <div className="mt-6 pt-5 border-t border-[#ded9d0]">
            <p className="text-[11px] font-bold text-[#666778] uppercase tracking-wider text-center mb-3">
              Fast Clinical Evaluation · One-Click Demo
            </p>
            <div className="grid grid-cols-3 gap-2">
              {config.roles.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => handleDemoSignIn(r.id)}
                  className="py-2 px-2 rounded-xl border border-[#ded9d0] bg-[#faf8f3] hover:bg-white text-[11px] font-bold text-[#111827] transition shadow-xs"
                >
                  Demo {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Cross condition navigation */}
          <div className="mt-6 pt-4 border-t border-[#ded9d0] flex items-center justify-between text-xs text-[#666778]">
            <span>Other conditions:</span>
            <div className="flex gap-3">
              {config.otherConditions.map((other) => (
                <Link
                  key={other.href}
                  href={other.href}
                  className="font-bold hover:underline"
                  style={{ color: config.accentColor }}
                >
                  {other.name} &rarr;
                </Link>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs text-[#666778] border-t border-[#ded9d0]">
        Neurovia Medical AI Suite · Strictly Decision Support · Non-Diagnostic
      </footer>
    </div>
  );
}
