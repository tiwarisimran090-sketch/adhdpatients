"use client";

import React, { useState } from "react";
import {
  Brain,
  Images,
  Users,
  Calendar,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  Play,
  RotateCcw,
  Volume2,
  Heart,
  Award,
} from "lucide-react";

interface Props {
  patientName?: string;
  onLaunchGame?: (gameName: string) => void;
  onOpenAssistant?: () => void;
  onSignOut?: () => void;
}

export function AmnesiaPatientDashboard({
  patientName = "Patient",
  onLaunchGame,
  onOpenAssistant,
  onSignOut,
}: Props) {
  // Daily Memory Recall Check-in
  const [dailyAnswered, setDailyAnswered] = useState(false);
  const [selectedRecall, setSelectedRecall] = useState<string | null>(null);

  const sampleMemories = [
    {
      title: "Family Trip to Shillong Peak",
      date: "Spring 2024",
      relationship: "With Maya & David",
      detail: "We watched the sunset across the mist and had warm spiced tea.",
      tag: "Family Vacation",
    },
    {
      title: "Granddaughter Ananya's 5th Birthday",
      date: "August 2025",
      relationship: "Granddaughter",
      detail: "She wore a yellow paper crown and sang the garden song for everyone.",
      tag: "Celebration",
    },
    {
      title: "Our First Home on Pine Grove Road",
      date: "1998 - Present",
      relationship: "Home & Garden",
      detail: "Where the lilac bushes bloom every April near the front porch.",
      tag: "Home Milestones",
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Banner */}
      <div className="bg-gradient-to-r from-[#0d2f35] via-[#153f45] to-[#1c555c] text-white p-6 sm:p-8 rounded-3xl shadow-lg border border-[#2b6d75]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-wider mb-2">
              <Brain className="w-3.5 h-3.5 text-emerald-400" />
              Amnesia Memory Reinforcement Workspace
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold font-['Instrument_Serif',Georgia,serif]">
              Welcome, {patientName}
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-xl">
              Reinforce autobiographical memories, practice face-name recognition, and explore your personal story albums.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-sm font-bold">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              <span>3 Memories Rehearsed Today</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Daily Autobiographical Anchor + Memory Exercises */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Daily Memory Rehearsal Card */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border-2 border-[#ded9d0] rounded-3xl p-6 md:p-8 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md">
                Daily Autobiographical Recall
              </div>
              <span className="text-xs text-[#666778]">Memory Milestone</span>
            </div>

            <h2 className="text-xl font-bold text-[#111827] mb-2 font-['Instrument_Serif',Georgia,serif]">
              Who came by to visit you yesterday afternoon?
            </h2>
            <p className="text-xs text-[#666778] mb-6">
              Gentle recall exercise to solidify recent memory continuity.
            </p>

            <div className="space-y-2.5 mb-6">
              {[
                { id: "a", name: "David and little Ananya with homemade cookies" },
                { id: "b", name: "Dr. Roy for a routine health checkup" },
                { id: "c", name: "Neighbor Mr. Sharma with fresh garden mint" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setSelectedRecall(opt.id);
                    setDailyAnswered(true);
                  }}
                  className={`w-full p-4 rounded-2xl border-2 text-left transition-all flex items-center justify-between ${
                    selectedRecall === opt.id
                      ? "border-emerald-600 bg-emerald-50 text-emerald-950 font-semibold"
                      : "border-[#ded9d0] bg-[#f8f6f0] hover:border-emerald-500 text-[#111827]"
                  }`}
                >
                  <span className="text-sm">{opt.name}</span>
                  {selectedRecall === opt.id && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  )}
                </button>
              ))}
            </div>

            {dailyAnswered && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Wonderful! David and Ananya visited at 3:30 PM yesterday. Memory logged.
                </span>
              </div>
            )}
          </div>

          {/* Memory-Oriented Cognitive Games */}
          <div className="bg-white border-2 border-[#ded9d0] rounded-3xl p-6 shadow-sm">
            <h2 className="font-bold text-base text-[#111827] flex items-center gap-2 mb-2 font-['Instrument_Serif',Georgia,serif] text-xl">
              <Brain className="w-5 h-5 text-emerald-700" />
              Memory Recall Exercises
            </h2>
            <p className="text-xs text-[#666778] mb-4">
              Strengthen associative recall and recognition pathways.
            </p>

            <div className="space-y-2.5">
              {[
                { name: "Face-Name Recognition", desc: "Recognize family members and associate their names", icon: "Users" },
                { name: "Story Recall", desc: "Listen to a short tale and recall details", icon: "BookOpen" },
                { name: "Photo Memories", desc: "View family snapshots and remember dates/places", icon: "Images" },
                { name: "Sequence Steps", desc: "Rebuild familiar multi-step routines in order", icon: "ListOrdered" },
              ].map((game) => (
                <button
                  key={game.name}
                  type="button"
                  onClick={() => onLaunchGame && onLaunchGame(game.name)}
                  className="w-full p-3.5 rounded-2xl bg-[#f8f6f0] hover:bg-emerald-50 border border-[#cbded8] hover:border-emerald-600 text-left transition-all flex items-center justify-between group"
                >
                  <div>
                    <div className="font-bold text-sm text-[#111827] group-hover:text-emerald-900">
                      {game.name}
                    </div>
                    <div className="text-xs text-[#666778] mt-0.5">{game.desc}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#666778] group-hover:translate-x-1 group-hover:text-emerald-700 transition-all" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Personal Memories Album */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border-2 border-[#ded9d0] rounded-3xl p-6 md:p-8 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-[#111827] font-['Instrument_Serif',Georgia,serif] flex items-center gap-2">
                  <Images className="w-6 h-6 text-emerald-700" />
                  Personal Memories Album
                </h2>
                <p className="text-xs text-[#666778] mt-0.5">
                  Autobiographical anchors verified and curated by your family care circle.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {sampleMemories.map((mem, i) => (
                <div
                  key={i}
                  className="p-5 rounded-2xl bg-[#f8f6f0] border border-[#ded9d0] hover:border-emerald-600 transition-all shadow-sm"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900">
                      {mem.tag}
                    </span>
                    <span className="text-xs font-semibold text-[#666778] flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {mem.date}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-[#111827] mb-1 font-['Instrument_Serif',Georgia,serif]">
                    {mem.title}
                  </h3>
                  <div className="text-xs text-emerald-800 font-medium mb-2">
                    People: {mem.relationship}
                  </div>
                  <p className="text-xs sm:text-sm text-[#666778] leading-relaxed">
                    &ldquo;{mem.detail}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
