"use client";

import React, { useState } from "react";
import {
  HeartHandshake,
  Sparkles,
  Clock,
  Flame,
  CheckCircle2,
  Calendar,
  AlertCircle,
  FileText,
  Plus,
  Send,
  User,
  Zap,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

interface Props {
  patientName?: string;
  caregiverName?: string;
  onOpenAppointments?: () => void;
  showBanner?: boolean;
}

export function AdhdCaregiverDashboard({
  patientName = "Alex",
  caregiverName = "Caregiver",
  onOpenAppointments,
  showBanner = true,
}: Props) {
  const [notes, setNotes] = useState<string[]>([
    "Alex had high focus in the morning after 20 mins of outdoor walking.",
    "Noticeable afternoon dip around 3 PM; suggested a quick break & hydration.",
  ]);
  const [newNote, setNewNote] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const focusData = [
    { day: "Mon", minutes: 35 },
    { day: "Tue", minutes: 45 },
    { day: "Wed", minutes: 40 },
    { day: "Thu", minutes: 55 },
    { day: "Fri", minutes: 60 },
    { day: "Sat", minutes: 48 },
    { day: "Sun", minutes: 52 },
  ];

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    setNotes([newNote.trim(), ...notes]);
    setNewNote("");
    setSuccessMsg("Caregiver behavioral log updated.");
    setTimeout(() => setSuccessMsg(""), 3000);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Banner (when standalone) or Section Head (when embedded on overview page) */}
      {showBanner ? (
        <div className="bg-[radial-gradient(circle_at_90%_20%,rgba(112,99,246,0.54),transparent_33%),linear-gradient(135deg,#101728,#191930_75%)] border border-[#25233c] text-white p-6 sm:p-8 rounded-3xl shadow-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ebe9ff] text-[#5c52e8] text-xs font-bold uppercase tracking-wider mb-2">
                <HeartHandshake className="w-3.5 h-3.5" />
                ADHD Caregiver Support Space
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold font-['Instrument_Serif',Georgia,serif]">
                Care circle for {patientName}
              </h1>
              <p className="text-sm text-slate-300 mt-1 max-w-xl">
                Support {patientName}&apos;s executive routine, review daily attention trends, log behavioral observations, and coordinate with the ADHD Specialist.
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
                  <span>Specialist Visits</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#ded9d0] pb-4">
          <div>
            <p className="eyebrow text-[#5c52e8] text-xs font-bold uppercase tracking-wider">
              Caregiver Support Tools
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold font-['Instrument_Serif',Georgia,serif] text-[#111827] mt-1">
              Behavioral Log &amp; Attention Trends
            </h2>
          </div>
          <p className="text-xs text-[#666778]">
            Track attention patterns and log daily behavioral observations for the clinical team.
          </p>
        </div>
      )}

      {/* Grid: Attention Stats + Behavioral Journal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Weekly Attention Trends */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-6 shadow-sm">
            <h2 className="font-bold text-base text-[#111827] flex items-center gap-2 mb-2 font-['Instrument_Serif',Georgia,serif] text-xl">
              <Clock className="w-5 h-5 text-[#5c52e8]" />
              {patientName}&apos;s Weekly Focus Time (Minutes / Day)
            </h2>
            <p className="text-xs text-[#666778] mb-4">
              Recorded across structured Pomodoro focus sprints.
            </p>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={focusData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ded9d0" />
                  <XAxis dataKey="day" stroke="#666778" fontSize={12} />
                  <YAxis stroke="#666778" fontSize={12} unit="m" />
                  <Tooltip
                    formatter={(val: any) => [`${val} minutes`, "Focus"]}
                    contentStyle={{ borderRadius: 16, border: "2px solid #ded9d0", background: "#fffdf9", color: "#111827" }}
                  />
                  <Bar dataKey="minutes" fill="#5c52e8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 pt-4 border-t border-[#ded9d0] flex items-center justify-between text-xs text-[#666778]">
              <span>Average Daily Focus:</span>
              <span className="font-bold text-[#111827]">48 minutes</span>
            </div>
          </div>

          {/* Specialist Guidance */}
          <div className="bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-6 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5c52e8] mb-2">
              <Sparkles className="w-4 h-4" />
              Latest Guidance from ADHD Specialist
            </div>
            <div className="bg-[#f8f6f0] p-4 rounded-2xl border border-[#ded9d0] text-xs md:text-sm text-[#111827] leading-relaxed mb-3">
              &ldquo;Encourage {patientName} to use physical movement breaks (5 minutes) between focus blocks. Morning study sessions continue to yield highest attention endurance.&rdquo;
            </div>
          </div>
        </div>

        {/* Right Column: Caregiver Behavioral & Routine Journal */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-6 shadow-sm">
            <h2 className="font-bold text-base text-[#111827] flex items-center gap-2 mb-2 font-['Instrument_Serif',Georgia,serif] text-xl">
              <FileText className="w-5 h-5 text-[#5c52e8]" />
              Behavioral &amp; Routine Notes
            </h2>
            <p className="text-xs text-[#666778] mb-4">
              Share observations regarding medication timing, energy levels, and environmental triggers for specialist review.
            </p>

            <form onSubmit={handleAddNote} className="flex gap-2 mb-4">
              <input
                type="text"
                placeholder="Log a note (e.g. 'Took morning walk, settled into work easily')…"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-[#ded9d0] text-xs text-[#111827] bg-[#f8f6f0] focus:outline-none focus:border-[#5c52e8]"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#111827] hover:bg-[#24233a] text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Save</span>
              </button>
            </form>

            {successMsg && (
              <div className="mb-3 text-xs text-[#0d6f65] bg-[#eff8f4] border border-[#cbded8] p-2 rounded-xl flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0d6f65]" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="space-y-2">
              {notes.map((n, i) => (
                <div
                  key={i}
                  className="p-3 bg-[#f8f6f0] rounded-2xl border border-[#ded9d0] text-xs text-[#111827] flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#5c52e8] shrink-0 mt-0.5" />
                  <span>{n}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
