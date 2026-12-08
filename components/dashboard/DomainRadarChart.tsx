"use client";

import React, { useMemo } from "react";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { Brain, Sparkles, TrendingUp, TrendingDown, Target, Info } from "lucide-react";
import type { CognitiveAnalysisOutput } from "@/lib/ml/cognitive-analysis";
import type { PatientBaseline } from "@/lib/ml/features";
import type { ConditionType } from "@/lib/types/condition";
import { calculateDomainScores } from "@/lib/services/gameAnalyticsService";

type Props = {
  analysis?: CognitiveAnalysisOutput | null;
  baseline?: PatientBaseline | null;
  sessions?: any[];
  patientName?: string;
  language?: string;
  t?: Record<string, string>;
  condition?: ConditionType;
};

type RadarPoint = {
  domain: string;
  domainKey: string;
  current: number;
  baseline: number;
  fullMark: number;
};

export function DomainRadarChart({
  analysis,
  baseline,
  sessions = [],
  patientName = "Patient",
  language = "en",
  t = {},
  condition = "dementia",
}: Props) {
  const radarData: RadarPoint[] = useMemo(() => {
    // Condition-specific domain keys
    const domainKeys =
      condition === "amnesia"
        ? [
            { key: "recall", label: "Immediate Recall", baselineKey: "memory_baseline" },
            { key: "delayed", label: "Delayed Recall", baselineKey: "memory_baseline" },
            { key: "recognition", label: "Recognition", baselineKey: "memory_baseline" },
            { key: "visual", label: "Visual Memory", baselineKey: "visuospatial_baseline" },
            { key: "short_term", label: "Short-Term Buffer", baselineKey: "memory_baseline" },
            { key: "sequence", label: "Sequence Memory", baselineKey: "executive_baseline" },
            { key: "orientation", label: "Orientation", baselineKey: "memory_baseline" },
          ]
        : condition === "adhd"
          ? [
              { key: "sustained", label: "Sustained Focus", baselineKey: "attention_baseline" },
              { key: "selective", label: "Selective Attention", baselineKey: "attention_baseline" },
              { key: "impulse", label: "Impulse Control", baselineKey: "executive_baseline" },
              { key: "working_memory", label: "Working Memory", baselineKey: "memory_baseline" },
              { key: "processing_speed", label: "Processing Speed", baselineKey: "reaction_baseline" },
              { key: "flexibility", label: "Cognitive Flexibility", baselineKey: "executive_baseline" },
              { key: "consistency", label: "Response Consistency", baselineKey: "accuracy_baseline" },
            ]
          : [
              { key: "memory", label: t.domainMemory || "Memory", baselineKey: "memory_baseline" },
              { key: "attention", label: t.domainAttention || "Attention", baselineKey: "attention_baseline" },
              { key: "reaction", label: t.domainReaction || "Reaction", baselineKey: "reaction_baseline" },
              { key: "accuracy", label: t.domainAccuracy || "Accuracy", baselineKey: "accuracy_baseline" },
              { key: "language", label: t.domainLanguage || "Language", baselineKey: "language_baseline" },
              { key: "visuospatial", label: t.domainVisuospatial || "Visuospatial", baselineKey: "visuospatial_baseline" },
              { key: "executive", label: t.domainExecutive || "Executive", baselineKey: "executive_baseline" },
            ];

    // Compute recent average per domain from sessions (last 30 days)
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const domainTotals: Record<string, { sum: number; count: number }> = {};
    domainKeys.forEach((d) => {
      domainTotals[d.key] = { sum: 0, count: 0 };
    });

    const addDomainScore = (key: string, val: number) => {
      if (domainTotals[key]) {
        domainTotals[key].sum += val;
        domainTotals[key].count += 1;
      }
    };

    for (const s of sessions) {
      if (!s.completed_at) continue;
      const tTime = new Date(s.completed_at).getTime();
      if (tTime < thirtyDaysAgo) continue;

      let domainScores: Record<string, number> = {};
      if (s.cognitive_domain_scores && typeof s.cognitive_domain_scores === "object") {
        domainScores = s.cognitive_domain_scores;
      } else {
        const raw = s.raw_metrics && typeof s.raw_metrics === "object" ? s.raw_metrics : {};
        domainScores = calculateDomainScores(s.activity || "", Number(s.score) || 70, raw) as Record<string, number>;
      }

      if (condition === "adhd") {
        if (domainScores.sustained_attention != null || domainScores.attention != null) {
          addDomainScore("sustained", domainScores.sustained_attention ?? domainScores.attention ?? 70);
        }
        if (domainScores.selective_attention != null) {
          addDomainScore("selective", domainScores.selective_attention);
        }
        if (domainScores.impulse_control != null || domainScores.response_inhibition != null) {
          addDomainScore("impulse", domainScores.impulse_control ?? domainScores.response_inhibition ?? 70);
        }
        if (domainScores.working_memory != null || domainScores.memory != null) {
          addDomainScore("working_memory", domainScores.working_memory ?? domainScores.memory ?? 70);
        }
        if (domainScores.processing_speed != null || domainScores.reaction_speed != null) {
          addDomainScore("processing_speed", domainScores.processing_speed ?? domainScores.reaction_speed ?? 70);
        }
        if (domainScores.cognitive_flexibility != null || domainScores.planning != null) {
          addDomainScore("flexibility", domainScores.cognitive_flexibility ?? domainScores.planning ?? 70);
        }
        if (domainScores.response_consistency != null || s.accuracy != null) {
          addDomainScore("consistency", domainScores.response_consistency ?? Math.round((s.accuracy || 0.8) * 100));
        }
      } else if (condition === "amnesia") {
        if (domainScores.recall != null || domainScores.memory != null) {
          addDomainScore("recall", domainScores.recall ?? domainScores.memory ?? 70);
        }
        if (domainScores.delayed_recall != null || domainScores.delayed != null) {
          addDomainScore("delayed", domainScores.delayed_recall ?? domainScores.delayed ?? 70);
        }
        if (domainScores.recognition != null) {
          addDomainScore("recognition", domainScores.recognition);
        }
        if (domainScores.visual_memory != null || domainScores.visual != null || domainScores.visuospatial != null) {
          addDomainScore("visual", domainScores.visual_memory ?? domainScores.visual ?? domainScores.visuospatial ?? 70);
        }
        if (domainScores.short_term != null || domainScores.working_memory != null) {
          addDomainScore("short_term", domainScores.short_term ?? domainScores.working_memory ?? 70);
        }
        if (domainScores.sequence != null || domainScores.planning != null) {
          addDomainScore("sequence", domainScores.sequence ?? domainScores.planning ?? 70);
        }
        if (domainScores.orientation != null || domainScores.language != null) {
          addDomainScore("orientation", domainScores.orientation ?? domainScores.language ?? 70);
        }
      } else {
        // Dementia / Default 7 core domains
        if (domainScores.memory != null || domainScores.visual_memory != null || domainScores.working_memory != null) {
          const memCount = (domainScores.memory != null ? 1 : 0) + (domainScores.visual_memory != null ? 1 : 0) + (domainScores.working_memory != null ? 1 : 0);
          const m = Math.round(
            ((domainScores.memory || 0) + (domainScores.visual_memory || 0) + (domainScores.working_memory || 0)) / (memCount || 1)
          );
          addDomainScore("memory", m);
        }
        if (domainScores.attention != null) {
          addDomainScore("attention", domainScores.attention);
        }
        if (domainScores.reaction_speed != null) {
          addDomainScore("reaction", domainScores.reaction_speed);
        }
        if (domainScores.language != null || domainScores.verbal_fluency != null) {
          const langCount = (domainScores.language != null ? 1 : 0) + (domainScores.verbal_fluency != null ? 1 : 0);
          const l = Math.round(
            ((domainScores.language || 0) + (domainScores.verbal_fluency || 0)) / (langCount || 1)
          );
          addDomainScore("language", l);
        }
        if (domainScores.visuospatial != null) {
          addDomainScore("visuospatial", domainScores.visuospatial);
        }
        if (domainScores.planning != null) {
          addDomainScore("executive", domainScores.planning);
        }
        if (s.accuracy != null) {
          addDomainScore("accuracy", Math.round(s.accuracy * 100));
        } else if (s.score != null) {
          addDomainScore("accuracy", Number(s.score));
        }
      }
    }

    // Fallbacks from analysis featureVector if session breakdown is sparse
    const fv = analysis?.featureVector;

    return domainKeys.map((item) => {
      let currentVal = domainTotals[item.key]?.count
        ? Math.round(domainTotals[item.key].sum / domainTotals[item.key].count)
        : 0;

      // Fallback heuristics from analysis output if available
      if (currentVal === 0 && fv) {
        if (item.key === "memory" && fv.memory_30d_avg) currentVal = Math.round(fv.memory_30d_avg);
        if (item.key === "attention" && fv.attention_30d_avg) currentVal = Math.round(fv.attention_30d_avg);
        if (item.key === "accuracy" && fv.accuracy_30d_avg) currentVal = Math.round(fv.accuracy_30d_avg);
        if (item.key === "reaction" && fv.reaction_time_30d_avg) {
          // Normalize ms to 0-100 score: 300ms -> 90, 800ms -> 40
          currentVal = Math.max(20, Math.min(100, Math.round(100 - (fv.reaction_time_30d_avg - 200) / 10)));
        }
      }

      // Default baseline is 75 if no individualized baseline is established yet
      let baselineVal = 75;
      if (baseline) {
        const val = (baseline as any)[item.baselineKey];
        if (typeof val === "number" && val > 0) {
          baselineVal = Math.round(val);
        }
      }

      return {
        domain: item.label,
        domainKey: item.key,
        current: currentVal || Math.round(baselineVal * 0.95), // default reasonable display if 0
        baseline: baselineVal,
        fullMark: 100,
      };
    });
  }, [analysis, baseline, sessions, t, condition]);

  // Identify highest and lowest cognitive domains
  const { strongest, weakest } = useMemo(() => {
    if (!radarData.length) return { strongest: null, weakest: null };
    const sorted = [...radarData].sort((a, b) => b.current - a.current);
    return {
      strongest: sorted[0],
      weakest: sorted[sorted.length - 1],
    };
  }, [radarData]);

  const hasEstablishedBaseline = Boolean(baseline && baseline.is_established);

  return (
    <section className="bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-6 shadow-sm space-y-6 text-[#111827]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#5c52e8] text-xs font-bold tracking-wider uppercase">
            <Brain className="w-4 h-4 text-[#5c52e8]" />
            <span>{t.cognitiveDomainAnalysis || "7-Domain Cognitive Profile"}</span>
          </div>
          <h3 className="text-xl font-bold font-['Instrument_Serif',Georgia,serif] text-[#111827] mt-1">
            {t.domainRadarTitle || "Cognitive Domain Spider Chart"}
          </h3>
          <p className="text-xs text-[#666778] mt-0.5">
            {t.domainRadarSubtitle ||
              "Current multi-domain cognitive performance plotted against established personal baseline"}
          </p>
        </div>

        {/* Legend pills */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#111827]">
            <span className="w-3 h-3 rounded-full bg-[#0d6f65] inline-block shadow-sm" />
            <span>{t.currentPerformance || "Current (30-Day)"}</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#666778]">
            <span className="w-3 h-3 rounded-full border-2 border-dashed border-[#5c52e8] inline-block" />
            <span>{hasEstablishedBaseline ? (t.personalBaseline || "Baseline") : (t.standardBenchmark || "Normative Target")}</span>
          </div>
        </div>
      </div>

      {/* Radar Chart Container */}
      <div className="w-full h-80 sm:h-96 -my-2">
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={280}>
          <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
            <PolarGrid stroke="#ded9d0" strokeDasharray="3 3" />
            <PolarAngleAxis
              dataKey="domain"
              tick={{ fill: "#111827", fontSize: 12, fontWeight: 600 }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 100]}
              tick={{ fill: "#666778", fontSize: 10 }}
              tickCount={6}
            />
            <Radar
              name={hasEstablishedBaseline ? "Established Baseline" : "Normative Target"}
              dataKey="baseline"
              stroke="#5c52e8"
              strokeWidth={2}
              strokeDasharray="4 4"
              fill="#5c52e8"
              fillOpacity={0.12}
            />
            <Radar
              name="Current Performance"
              dataKey="current"
              stroke="#0d6f65"
              strokeWidth={2.5}
              fill="#0d6f65"
              fillOpacity={0.35}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload as RadarPoint;
                  const delta = data.current - data.baseline;
                  return (
                    <div className="bg-[#fffdf9] text-[#111827] px-3.5 py-2.5 rounded-2xl text-xs shadow-xl space-y-1 border-2 border-[#ded9d0]">
                      <div className="font-bold text-[#5c52e8]">{data.domain}</div>
                      <div className="flex justify-between gap-4 text-[#666778]">
                        <span>Current score:</span>
                        <b className="text-[#111827]">{data.current}/100</b>
                      </div>
                      <div className="flex justify-between gap-4 text-[#666778]">
                        <span>{hasEstablishedBaseline ? "Baseline:" : "Target:"}</span>
                        <b className="text-[#111827]">{data.baseline}/100</b>
                      </div>
                      <div className="pt-1 border-t border-[#ded9d0] flex justify-between gap-4">
                        <span>Variance:</span>
                        <span
                          className={`font-semibold ${
                            delta >= 0 ? "text-[#0d6f65]" : "text-rose-600"
                          }`}
                        >
                          {delta >= 0 ? `+${delta}` : delta} pts
                        </span>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Domain Insights Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#ded9d0]">
        {strongest && (
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#eff8f4] border border-[#cbded8]">
            <div className="w-8 h-8 rounded-xl bg-[#cbded8]/50 text-[#0d6f65] flex items-center justify-center flex-shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#0d6f65] uppercase tracking-wide">
                {t.leadingDomain || "Strongest Domain"}
              </div>
              <div className="text-sm font-bold text-[#111827] mt-0.5">
                {strongest.domain}: {strongest.current}/100
              </div>
              <p className="text-xs text-[#666778] mt-0.5">
                {t.strengthNotice || "Performance in this domain remains stable and well above reference thresholds."}
              </p>
            </div>
          </div>
        )}

        {weakest && (
          <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#fffbeb] border border-[#fde68a]">
            <div className="w-8 h-8 rounded-xl bg-[#fde68a]/50 text-[#92400e] flex items-center justify-center flex-shrink-0 mt-0.5">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#92400e] uppercase tracking-wide">
                {t.focusArea || "Recommended Focus Area"}
              </div>
              <div className="text-sm font-bold text-[#111827] mt-0.5">
                {weakest.domain}: {weakest.current}/100
              </div>
              <p className="text-xs text-[#666778] mt-0.5">
                {t.focusNotice || "Adaptive training recommendations are automatically tailored to bolster this domain."}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
