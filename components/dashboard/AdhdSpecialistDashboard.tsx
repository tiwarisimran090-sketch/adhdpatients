"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Users,
  TrendingUp,
  Activity,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Plus,
  Send,
  User,
  Zap,
  Gamepad2,
  Search,
  ChevronRight,
  ShieldCheck,
  Stethoscope,
  BarChart3,
  Flame,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

interface AdhdPatient {
  id: string;
  name: string;
  age: number;
  subType: "Inattentive" | "Hyperactive-Impulsive" | "Combined";
  screeningScore: number;
  screeningDate: string;
  focusStreakDays: number;
  avgFocusMinutes: number;
  lastActive: string;
  recentSessions: { date: string; focusMinutes: number; distractionCount: number }[];
  gameScores: { game: string; score: number; trend: string }[];
  recommendations: string[];
  notes: string;
}

const DEMO_ADHD_PATIENTS: AdhdPatient[] = [
  {
    id: "adhd-p1",
    name: "Alex Morgan",
    age: 24,
    subType: "Combined",
    screeningScore: 82,
    screeningDate: "2026-09-18",
    focusStreakDays: 5,
    avgFocusMinutes: 48,
    lastActive: "Today, 10:15 AM",
    recentSessions: [
      { date: "Mon", focusMinutes: 35, distractionCount: 8 },
      { date: "Tue", focusMinutes: 45, distractionCount: 6 },
      { date: "Wed", focusMinutes: 40, distractionCount: 7 },
      { date: "Thu", focusMinutes: 55, distractionCount: 4 },
      { date: "Fri", focusMinutes: 60, distractionCount: 3 },
      { date: "Sat", focusMinutes: 48, distractionCount: 5 },
      { date: "Sun", focusMinutes: 52, distractionCount: 4 },
    ],
    gameScores: [
      { game: "Reaction Time & Impulse Control", score: 88, trend: "+12%" },
      { game: "Pattern Recall (Working Memory)", score: 76, trend: "+8%" },
      { game: "Word Trail (Cognitive Flexibility)", score: 82, trend: "+5%" },
    ],
    recommendations: [
      "Shift heavy cognitive work to 09:00 - 11:30 AM window",
      "Adopt 20-minute Pomodoro cycles with 3-minute physical movement micro-breaks",
      "Break complex tasks into < 15 minute sub-steps using the Executive Organizer",
    ],
    notes: "Patient reports significant benefit from morning exercise prior to study sessions. Distraction frequency down 35%.",
  },
  {
    id: "adhd-p2",
    name: "Jordan Lee",
    age: 19,
    subType: "Inattentive",
    screeningScore: 78,
    screeningDate: "2026-09-15",
    focusStreakDays: 3,
    avgFocusMinutes: 32,
    lastActive: "Yesterday",
    recentSessions: [
      { date: "Mon", focusMinutes: 20, distractionCount: 11 },
      { date: "Tue", focusMinutes: 25, distractionCount: 9 },
      { date: "Wed", focusMinutes: 30, distractionCount: 8 },
      { date: "Thu", focusMinutes: 35, distractionCount: 7 },
      { date: "Fri", focusMinutes: 40, distractionCount: 6 },
      { date: "Sat", focusMinutes: 32, distractionCount: 8 },
      { date: "Sun", focusMinutes: 38, distractionCount: 5 },
    ],
    gameScores: [
      { game: "Reaction Time & Impulse Control", score: 70, trend: "+5%" },
      { game: "Pattern Recall (Working Memory)", score: 68, trend: "+4%" },
      { game: "Word Trail (Cognitive Flexibility)", score: 74, trend: "+6%" },
    ],
    recommendations: [
      "Utilize noise-cancelling headphones during focus sprints",
      "Pair homework start time with a consistent tactile anchor",
    ],
    notes: "Needs support with task initiation. Responds well to visual streak rewards.",
  },
];

interface Props {
  specialistName?: string;
  onSignOut?: () => void;
  onOpenAppointments?: () => void;
}

