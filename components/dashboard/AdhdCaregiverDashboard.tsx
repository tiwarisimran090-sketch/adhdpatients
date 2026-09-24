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
}

export function AdhdCaregiverDashboard({
  patientName = "Alex",
  caregiverName = "Caregiver",
  onOpenAppointments,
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
      {/* Banner */}
      <div className="bg-gradient-to-r from-[#171e2e] via-[#212445] to-[#2b1f48] text-white p-6 sm:p-8 rounded-3xl shadow-lg border border-[#3e3b5e]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold uppercase tracking-wider mb-2">
              <HeartHandshake className="w-3.5 h-3.5 text-indigo-400" />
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
                <Calendar className="w-4 h-4 text-indigo-300" />
                <span>Specialist Visits</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Grid: Attention Stats + Behavioral Journal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Weekly Attention Trends */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border-2 border-[#ded9d0] rounded-3xl p-6 shadow-sm">
            <h2 className="font-bold text-base text-[#111827] flex items-center gap-2 mb-2">
              <Clock className="w-5 h-5 text-[#5c52e8]" />
              {patientName}&apos;s Weekly Focus Time (Minutes / Day)
            </h2>
            <p className="text-xs text-[#666778] mb-4">
              Recorded across structured Pomodoro focus sprints.
            </p>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={focusData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                  <XAxis dataKey="day" stroke="#888" fontSize={12} />
                  <YAxis stroke="#888" fontSize={12} unit="m" />
                  <Tooltip
                    formatter={(val: any) => [`${val} minutes`, "Focus"]}
                    contentStyle={{ borderRadius: 12, border: "1px solid #ded9d0" }}
                  />
                  <Bar dataKey="minutes" fill="#5c52e8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 pt-4 border-t border-[#f0ece3] flex items-center justify-between text-xs text-[#666778]">
              <span>Average Daily Focus:</span>
              <span className="font-bold text-[#111827]">48 minutes</span>
            </div>
          </div>

          {/* Specialist Guidance */}
          <div className="bg-[#f8f6f0] border-2 border-[#cbded8] rounded-3xl p-6 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5c52e8] mb-2">
              <Sparkles className="w-4 h-4" />
              Latest Guidance from ADHD Specialist
            </div>
            <div className="bg-white p-4 rounded-2xl border border-[#ded9d0] text-xs md:text-sm text-[#24233a] leading-relaxed mb-3">
              &ldquo;Encourage {patientName} to use physical movement breaks (5 minutes) between focus blocks. Morning study sessions continue to yield highest attention endurance.&rdquo;
            </div>
          </div>
        </div>

        {/* Right Column: Caregiver Behavioral & Routine Journal */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border-2 border-[#ded9d0] rounded-3xl p-6 shadow-sm">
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
                className="flex-1 px-4 py-2.5 rounded-xl border border-[#cbded8] text-xs text-[#111827] bg-[#f8f6f0] focus:outline-none focus:border-[#5c52e8]"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#111827] hover:bg-[#5c52e8] text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Save</span>
              </button>
            </form>

            {successMsg && (
              <div className="mb-3 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 p-2 rounded-xl flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="space-y-2">
              {notes.map((n, i) => (
                <div
                  key={i}
                  className="p-3 bg-[#f8f6f0] rounded-2xl border border-[#ded9d0] text-xs text-[#24233a] flex items-start gap-2.5"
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
