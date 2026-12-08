"use client";

import React, { useState } from "react";
import {
  HeartHandshake,
  Images,
  Plus,
  Calendar,
  Sparkles,
  CheckCircle2,
  FileText,
  User,
  Trash2,
} from "lucide-react";

interface Props {
  patientName?: string;
  caregiverName?: string;
  onOpenAppointments?: () => void;
  showBanner?: boolean;
}

export function AmnesiaCaregiverDashboard({
  patientName = "Patient",
  caregiverName = "Caregiver",
  onOpenAppointments,
  showBanner = true,
}: Props) {
  const [memories, setMemories] = useState([
    {
      id: "1",
      title: "Family Trip to Shillong Peak",
      date: "Spring 2024",
      people: "Maya & David",
      notes: "Sunset across the mist, warm spiced tea at the hillside stall.",
    },
    {
      id: "2",
      title: "Granddaughter Ananya's 5th Birthday",
      date: "August 2025",
      people: "Ananya, Family",
      notes: "Yellow paper crown, sang garden song for everyone.",
    },
  ]);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [people, setPeople] = useState("");
  const [notes, setNotes] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setMemories([
      {
        id: Date.now().toString(),
        title: title.trim(),
        date: date.trim() || "Recent",
        people: people.trim() || "Family",
        notes: notes.trim(),
      },
      ...memories,
    ]);

    setTitle("");
    setDate("");
    setPeople("");
    setNotes("");
    setSavedMsg("New memory card added to patient's personal recall album!");
    setTimeout(() => setSavedMsg(""), 3500);
  };

  const handleDelete = (id: string) => {
    setMemories(memories.filter((m) => m.id !== id));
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
                Amnesia Caregiver Portal
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold font-['Instrument_Serif',Georgia,serif]">
                Memory Curation for {patientName}
              </h1>
              <p className="text-sm text-slate-300 mt-1 max-w-xl">
                Curate autobiographical memory cards, log daily recognition milestones, and assist with personalized memory reconstruction.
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
                  <span>Doctor Appointments</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#ded9d0] pb-4">
          <div>
            <p className="eyebrow text-[#5c52e8] text-xs font-bold uppercase tracking-wider">
              Caregiver Memory Workspace
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold font-['Instrument_Serif',Georgia,serif] text-[#111827] mt-1">
              Autobiographical Curation &amp; Story Cards
            </h2>
          </div>
          <p className="text-xs text-[#666778]">
            Add personal story cards and family details to reinforce the patient&apos;s memory album.
          </p>
        </div>
      )}

      {/* Grid: Form to Add Memory + Current Memories List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Memory Builder */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-6 md:p-8 shadow-sm">
            <h2 className="text-xl font-bold text-[#111827] flex items-center gap-2 mb-2 font-['Instrument_Serif',Georgia,serif]">
              <Plus className="w-5 h-5 text-[#5c52e8]" />
              Add Autobiographical Memory
            </h2>
            <p className="text-xs text-[#666778] mb-6">
              Create a vivid memory anchor with people, dates, and sensory details for {patientName} to practice.
            </p>

            <form onSubmit={handleAddMemory} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#111827] mb-1">
                  Memory Title / Milestone
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Maya's Graduation in Kolkata"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#ded9d0] text-xs text-[#111827] bg-[#f8f6f0] focus:outline-none focus:border-[#5c52e8]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#111827] mb-1">
                    Date / Year
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. October 2023"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#ded9d0] text-xs text-[#111827] bg-[#f8f6f0] focus:outline-none focus:border-[#5c52e8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#111827] mb-1">
                    People Present
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Daughter Maya, David"
                    value={people}
                    onChange={(e) => setPeople(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#ded9d0] text-xs text-[#111827] bg-[#f8f6f0] focus:outline-none focus:border-[#5c52e8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#111827] mb-1">
                  Sensory &amp; Emotional Details
                </label>
                <textarea
                  rows={3}
                  placeholder="What happened? What were they wearing? Key sounds or scents?"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#ded9d0] text-xs text-[#111827] bg-[#f8f6f0] focus:outline-none focus:border-[#5c52e8]"
                />
              </div>

              {savedMsg && (
                <div className="text-xs text-[#0d6f65] bg-[#eff8f4] border border-[#cbded8] p-2.5 rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0d6f65]" />
                  <span>{savedMsg}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#111827] hover:bg-[#24233a] text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Save Memory to Patient Album</span>
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Curated Memories */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-6 md:p-8 shadow-sm">
            <h2 className="text-xl font-bold text-[#111827] flex items-center gap-2 mb-2 font-['Instrument_Serif',Georgia,serif]">
              <Images className="w-5 h-5 text-[#5c52e8]" />
              Active Memory Anchors ({memories.length})
            </h2>
            <p className="text-xs text-[#666778] mb-6">
              These memories are featured in {patientName}&apos;s daily recall exercises.
            </p>

            <div className="space-y-3">
              {memories.map((m) => (
                <div
                  key={m.id}
                  className="p-4 bg-[#f8f6f0] rounded-2xl border border-[#ded9d0] flex items-start justify-between gap-4"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-sm text-[#111827]">{m.title}</span>
                      <span className="text-[11px] font-semibold text-[#5c52e8] bg-[#ebe9ff] px-2 py-0.5 rounded-full">
                        {m.date}
                      </span>
                    </div>
                    <div className="text-xs text-[#666778] mb-1">People: {m.people}</div>
                    <p className="text-xs text-[#24233a] leading-relaxed">&ldquo;{m.notes}&rdquo;</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(m.id)}
                    className="text-[#666778] hover:text-rose-600 p-1.5 rounded-lg"
                    aria-label="Delete memory"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