export function AdhdSpecialistDashboard({
  specialistName = "Dr. Tiwary",
  onSignOut,
  onOpenAppointments,
}: Props) {
  const [patients, setPatients] = useState<AdhdPatient[]>(DEMO_ADHD_PATIENTS);
  const [selectedPatientId, setSelectedPatientId] = useState<string>(DEMO_ADHD_PATIENTS[0].id);
  const [newRecommendation, setNewRecommendation] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState("");

  const activePatient = patients.find((p) => p.id === selectedPatientId) || patients[0];

  const handleAddRecommendation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecommendation.trim()) return;

    setPatients((prev) =>
      prev.map((p) =>
        p.id === activePatient.id
          ? { ...p, recommendations: [newRecommendation.trim(), ...p.recommendations] }
          : p
      )
    );
    setNewRecommendation("");
    setFeedbackMsg("Recommendation sent to patient & caregiver portal.");
    setTimeout(() => setFeedbackMsg(""), 3500);
  };

  const filteredPatients = patients.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="bg-[radial-gradient(circle_at_90%_20%,rgba(112,99,246,0.54),transparent_33%),linear-gradient(135deg,#101728,#191930_75%)] border border-[#25233c] text-white p-6 sm:p-8 rounded-3xl shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ebe9ff] text-[#5c52e8] text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              ADHD Specialist Workspace
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold font-['Instrument_Serif',Georgia,serif]">
              Welcome, {specialistName}
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-xl">
              Monitor ADHD patient cohorts, analyze attention endurance and impulse metrics, review symptom screenings, and deploy executive function guidance.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {onOpenAppointments && (
              <button
                type="button"
                onClick={onOpenAppointments}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm transition-colors border border-white/15 flex items-center gap-2"
              >
                <Calendar className="w-4 h-4 text-[#a594fd]" />
                <span>Appointments</span>
              </button>
            )}
            <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-[#ebe9ff] text-xs sm:text-sm font-semibold flex items-center gap-2">
              <Users className="w-4 h-4 text-[#a594fd]" />
              <span>{patients.length} Active Patients</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Patient Selector + Patient Clinical Deep-Dive */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Patient Roster */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg text-[#111827] flex items-center gap-2 font-['Instrument_Serif',Georgia,serif]">
                <Users className="w-5 h-5 text-[#5c52e8]" />
                ADHD Patient Roster
              </h2>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#ebe9ff] text-[#5c52e8]">
                {filteredPatients.length} linked
              </span>
            </div>

            {/* Search Input */}
            <div className="relative mb-4">
              <Search className="w-4 h-4 text-[#666778] absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search patient name…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#f8f6f0] border border-[#ded9d0] text-sm text-[#111827] focus:outline-none focus:border-[#5c52e8]"
              />
            </div>

            {/* List */}
            <div className="space-y-2">
              {filteredPatients.map((p) => {
                const isSelected = p.id === activePatient.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPatientId(p.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all flex items-center justify-between ${
                      isSelected
                        ? "border-[#5c52e8] bg-[#ebe9ff]/40 shadow-sm"
                        : "border-transparent bg-[#f8f6f0] hover:border-[#ded9d0]"
                    }`}
                  >
                    <div>
                      <div className="font-bold text-sm text-[#111827]">{p.name}</div>
                      <div className="text-xs text-[#666778] mt-0.5">
                        Age {p.age} &bull; {p.subType}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs font-bold text-[#5c52e8] bg-[#ebe9ff] px-2 py-0.5 rounded-md inline-block">
                        Screening: {p.screeningScore}%
                      </div>
                      <div className="text-[11px] text-[#666778] mt-1">
                        Streak: {p.focusStreakDays}d
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Specialist Actions */}
          <div className="bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 text-xs text-[#666778] space-y-2">
            <div className="font-bold text-sm text-[#111827] flex items-center gap-1.5 font-['Instrument_Serif',Georgia,serif] text-base">
              <ShieldCheck className="w-4 h-4 text-[#5c52e8]" />
              Specialist Diagnostic Notes
            </div>
            <p>
              ADHD Specialist reviews integrate screening results, game-based impulse metrics, and daily Pomodoro focus logs to recommend personalized behavioral interventions.
            </p>
          </div>
        </div>

        {/* Right Column: Detailed Clinical Attention Analytics for Selected Patient */}
        <div className="lg:col-span-8 space-y-6">
          {/* Patient Overview Card */}
          <div className="bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-6 md:p-8 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#ded9d0] pb-5">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl font-bold text-[#111827] font-['Instrument_Serif',Georgia,serif]">
                    {activePatient.name}
                  </h2>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#ebe9ff] text-[#5c52e8]">
                    {activePatient.subType} ADHD
                  </span>
                </div>
                <p className="text-xs text-[#666778] mt-1">
                  Last active: {activePatient.lastActive} &bull; Initial Screening Date: {activePatient.screeningDate}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-center px-4 py-2 bg-[#f8f6f0] rounded-2xl border border-[#ded9d0]">
                  <div className="text-xs text-[#666778]">Daily Focus Avg</div>
                  <div className="text-lg font-bold text-[#111827] flex items-center justify-center gap-1">
                    <Clock className="w-4 h-4 text-[#5c52e8]" />
                    {activePatient.avgFocusMinutes}m
                  </div>
                </div>
                <div className="text-center px-4 py-2 bg-[#f8f6f0] rounded-2xl border border-[#ded9d0]">
                  <div className="text-xs text-[#666778]">Active Streak</div>
                  <div className="text-lg font-bold text-[#92400e] flex items-center justify-center gap-1">
                    <Flame className="w-4 h-4 text-[#f59e0b] fill-[#f59e0b]" />
                    {activePatient.focusStreakDays}d
                  </div>
                </div>
              </div>
            </div>

            {/* AI Attention & Behavioral Observations */}
            <div className="mt-6 p-4 rounded-2xl bg-[#eff8f4] border border-[#cbded8]">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0d6f65] mb-2">
                <Sparkles className="w-4 h-4 text-[#0d6f65]" />
                AI-Generated Attention Observation
              </div>
              <p className="text-xs md:text-sm text-[#111827] leading-relaxed">
                &ldquo;Patient maintains 42% higher focus duration during morning hours (09:00 - 11:30). Impulse resistance in the Reaction Time game improved by +12% this week. Cognitive fatigue typically onset after 45 continuous minutes without micro-breaks.&rdquo;
              </p>
            </div>

            {/* Attention Trends Chart */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-sm text-[#111827] flex items-center gap-2 font-['Instrument_Serif',Georgia,serif] text-lg">
                  <BarChart3 className="w-4 h-4 text-[#5c52e8]" />
                  Weekly Attention &amp; Focus Duration (Minutes / Day)
                </h3>
                <span className="text-xs text-[#666778]">Past 7 Days</span>
              </div>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activePatient.recentSessions}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ded9d0" />
                    <XAxis dataKey="date" stroke="#666778" fontSize={11} />
                    <YAxis stroke="#666778" fontSize={11} unit="m" />
                    <Tooltip
                      formatter={(val: any) => [`${val} min focus`, "Duration"]}
                      contentStyle={{ borderRadius: 16, border: "2px solid #ded9d0", background: "#fffdf9", color: "#111827" }}
                    />
                    <Bar dataKey="focusMinutes" fill="#5c52e8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Executive Function & Attention Games */}
            <div className="mt-6 pt-6 border-t border-[#ded9d0]">
              <h3 className="font-bold text-sm text-[#111827] flex items-center gap-2 mb-3 font-['Instrument_Serif',Georgia,serif] text-lg">
                <Gamepad2 className="w-4 h-4 text-[#5c52e8]" />
                Attention &amp; Impulse Control Game Performance
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {activePatient.gameScores.map((g) => (
                  <div key={g.game} className="p-3 bg-[#f8f6f0] rounded-2xl border border-[#ded9d0]">
                    <div className="text-xs text-[#666778] line-clamp-1">{g.game}</div>
                    <div className="text-xl font-bold text-[#111827] mt-1 flex items-baseline justify-between font-['Instrument_Serif',Georgia,serif]">
                      <span>{g.score}/100</span>
                      <span className="text-xs font-semibold text-[#0d6f65] bg-[#eff8f4] border border-[#cbded8] px-1.5 py-0.5 rounded">
                        {g.trend}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Clinical Recommendations & Action Plans */}
            <div className="mt-6 pt-6 border-t border-[#ded9d0]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-sm text-[#111827] flex items-center gap-2 font-['Instrument_Serif',Georgia,serif] text-lg">
                  <FileText className="w-4 h-4 text-[#5c52e8]" />
                  Active Clinical Recommendations
                </h3>
              </div>

              {/* Form to submit new recommendation */}
              <form onSubmit={handleAddRecommendation} className="flex gap-2 mb-4">
                <input
                  type="text"
                  placeholder="Provide new clinical guidance or focus habit…"
                  value={newRecommendation}
                  onChange={(e) => setNewRecommendation(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[#ded9d0] text-sm text-[#111827] bg-[#f8f6f0] focus:outline-none focus:border-[#5c52e8]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#111827] hover:bg-[#24233a] text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>

              {feedbackMsg && (
                <div className="mb-3 text-xs text-[#0d6f65] bg-[#eff8f4] border border-[#cbded8] p-2.5 rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0d6f65]" />
                  <span>{feedbackMsg}</span>
                </div>
              )}

              <ul className="space-y-2">
                {activePatient.recommendations.map((rec, i) => (
                  <li
                    key={i}
                    className="p-3 bg-[#f8f6f0] rounded-2xl border border-[#ded9d0] text-xs md:text-sm text-[#111827] flex items-start gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#5c52e8] shrink-0 mt-0.5" />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
