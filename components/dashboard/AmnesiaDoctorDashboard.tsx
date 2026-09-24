"use client";

import React, { useState } from "react";
import {
  Brain,
  Stethoscope,
  Users,
  Calendar,
  Clock,
  CheckCircle2,
  TrendingUp,
  Activity,
  FileText,
  Search,
  Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

interface Props {
  doctorName?: string;
  onOpenAppointments?: () => void;
  onSignOut?: () => void;
}

export function AmnesiaDoctorDashboard({
  doctorName = "Doctor",
  onOpenAppointments,
  onSignOut,
}: Props) {
  const [selectedPatient, setSelectedPatient] = useState("Eleanor Vance");

  const recallTrajectory = [
    { week: "Wk 1", faceRecall: 52, storyRecall: 48, autobiographical: 40 },
    { week: "Wk 2", faceRecall: 58, storyRecall: 54, autobiographical: 45 },
    { week: "Wk 3", faceRecall: 65, storyRecall: 60, autobiographical: 55 },
    { week: "Wk 4", faceRecall: 72, storyRecall: 68, autobiographical: 62 },
    { week: "Wk 5", faceRecall: 78, storyRecall: 74, autobiographical: 70 },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Banner */}
      <div className="bg-gradient-to-r from-[#0d2f35] via-[#153f45] to-[#1c555c] text-white p-6 sm:p-8 rounded-3xl shadow-lg border border-[#2b6d75]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-wider mb-2">
              <Stethoscope className="w-3.5 h-3.5 text-emerald-400" />
              Amnesia Clinical Doctor Portal
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold font-['Instrument_Serif',Georgia,serif]">
              Clinical Workspace &bull; Dr. {doctorName}
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-xl">
              Track autobiographical recall recovery, review face-name recognition trajectories, and evaluate diagnostic progress.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {onOpenAppointments && (
              <button
                type="button"
                onClick={onOpenAppointments}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm transition-colors border border-white/15 flex items-center gap-2"
              >
                <Calendar className="w-4 h-4 text-emerald-300" />
                <span>Appointments</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Grid: Patient Overview + Trajectory Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border-2 border-[#ded9d0] rounded-3xl p-5 shadow-sm">
            <h2 className="font-bold text-lg text-[#111827] flex items-center gap-2 mb-4 font-['Instrument_Serif',Georgia,serif]">
              <Users className="w-5 h-5 text-emerald-700" />
              Amnesia Patients
            </h2>

            <div className="space-y-2">
              {[
                { name: "Eleanor Vance", age: 67, type: "Retrograde", progress: "+24%" },
                { name: "Robert Chen", age: 54, type: "Anterograde", progress: "+18%" },
              ].map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => setSelectedPatient(p.name)}
                  className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all flex items-center justify-between ${
                    selectedPatient === p.name
                      ? "border-emerald-600 bg-emerald-50 text-emerald-950 font-semibold"
                      : "border-[#ded9d0] bg-[#f8f6f0] hover:border-emerald-500 text-[#111827]"
                  }`}
                >
                  <div>
                    <div className="font-bold text-sm">{p.name}</div>
                    <div className="text-xs text-[#666778]">Age {p.age} &bull; {p.type}</div>
                  </div>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                    {p.progress}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border-2 border-[#ded9d0] rounded-3xl p-6 md:p-8 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-[#111827] font-['Instrument_Serif',Georgia,serif]">
                  {selectedPatient} &bull; Memory Recovery Trajectory
                </h2>
                <p className="text-xs text-[#666778] mt-0.5">
                  5-week longitudinal tracking across face-name, story, and autobiographical recall tests.
                </p>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={recallTrajectory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                  <XAxis dataKey="week" stroke="#888" fontSize={12} />
                  <YAxis stroke="#888" fontSize={12} domain={[30, 100]} unit="%" />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #ded9d0" }} />
                  <Line type="monotone" dataKey="faceRecall" name="Face-Name Recognition" stroke="#059669" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="storyRecall" name="Story Recall" stroke="#0284c7" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="autobiographical" name="Autobiographical Anchors" stroke="#7c3aed" strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-6 pt-4 border-t border-[#f0ece3] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-[#f8f6f0] rounded-xl border border-[#ded9d0]">
                <div className="text-[#666778]">Face-Name Score:</div>
                <div className="text-base font-bold text-emerald-800">78% (+26 pts)</div>
              </div>
              <div className="p-3 bg-[#f8f6f0] rounded-xl border border-[#ded9d0]">
                <div className="text-[#666778]">Story Recall Score:</div>
                <div className="text-base font-bold text-sky-800">74% (+26 pts)</div>
              </div>
              <div className="p-3 bg-[#f8f6f0] rounded-xl border border-[#ded9d0]">
                <div className="text-[#666778]">Autobiographical:</div>
                <div className="text-base font-bold text-purple-800">70% (+30 pts)</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
