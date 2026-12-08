import { env, context, withRuntime } from "@/lib/server/runtime";
import { predictDifficulty } from "../../../lib/ml/adaptive-difficulty";
import { recommendGame } from "../../../lib/ml/recommendation";
import { buildCognitiveSeries } from "../../../lib/ml/time-series";
import { buildDecisionHistory } from "../../../lib/ml/decision-history";
import { buildClinicalRiskTimeline } from "../../../lib/ml/clinical-risk";
import { evaluateGeofence } from "../../../lib/safety/geofence";
import { dispatchSosAlert } from "../../../lib/safety/sos";
import { normalizeGameSession } from "../../../lib/services/gameAnalyticsService";
import { validateDailyActivityInput, calculateActivityTrends, type DailyActivityLog } from "../../../lib/services/activityService";
import { generateCognitiveAnalysis } from "../../../lib/ml/cognitive-analysis";
import type { PatientBaseline } from "../../../lib/ml/features";
import { recommendAmnesiaActivity } from "@/lib/amnesia/recommendationEngine";
import { computeAmnesiaFactorScores } from "@/lib/amnesia/scoringService";
import { RuleBasedAdhdRecommendationEngine } from "@/lib/adhd/recommendationEngine";
import type { FactorScores } from "@/lib/adhd/types";
import type { ConditionType } from "@/lib/types/condition";

const GAME_NAMES = [
  "Family Recognition",
  "Mahjong Memories",
  "Sequence Steps",
  "Word Trail",
  "Pattern Recall",
  "Grid Sequence",
  "Word Scramble",
  "Reaction Time",
  "Color Recall",
  "Copy The Drawing",
  "Name The Picture",
  "Category Challenge",
  "Story Recall",
  "Describe The Scene",
  "Find The Way",
  "Photo Memories",
  "What Changed?",
  "Picture Path",
];

type Profile = {
  email: string;
  display_name: string;
  role: "patient" | "caregiver" | "doctor" | "specialist";
  preferred_language: string;
  patient_code: string;
  linked_patient_email: string | null;
  consent_accepted: number;
};
type PatientDetails = {
  date_of_birth: string;
  gender: string;
  height_cm: number | null;
  weight_kg: number | null;
  blood_group: string;
  home_address: string;
  caregiver_name: string;
  caregiver_phone: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  doctor_name: string;
  doctor_phone: string;
  clinic_name: string;
  last_appointment: string;
  next_appointment: string;
  medications: string;
  allergies: string;
  medical_conditions: string;
  accessibility_needs: string;
  emergency_instructions: string;
  favorite_activities: string;
  favorite_food: string;
  favorite_music: string;
  daily_routine: string;
  comfort_notes: string;
  distress_triggers: string;
  caregiver_notes: string;
  help_instructions: string;
  callmebot_api_key: string;
  profile_photo_key: string | null;
  updated_at: string;
  updated_by: string;
};
const EMPTY_PATIENT_DETAILS: PatientDetails = {
  date_of_birth: "", gender: "", height_cm: null, weight_kg: null,
  blood_group: "", home_address: "", caregiver_name: "", caregiver_phone: "",
  emergency_contact_name: "", emergency_contact_phone: "", doctor_name: "",
  doctor_phone: "", clinic_name: "", last_appointment: "", next_appointment: "",
  medications: "", allergies: "", medical_conditions: "", accessibility_needs: "",
  emergency_instructions: "", favorite_activities: "", favorite_food: "",
  favorite_music: "", daily_routine: "", comfort_notes: "", distress_triggers: "",
  caregiver_notes: "", help_instructions: "", callmebot_api_key: "", profile_photo_key: null,
  updated_at: "", updated_by: "",
};
function codeFor(email: string) {
  let hash = 0;
  for (const c of email) hash = ((hash << 5) - hash + c.charCodeAt(0)) | 0;
  return `NV-${Math.abs(hash).toString(36).toUpperCase().slice(0, 6).padStart(6, "0")}`;
}
function doctorCodeFor(email: string) {
  return `DR-${codeFor(`doctor:${email}`).slice(3)}`;
}
function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number) {
  const radians = (value: number) => (value * Math.PI) / 180;
  const dLat = radians(lat2 - lat1);
  const dLng = radians(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function requireProfile() {
  const verified = context().user;
  const user = { email: verified.id, displayName: String(verified.user_metadata?.full_name || verified.email?.split("@")[0] || "Neurovia user") };
  let profile = await env.DB.prepare("SELECT * FROM profiles WHERE email=?")
    .bind(user.email)
    .first<Profile>();
  if (!profile) {
    const now = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO profiles (email,display_name,role,preferred_language,patient_code,consent_accepted,created_at,updated_at) VALUES (?,?,'patient','en',?,0,?,?) ON CONFLICT(email) DO NOTHING`,
    )
      .bind(user.email, user.displayName, `NV-${crypto.randomUUID().replaceAll("-", "").toUpperCase()}`, now, now)
      .run();
    profile = await env.DB.prepare("SELECT * FROM profiles WHERE email=?")
      .bind(user.email)
      .first<Profile>();
  }
  if (profile?.role === "caregiver") {
    const link = await env.DB.prepare("SELECT patient_id FROM caregiver_patient_links WHERE caregiver_id=? AND status='active' ORDER BY id DESC LIMIT 1").bind(user.email).first<{patient_id:string}>();
    profile.linked_patient_email = link?.patient_id || null;
  }
  return { user, profile: profile! };
}
const patientFor = (p: Profile) =>
  p.role === "caregiver" ? p.linked_patient_email : p.role === "patient" ? p.email : null;

async function handleGET(request: Request) {
  const auth = await requireProfile();
  if (!auth)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  const url = new URL(request.url);
  const requestedPatient = url.searchParams.get("patientEmail");
  let patientEmail = patientFor(auth.profile);
  if (!patientEmail && auth.profile.role === "doctor" && requestedPatient) {
    const isLinked = await env.DB.prepare(
      "SELECT 1 FROM doctor_patient_links WHERE doctor_email=? AND patient_email=? AND status='active'",
    )
      .bind(auth.user.email, requestedPatient)
      .first();
    if (isLinked) {
      patientEmail = requestedPatient;
    }
  }
  const [
    doctorProfile,
    doctorPatients,
    doctorDirectory,
    reminderRows,
    sessionRows,
    progressRows,
    patient,
    rawDetails,
    familyRows,
    memoryRows,
    notifications,
    doctorLink,
    appointments,
    safetyZone,
    lastLocation,
    safetyAlerts,
    activityLogs,
    baselineRow,
    analysisHistoryRows,
    burnoutRows,
    speechRows,
    careLinksRows,
  ] = await Promise.all([
    (auth.profile.role === "doctor" || auth.profile.role === "specialist")
      ? env.DB.prepare("SELECT registration_number,hpr_id,specialty,clinic_name,city,state,phone,bio,verification_status,doctor_code,updated_at FROM doctor_profiles WHERE doctor_email=?").bind(auth.user.email).first()
      : Promise.resolve(null),
    (auth.profile.role === "doctor" || auth.profile.role === "specialist")
      ? env.DB.prepare(`SELECT l.patient_email,l.caregiver_email,l.status,p.display_name,p.patient_code
          FROM doctor_patient_links l JOIN profiles p ON p.email=l.patient_email
          WHERE l.doctor_email=? AND l.status='active' ORDER BY p.display_name`).bind(auth.user.email).all()
      : Promise.resolve({ results: [] }),
    auth.profile.role === "caregiver"
      ? env.DB.prepare(`SELECT d.doctor_email,d.registration_number,d.hpr_id,d.specialty,d.clinic_name,d.city,d.state,d.bio,d.verification_status,d.doctor_code,p.display_name
          FROM doctor_profiles d JOIN profiles p ON p.email=d.doctor_email
          WHERE TRIM(d.registration_number)<>'' ORDER BY CASE d.verification_status WHEN 'verified' THEN 0 ELSE 1 END,p.display_name LIMIT 100`).all()
      : Promise.resolve({ results: [] }),
    patientEmail
      ? env.DB.prepare("SELECT * FROM reminders WHERE patient_email=? ORDER BY due_at ASC").bind(patientEmail).all()
      : Promise.resolve({ results: [] }),
    patientEmail
      ? env.DB.prepare("SELECT * FROM activity_sessions WHERE patient_email=? ORDER BY completed_at DESC LIMIT 500").bind(patientEmail).all()
      : Promise.resolve({ results: [] }),
    patientEmail
      ? env.DB.prepare("SELECT activity,level,best_score,plays FROM game_progress WHERE patient_email=?").bind(patientEmail).all<{
          activity: string;
          level: number;
          best_score: number;
          plays: number;
        }>()
      : Promise.resolve({ results: [] }),
    patientEmail
      ? env.DB.prepare("SELECT display_name,patient_code,preferred_language,consent_accepted FROM profiles WHERE email=?").bind(patientEmail).first()
      : Promise.resolve(null),
    patientEmail
      ? env.DB.prepare("SELECT * FROM patient_details WHERE patient_email=?").bind(patientEmail).first<Record<string, unknown>>()
      : Promise.resolve(null),
    patientEmail
      ? env.DB.prepare("SELECT id,name,relationship,notes FROM family_members WHERE patient_email=? ORDER BY id DESC").bind(patientEmail).all()
      : Promise.resolve({ results: [] }),
    patientEmail
      ? env.DB.prepare("SELECT id,kind,title,description,happened_on,family_member,content_type,created_at FROM memory_items WHERE patient_email=? AND kind='photo' ORDER BY COALESCE(happened_on,created_at) DESC LIMIT 24").bind(patientEmail).all()
      : Promise.resolve({ results: [] }),
    auth.profile.role === "caregiver"
      ? env.DB.prepare("SELECT id,kind,message,created_at,read_at FROM care_notifications WHERE caregiver_email=? ORDER BY created_at DESC LIMIT 50").bind(auth.user.email).all()
      : Promise.resolve({ results: [] }),
    patientEmail
      ? env.DB.prepare(`SELECT l.doctor_email,l.status,d.registration_number,d.hpr_id,d.specialty,d.clinic_name,d.city,d.state,d.phone,d.bio,d.verification_status,d.doctor_code,p.display_name
          FROM doctor_patient_links l JOIN doctor_profiles d ON d.doctor_email=l.doctor_email JOIN profiles p ON p.email=l.doctor_email
          WHERE l.patient_email=? AND l.status='active' ORDER BY l.created_at DESC LIMIT 1`).bind(patientEmail).first()
      : Promise.resolve(null),
    (auth.profile.role === "doctor" || auth.profile.role === "specialist")
      ? env.DB.prepare(`SELECT a.*,p.display_name AS patient_name FROM appointments a JOIN profiles p ON p.email=a.patient_email WHERE a.doctor_email=? ORDER BY a.starts_at ASC LIMIT 100`).bind(auth.user.email).all()
      : patientEmail
        ? env.DB.prepare(`SELECT a.*,d.display_name AS doctor_name FROM appointments a JOIN profiles d ON d.email=a.doctor_email WHERE a.patient_email=? ORDER BY a.starts_at ASC LIMIT 100`).bind(patientEmail).all()
        : Promise.resolve({ results: [] }),
    patientEmail
      ? env.DB.prepare("SELECT label,center_lat,center_lng,radius_meters,enabled,patient_consent_at,updated_at FROM safety_zones WHERE patient_email=?").bind(patientEmail).first()
      : Promise.resolve(null),
    patientEmail
      ? env.DB.prepare("SELECT latitude,longitude,accuracy_meters,inside_zone,outside_streak,outside_since,recorded_at FROM patient_locations WHERE patient_email=?").bind(patientEmail).first()
      : Promise.resolve(null),
    auth.profile.role === "caregiver"
      ? env.DB.prepare("SELECT id,kind,message,latitude,longitude,created_at,acknowledged_at FROM safety_alerts WHERE caregiver_email=? ORDER BY created_at DESC LIMIT 50").bind(auth.user.email).all()
      : Promise.resolve({ results: [] }),
    patientEmail
      ? env.DB.prepare("SELECT * FROM daily_activity_logs WHERE patient_email=? ORDER BY activity_date DESC LIMIT 60").bind(patientEmail).all<DailyActivityLog>()
      : Promise.resolve({ results: [] }),
    patientEmail
      ? env.DB.prepare("SELECT * FROM patient_cognitive_baselines WHERE patient_email=?").bind(patientEmail).first<PatientBaseline>()
      : Promise.resolve(null),
    patientEmail
      ? env.DB.prepare("SELECT id,risk_score,risk_level,model_version,confidence,feature_snapshot,explanation,created_at FROM cognitive_analysis_history WHERE patient_email=? ORDER BY created_at DESC LIMIT 30").bind(patientEmail).all()
      : Promise.resolve({ results: [] }),
    patientEmail
      ? env.DB.prepare("SELECT id,total_score,risk_level,responses,created_at FROM caregiver_burnout_assessments WHERE patient_email=? ORDER BY created_at DESC LIMIT 20").bind(patientEmail).all()
      : Promise.resolve({ results: [] }),
    patientEmail
      ? env.DB.prepare("SELECT id,transcript,duration_ms,words_per_minute,hesitation_count,repetition_count,filler_word_count,unique_word_ratio,avg_sentence_length,sentiment_score,created_at FROM speech_analysis_logs WHERE patient_email=? ORDER BY created_at DESC LIMIT 30").bind(patientEmail).all()
      : Promise.resolve({ results: [] }),
    env.DB.prepare("SELECT l.id,l.status,l.caregiver_id,p.display_name FROM caregiver_patient_links l JOIN profiles p ON p.email=l.caregiver_id WHERE l.patient_id=? ORDER BY l.id DESC").bind(auth.user.email).all(),
  ]);

  const rawNotes = String(rawDetails?.caregiver_notes || "");
  const extractedKey = rawNotes.match(/\[CALLMEBOT_KEY:(.*?)\]/)?.[1] ?? "";
  const cleanedNotes = rawNotes.replace(/\[CALLMEBOT_KEY:.*?\]/g, "").trim();

  const patientDetails: PatientDetails | null = rawDetails
    ? {
        ...EMPTY_PATIENT_DETAILS,
        ...(rawDetails as unknown as PatientDetails),
        caregiver_notes: cleanedNotes,
        callmebot_api_key: String(rawDetails.callmebot_api_key || extractedKey),
      }
    : null;
  const typedSessions = sessionRows.results as Array<{
    id: number;
    activity: string;
    score: number;
    level: number;
    duration_seconds: number;
    completed_at: string;
  }>;
  const recentSessions = typedSessions.slice(0, 30);
  const scores = recentSessions.map((s) =>
    Number(s.score),
  );
  const cognitiveScore = scores.length
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : 0;
  const recommendedLevel = Math.max(
    1,
    Math.min(50, 1 + Math.floor(cognitiveScore / 2)),
  );
  const rating =
    cognitiveScore >= 90
      ? "Excellent"
      : cognitiveScore >= 75
        ? "Strong"
        : cognitiveScore >= 60
          ? "Steady"
          : cognitiveScore >= 40
            ? "Developing"
            : "Building baseline";
  const gameLevels = Object.fromEntries(
    progressRows.results.map((p: { activity: string; level: number; best_score: number; plays: number }) => [
      p.activity,
      { level: p.level, bestScore: p.best_score, plays: p.plays },
    ]),
  );
  const condition = (url.searchParams.get("condition") || (auth.user as any)?.user_metadata?.condition || "dementia") as ConditionType;
  let recommendation: { activity: string; confidence: number; reason: string; algorithm: string };

  if (condition === "amnesia") {
    const factorScores = computeAmnesiaFactorScores(
      typedSessions.map((session) => ({
        id: String(session.id),
        patientId: patientEmail || "",
        gameId: session.activity.toLowerCase().replace(/[\s-]/g, "_"),
        gameName: session.activity,
        condition: "amnesia" as const,
        score: Number(session.score),
        accuracy: 80,
        level: Number(session.level) || 1,
        durationSeconds: Number(session.duration_seconds) || 60,
        completedAt: session.completed_at,
        metrics: {},
      }))
    );
    const rec = recommendAmnesiaActivity(
      factorScores,
      recentSessions.map((s) => s.activity.toLowerCase().replace(/[\s-]/g, "_"))
    );
    recommendation = {
      activity: rec.recommendedGameName,
      confidence: 85,
      reason: rec.reason || rec.rationale || "Memory domain reinforcement",
      algorithm: "Amnesia factor-weighted cognitive adaptation",
    };
  } else if (condition === "adhd") {
    const engine = new RuleBasedAdhdRecommendationEngine();
    const factorScores: FactorScores = {
      sustained_attention: cognitiveScore || 70,
      selective_attention: cognitiveScore || 70,
      inhibitory_control: cognitiveScore || 70,
      working_memory: cognitiveScore || 70,
      cognitive_flexibility: cognitiveScore || 70,
      processing_speed: cognitiveScore || 70,
      task_switching: cognitiveScore || 70,
      executive_function: cognitiveScore || 70,
      response_inhibition: cognitiveScore || 70,
      impulse_control: cognitiveScore || 70,
      focus: cognitiveScore || 70,
      response_consistency: cognitiveScore || 70,
      response_accuracy: cognitiveScore || 70,
      time_management: cognitiveScore || 70,
    };
    const rec = engine.recommend({
      factorScores,
      recentSessions: recentSessions.map((s) => ({
        id: String(s.id),
        patientId: patientEmail || "",
        gameId: s.activity.toLowerCase().replace(/[\s-]/g, "_"),
        gameName: s.activity,
        condition: "adhd" as const,
        score: Number(s.score),
        accuracy: 80,
        level: Number(s.level) || 1,
        durationSeconds: Number(s.duration_seconds) || 60,
        completedAt: s.completed_at,
        metrics: {},
      } as any)),
      gameLevels: Object.fromEntries(
        Object.entries(gameLevels).map(([k, v]) => [k, (v as any).level || 1])
      ),
    });
    recommendation = {
      activity: rec.recommendedGameName || rec.gameName || "Go No-Go",
      confidence: Math.round((rec.confidence ?? 0.85) * 100),
      reason: rec.reason || rec.rationale || "Executive function reinforcement",
      algorithm: "ADHD executive-function adaptive engine",
    };
  } else {
    recommendation = recommendGame(
      GAME_NAMES,
      recentSessions.map((session) => ({
        activity: session.activity,
        score: Number(session.score),
        completedAt: session.completed_at,
      })),
    );
  }
  const cognitiveHistory = buildCognitiveSeries(
    typedSessions.map((session) => ({
      score: Number(session.score),
      completedAt: session.completed_at,
      activity: session.activity,
    })),
  );
  const clinicalRisk = buildClinicalRiskTimeline(
    typedSessions.map((session) => ({
      score: Number(session.score),
      completedAt: session.completed_at,
      activity: session.activity,
      durationSeconds: Number(session.duration_seconds),
    })),
    "monthly",
  );
  const clinicalRiskWeekly = buildClinicalRiskTimeline(
    typedSessions.map((session) => ({
      score: Number(session.score),
      completedAt: session.completed_at,
      activity: session.activity,
      durationSeconds: Number(session.duration_seconds),
    })),
    "weekly",
  );
  const aiDecisions = buildDecisionHistory(
    recentSessions.map((session) => ({
      id: Number(session.id),
      activity: session.activity,
      score: Number(session.score),
      level: Number(session.level),
      durationSeconds: Number(session.duration_seconds),
      completedAt: session.completed_at,
    })),
  );
  return Response.json({
    profile: auth.profile,
    patient,
    patientDetails: patientDetails || EMPTY_PATIENT_DETAILS,
    reminders: reminderRows.results,
    sessions: recentSessions,
    gameLevels,
    cognitive: {
      score: cognitiveScore,
      level: recommendedLevel,
      rating,
      trend:
        scores.length > 2
          ? Math.round(
              (scores[0] + scores[1]) / 2 -
                (scores[scores.length - 1] + scores[scores.length - 2]) / 2,
            )
        : 0,
    },
    ai: {
      recommendation,
      modelPolicy: "Free and open models only",
    },
    cognitiveHistory,
    clinicalRisk,
    clinicalRiskWeekly,
    aiDecisions: patientEmail
      ? (
          await env.DB.prepare(
            "SELECT id,activity,decision,created_at FROM ai_decisions WHERE patient_email=? ORDER BY created_at DESC LIMIT 30",
          )
            .bind(patientEmail)
            .all<{
              id: number;
              activity: string;
              decision: string | Record<string, unknown>;
              created_at: string;
            }>()
        ).results.map((row) => {
          let parsed: Record<string, unknown> = {};
          if (typeof row.decision === "string") {
            try {
              parsed = JSON.parse(row.decision) as Record<string, unknown>;
            } catch {
              parsed = {};
            }
          } else if (row.decision && typeof row.decision === "object") {
            parsed = row.decision as Record<string, unknown>;
          }
          return {
            id: Number(row.id),
            activity: (parsed.activity as string) || row.activity || "Activity",
            score: typeof parsed.score === "number" ? parsed.score : Number(parsed.score) || 0,
            playedLevel: typeof parsed.playedLevel === "number" ? parsed.playedLevel : Number(parsed.playedLevel) || 1,
            nextLevel: typeof parsed.nextLevel === "number" ? parsed.nextLevel : Number(parsed.nextLevel) || 1,
            delta: typeof parsed.delta === "number" ? (parsed.delta as -1 | 0 | 1 | 2) : 0,
            confidence: typeof parsed.confidence === "number" ? parsed.confidence : Number(parsed.confidence) || 70,
            label: ((parsed.label as string) || "steady") as "lighter" | "steady" | "harder" | "challenge",
            title: (parsed.title as string) || "Level kept steady",
            reason: (parsed.reason as string) || "The current level is the best fit for consistent practice.",
            completedAt: (parsed.completedAt as string) || row.created_at || new Date().toISOString(),
            model: (parsed.model as string) || "Neurovia-RF-v1",
          };
        })
      : aiDecisions,
    careLinks: careLinksRows.results,
    notifications: notifications.results,
    family: familyRows.results,
    memories: memoryRows.results,
    doctorProfile,
    doctorPatients: doctorPatients.results,
    doctorDirectory: doctorDirectory.results,
    doctorLink,
    appointments: appointments.results,
    safetyZone,
    lastLocation,
    safetyAlerts: safetyAlerts.results,
    dailyActivities: activityLogs.results,
    activityTrends: calculateActivityTrends(activityLogs.results),
    cognitiveAnalysis: patientEmail
      ? generateCognitiveAnalysis({
          patientId: patientEmail,
          gameSessions: typedSessions,
          activityLogs: activityLogs.results,
          baseline: baselineRow,
        })
      : null,
    analysisHistory: analysisHistoryRows.results,
    baseline: baselineRow,
    burnoutAssessments: burnoutRows.results,
    speechAnalyses: speechRows.results,
  });
}

async function handlePOST(request: Request) {
  const auth = await requireProfile();
  if (!auth)
    return Response.json({ error: "Sign in required" }, { status: 401 });
  const body = (await request.json()) as Record<string, unknown>;
  const action = String(body.action || "");
  const now = new Date().toISOString();
  if (action === "profile") {
    const role = body.role === "caregiver" ? "caregiver" : (body.role === "doctor" || body.role === "specialist") ? "doctor" : "patient";
    if(auth.profile.consent_accepted && role !== auth.profile.role) return Response.json({error:"Role cannot be changed after onboarding"},{status:403});
    const language = ["en", "hi", "as", "bn", "kha", "mni", "nag"].includes(
      String(body.language),
    )
      ? String(body.language)
      : "en";
    await env.DB.prepare(
      "UPDATE profiles SET role=?,preferred_language=?,consent_accepted=?,updated_at=? WHERE email=?",
    )
      .bind(role, language, body.consent ? 1 : 0, now, auth.user.email)
      .run();
    if (role === "doctor") {
      await env.DB.prepare(`INSERT INTO doctor_profiles (doctor_email,doctor_code,updated_at) VALUES (?,?,?)
        ON CONFLICT(doctor_email) DO UPDATE SET updated_at=excluded.updated_at`).bind(auth.user.email, doctorCodeFor(auth.user.email), now).run();
    }
    return Response.json({ ok: true });
  }
  if (action === "link") {
    if (auth.profile.role !== "caregiver")
      return Response.json(
        { error: "Caregiver role required" },
        { status: 403 },
      );
    await env.DB.prepare("SELECT neurovia_private.request_care_link(?)").bind(String(body.code || "").trim().toUpperCase()).first();
    return Response.json({ ok: true, message: "Request sent. The patient must approve it before records are shared." });
  }
  if (action === "care-link:respond") {
    await env.DB.prepare("SELECT neurovia_private.respond_care_link(?,?)").bind(Number(body.id), body.approve === true).first();
    return Response.json({ok:true});
  }
  if (action === "care-link:revoke") {
    await env.DB.prepare("SELECT neurovia_private.revoke_care_link(?)").bind(Number(body.id)).first();
    return Response.json({ok:true});
  }
  if (action === "doctor-profile:update") {
    if (auth.profile.role !== "doctor") return Response.json({ error: "Doctor role required" }, { status: 403 });
    const value = (key: string, limit = 160) => String(body[key] || "").trim().slice(0, limit);
    const registrationNumber = value("registrationNumber", 60);
    const hprId = value("hprId", 80);
    if (!registrationNumber) return Response.json({ error: "Medical registration number is required" }, { status: 400 });
    await env.DB.prepare(`INSERT INTO doctor_profiles
      (doctor_email,registration_number,hpr_id,specialty,clinic_name,city,state,phone,bio,verification_status,doctor_code,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,'pending',?,?)
      ON CONFLICT(doctor_email) DO UPDATE SET registration_number=excluded.registration_number,hpr_id=excluded.hpr_id,
      specialty=excluded.specialty,clinic_name=excluded.clinic_name,city=excluded.city,state=excluded.state,
      phone=excluded.phone,bio=excluded.bio,verification_status='pending',updated_at=excluded.updated_at`)
      .bind(auth.user.email, registrationNumber, hprId, value("specialty") || "General medicine", value("clinicName"), value("city", 80), value("state", 80), value("phone", 30), value("bio", 600), doctorCodeFor(auth.user.email), now).run();
    return Response.json({ ok: true });
  }
  if (action === "doctor:connect") {
    if (auth.profile.role !== "caregiver" || !auth.profile.linked_patient_email)
      return Response.json({ error: "Connect a patient before selecting a doctor" }, { status: 403 });
    const doctorCode = String(body.code || "").trim().toUpperCase();
    const doctor = await env.DB.prepare(`SELECT d.doctor_email,d.verification_status,p.display_name
      FROM doctor_profiles d JOIN profiles p ON p.email=d.doctor_email WHERE d.doctor_code=?`).bind(doctorCode).first<{doctor_email:string;verification_status:string;display_name:string}>();
    if (!doctor) return Response.json({ error: "Doctor code not found" }, { status: 404 });
    await env.DB.prepare("UPDATE doctor_patient_links SET status='inactive' WHERE patient_email=? AND status='active'").bind(auth.profile.linked_patient_email).run();
    await env.DB.prepare(`INSERT INTO doctor_patient_links (doctor_email,patient_email,caregiver_email,status,created_at) VALUES (?,?,?,'active',?)
      ON CONFLICT(doctor_email,patient_email) DO UPDATE SET caregiver_email=excluded.caregiver_email,status='active'`)
      .bind(doctor.doctor_email, auth.profile.linked_patient_email, auth.user.email, now).run();
    return Response.json({ ok: true, doctorName: doctor.display_name, verificationStatus: doctor.verification_status });
  }
  if (action === "appointment:add") {
    const isDoc = auth.profile.role === "doctor" || auth.profile.role === "specialist";
    const doctorEmail = isDoc ? auth.user.email : String(body.doctorEmail || "");
    const appointmentPatient = isDoc ? String(body.patientEmail || "") : auth.profile.linked_patient_email;
    if (!doctorEmail || !appointmentPatient || !["doctor", "specialist", "caregiver"].includes(auth.profile.role))
      return Response.json({ error: "Doctor, specialist or caregiver access required" }, { status: 403 });
    const link = await env.DB.prepare("SELECT caregiver_email FROM doctor_patient_links WHERE doctor_email=? AND patient_email=? AND status='active'").bind(doctorEmail, appointmentPatient).first<{caregiver_email:string}>();
    if (!link || (auth.profile.role === "caregiver" && link.caregiver_email !== auth.user.email))
      return Response.json({ error: "This doctor is not connected to the patient" }, { status: 403 });
    const startsAt = String(body.startsAt || "");
    if (!startsAt || Number.isNaN(new Date(startsAt).getTime())) return Response.json({ error: "Choose a valid appointment date and time" }, { status: 400 });
    const duration = Math.max(10, Math.min(120, Math.round(Number(body.durationMinutes) || 30)));

    // Prevent double booking for overlapping time slots
    const reqStart = new Date(startsAt).getTime();
    const reqEnd = reqStart + duration * 60 * 1000;
    const existing = await env.DB.prepare(
      "SELECT starts_at, duration_minutes FROM appointments WHERE (doctor_email=? OR patient_email=?) AND status='scheduled'"
    ).bind(doctorEmail, appointmentPatient).all<{ starts_at: string; duration_minutes: number }>();

    const hasOverlap = (existing.results || []).some((appt) => {
      const aStart = new Date(appt.starts_at).getTime();
      const aEnd = aStart + (appt.duration_minutes || 30) * 60 * 1000;
      return reqStart < aEnd && reqEnd > aStart;
    });

    if (hasOverlap) {
      return Response.json(
        { error: "Double booking conflict: An active appointment is already scheduled during this time window." },
        { status: 409 }
      );
    }

    const mode = ["video", "voice", "in-person"].includes(String(body.mode)) ? String(body.mode) : "video";
    const room = `neurovia-${crypto.randomUUID().replaceAll("-", "")}`;
    await env.DB.prepare(`INSERT INTO appointments (doctor_email,patient_email,caregiver_email,starts_at,duration_minutes,mode,status,reason,meeting_room,created_by,created_at,updated_at)
      VALUES (?,?,?,?,?,?,'scheduled',?,?,?,?,?)`).bind(doctorEmail, appointmentPatient, link.caregiver_email, startsAt, duration, mode, String(body.reason || "").trim().slice(0, 300), room, auth.user.email, now, now).run();
    return Response.json({ ok: true });
  }
  if (action === "appointment:status") {
    const id = Number(body.id);
    const status = ["scheduled", "completed", "cancelled"].includes(String(body.status)) ? String(body.status) : "scheduled";
    const row = await env.DB.prepare("SELECT doctor_email,caregiver_email,patient_email FROM appointments WHERE id=?").bind(id).first<{doctor_email:string;caregiver_email:string;patient_email:string}>();
    if (!row || ![row.doctor_email,row.caregiver_email,row.patient_email].includes(auth.user.email)) return Response.json({ error: "Appointment not found" }, { status: 404 });
    await env.DB.prepare("UPDATE appointments SET status=?,updated_at=? WHERE id=?").bind(status, now, id).run();
    return Response.json({ ok: true });
  }
  const patientEmail = patientFor(auth.profile);
  if (!patientEmail)
    return Response.json({ error: "Connect a patient first" }, { status: 400 });
  if (action === "safety-zone:update") {
    if (auth.profile.role !== "caregiver") return Response.json({ error: "Caregiver role required" }, { status: 403 });
    const lat = Number(body.latitude), lng = Number(body.longitude);
    const radius = Math.max(100, Math.min(5000, Math.round(Number(body.radiusMeters) || 300)));
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return Response.json({ error: "Choose a valid safety-zone centre" }, { status: 400 });
    await env.DB.prepare(`INSERT INTO safety_zones (patient_email,caregiver_email,label,center_lat,center_lng,radius_meters,enabled,updated_at)
      VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(patient_email) DO UPDATE SET caregiver_email=excluded.caregiver_email,label=excluded.label,
      center_lat=excluded.center_lat,center_lng=excluded.center_lng,radius_meters=excluded.radius_meters,enabled=excluded.enabled,updated_at=excluded.updated_at`)
      .bind(patientEmail, auth.user.email, String(body.label || "Home safety zone").trim().slice(0, 100), lat, lng, radius, body.enabled ? 1 : 0, now).run();
    const latest = await env.DB.prepare("SELECT latitude,longitude,accuracy_meters FROM patient_locations WHERE patient_email=?").bind(patientEmail).first<{latitude:number;longitude:number;accuracy_meters:number}>();
    if (latest) {
      const distance = haversineMeters(latest.latitude, latest.longitude, lat, lng);
      const inside = distance <= radius + Math.max(25, Math.min(latest.accuracy_meters, 200));
      await env.DB.prepare("UPDATE patient_locations SET inside_zone=?,outside_streak=0,outside_since=NULL WHERE patient_email=?").bind(inside ? 1 : 0, patientEmail).run();
    }
    return Response.json({ ok: true });
  }
  if (action === "safety-zone:consent") {
    if (auth.profile.role !== "patient") return Response.json({ error: "Patient consent is required" }, { status: 403 });
    await env.DB.prepare("UPDATE safety_zones SET patient_consent_at=?,updated_at=? WHERE patient_email=?").bind(body.consent ? now : null, now, patientEmail).run();
    if (!body.consent) await env.DB.prepare("DELETE FROM patient_locations WHERE patient_email=?").bind(patientEmail).run();
    return Response.json({ ok: true });
  }
  if (action === "location:update") {
    if (auth.profile.role !== "patient") return Response.json({ error: "Only the patient device can share location" }, { status: 403 });
    const zone = await env.DB.prepare("SELECT caregiver_email,label,center_lat,center_lng,radius_meters,enabled,patient_consent_at FROM safety_zones WHERE patient_email=?").bind(patientEmail).first<{caregiver_email:string;label:string;center_lat:number;center_lng:number;radius_meters:number;enabled:number;patient_consent_at:string|null}>();
    if (!zone?.enabled || !zone.patient_consent_at) return Response.json({ error: "Safety-zone consent is not active" }, { status: 400 });
    const lat = Number(body.latitude), lng = Number(body.longitude), accuracy = Math.max(0, Number(body.accuracyMeters) || 0);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return Response.json({ error: "Invalid location" }, { status: 400 });
    const distance = haversineMeters(lat, lng, Number(zone.center_lat), Number(zone.center_lng));
    const previous = await env.DB.prepare("SELECT inside_zone,outside_streak,outside_since FROM patient_locations WHERE patient_email=?").bind(patientEmail).first<{inside_zone:number;outside_streak:number;outside_since:string|null}>();
    const evaluation = evaluateGeofence({
      distanceMeters: distance,
      radiusMeters: Number(zone.radius_meters),
      accuracyMeters: accuracy,
      previousInside: previous ? Boolean(previous.inside_zone) : true,
      previousOutsideStreak: previous?.outside_streak || 0,
      previousOutsideSince: previous?.outside_since || null,
      now,
    });
    await env.DB.prepare(`INSERT INTO patient_locations (patient_email,latitude,longitude,accuracy_meters,inside_zone,outside_streak,outside_since,recorded_at) VALUES (?,?,?,?,?,?,?,?)
      ON CONFLICT(patient_email) DO UPDATE SET latitude=excluded.latitude,longitude=excluded.longitude,accuracy_meters=excluded.accuracy_meters,inside_zone=excluded.inside_zone,outside_streak=excluded.outside_streak,outside_since=excluded.outside_since,recorded_at=excluded.recorded_at`)
      .bind(patientEmail, lat, lng, accuracy, evaluation.inside ? 1 : 0, evaluation.outsideStreak, evaluation.outsideSince, now).run();
    if (evaluation.shouldAlert) {
      const patientName = auth.profile.display_name;
      const message = `${patientName} is confirmed outside ${zone.label} (${Math.round(distance)} m from the centre, GPS accuracy ±${Math.round(accuracy)} m).`;
      await env.DB.batch([
        env.DB.prepare("INSERT INTO safety_alerts (patient_email,caregiver_email,kind,message,latitude,longitude,created_at) VALUES (?,?,?,?,?,?,?)").bind(patientEmail, zone.caregiver_email, "boundary_exit", message, lat, lng, now),
        env.DB.prepare("INSERT INTO care_notifications (caregiver_email,patient_email,kind,message,created_at) VALUES (?,?,?,?,?)").bind(zone.caregiver_email, patientEmail, "boundary_exit", message, now),
      ]);
    }
    return Response.json({ ok: true, inside: evaluation.inside, geofenceStatus: evaluation.status, samplesRemaining: evaluation.samplesRemaining, distanceMeters: Math.round(distance), accuracyMeters: Math.round(accuracy) });
  }
  if (action === "safety-alert:ack") {
    if (auth.profile.role !== "caregiver") return Response.json({ error: "Caregiver role required" }, { status: 403 });
    await env.DB.prepare("UPDATE safety_alerts SET acknowledged_at=? WHERE id=? AND caregiver_email=?").bind(now, Number(body.id), auth.user.email).run();
    return Response.json({ ok: true });
  }
  if (action === "sos:trigger") {
    const targetPatient = patientEmail;
    if (!targetPatient) return Response.json({ error: "Patient identification required" }, { status: 400 });

    const coords = (body.coords && typeof body.coords === "object" ? body.coords : null) as { lat?: number; lng?: number } | null;
    const latitude = typeof body.latitude === "number" ? body.latitude : (typeof coords?.lat === "number" ? coords.lat : null);
    const longitude = typeof body.longitude === "number" ? body.longitude : (typeof coords?.lng === "number" ? coords.lng : null);

    // 1. Fetch patient profile and details
    const patientProfile = await env.DB.prepare(
      "SELECT display_name, patient_code FROM profiles WHERE email=?"
    ).bind(targetPatient).first<{ display_name: string; patient_code: string }>();

    const rawDetails = await env.DB.prepare(
      "SELECT * FROM patient_details WHERE patient_email=?"
    ).bind(targetPatient).first<Record<string, unknown>>();

    const details: PatientDetails = {
      ...EMPTY_PATIENT_DETAILS,
      ...(rawDetails as unknown as PatientDetails),
      callmebot_api_key: String(rawDetails?.callmebot_api_key || (String(rawDetails?.caregiver_notes || "").match(/\[CALLMEBOT_KEY:(.*?)\]/)?.[1] ?? "")),
    };

    // 2. Fetch linked caregiver email
    const link = await env.DB.prepare(
      "SELECT caregiver_id FROM caregiver_patient_links WHERE patient_id=? AND status='active' ORDER BY id DESC LIMIT 1"
    ).bind(targetPatient).first<{ caregiver_id: string }>();

    const caregiverEmail = link?.caregiver_id || "";

    // 3. Fallback coordinates from patient_locations
    let lat = latitude;
    let lng = longitude;
    if (lat === null || lng === null) {
      const loc = await env.DB.prepare(
        "SELECT latitude, longitude FROM patient_locations WHERE patient_email=?"
      ).bind(targetPatient).first<{ latitude: number; longitude: number }>();
      if (loc) {
        lat = loc.latitude;
        lng = loc.longitude;
      }
    }

    // 4. Dispatch emergency SOS alert
    const dispatchResult = await dispatchSosAlert({
      patientName: patientProfile?.display_name || "Patient",
      patientCode: patientProfile?.patient_code || "NV-000000",
      caregiverName: details.caregiver_name,
      caregiverPhone: details.caregiver_phone,
      emergencyPhone: details.emergency_contact_phone,
      fast2smsApiKey: process.env.FAST2SMS_API_KEY || "4XFAWLNuqo9nVGyRZOQd2w1KUiz0EDjMScrPbgYvJeB6px3IHT9wFSfXxWhLkbR1K4qeZdVJI3CzcDBE",
      callmebotApiKey: details.callmebot_api_key,
      emergencyInstructions: details.emergency_instructions,
      latitude: lat,
      longitude: lng,
      timestamp: now,
    });

    // 5. Record safety alert for caregiver dashboard
    if (caregiverEmail) {
      await env.DB.prepare(
        "INSERT INTO safety_alerts (patient_email, caregiver_email, kind, message, latitude, longitude, created_at) VALUES (?,?,'sos',?,?,?,?)"
      ).bind(
        targetPatient,
        caregiverEmail,
        `🚨 EMERGENCY SOS: ${patientProfile?.display_name || "Patient"} activated emergency assistance!`,
        lat ?? 0,
        lng ?? 0,
        now,
      ).run();
    }

    return Response.json({
      ok: true,
      sentSilently: dispatchResult.sentSilently,
      silentDispatched: dispatchResult.sentSilently,
      provider: dispatchResult.provider || "direct",
      targetPhone: dispatchResult.targetPhone,
      recipientPhone: dispatchResult.targetPhone,
      recipientName: details.caregiver_name || "Caretaker",
      message: dispatchResult.message,
      mapsUrl: dispatchResult.mapsUrl,
      whatsappDirectUrl: dispatchResult.whatsappDirectUrl,
      whatsappUrl: dispatchResult.whatsappDirectUrl,
      phoneDialerUrl: dispatchResult.phoneDialerUrl,
      phoneUrl: dispatchResult.phoneDialerUrl,
      error: dispatchResult.error,
    });
  }
  if (action === "patient-details:update") {
    const input = (body.details && typeof body.details === "object"
      ? body.details
      : {}) as Record<string, unknown>;
    const short = (key: string, limit = 120) => String(input[key] || "").trim().slice(0, limit);
    const integer = (key: string, min: number, max: number) => {
      if (input[key] === "" || input[key] == null) return null;
      const value = Math.round(Number(input[key]));
      return Number.isFinite(value) && value >= min && value <= max ? value : NaN;
    };
    const height = integer("height_cm", 50, 250);
    const weight = integer("weight_kg", 10, 350);
    if (Number.isNaN(height) || Number.isNaN(weight))
      return Response.json({ error: "Enter a valid height and weight" }, { status: 400 });
    const dateOfBirth = short("date_of_birth", 10);
    if (dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth))
      return Response.json({ error: "Enter a valid date of birth" }, { status: 400 });
    const values = {
      dateOfBirth,
      gender: short("gender", 40),
      height,
      weight,
      bloodGroup: short("blood_group", 10),
      homeAddress: short("home_address", 300),
      caregiverName: short("caregiver_name"),
      caregiverPhone: short("caregiver_phone", 30),
      emergencyContactName: short("emergency_contact_name"),
      emergencyContactPhone: short("emergency_contact_phone", 30),
      doctorName: short("doctor_name"),
      doctorPhone: short("doctor_phone", 30),
      clinicName: short("clinic_name", 160),
      lastAppointment: short("last_appointment", 30),
      nextAppointment: short("next_appointment", 30),
      medications: short("medications", 1000),
      allergies: short("allergies", 600),
      medicalConditions: short("medical_conditions", 1000),
      accessibilityNeeds: short("accessibility_needs", 600),
      emergencyInstructions: short("emergency_instructions", 1000),
      favoriteActivities: short("favorite_activities", 500),
      favoriteFood: short("favorite_food", 300),
      favoriteMusic: short("favorite_music", 300),
      dailyRoutine: short("daily_routine", 1000),
      comfortNotes: short("comfort_notes", 800),
      distressTriggers: short("distress_triggers", 800),
      caregiverNotes: short("caregiver_notes", 1000),
      helpInstructions: short("help_instructions", 1000),
    };
    const callmebotApiKey = short("callmebot_api_key", 80);
    values.caregiverNotes = values.caregiverNotes.replace(/\[CALLMEBOT_KEY:.*?\]/g, "").trim();
    if (callmebotApiKey) {
      values.caregiverNotes = `${values.caregiverNotes} [CALLMEBOT_KEY:${callmebotApiKey}]`.trim().slice(0, 1000);
    }
    const preferredLanguage = ["en", "hi", "as", "bn", "kha", "mni", "nag"].includes(String(input.preferred_language))
      ? String(input.preferred_language)
      : "en";
    await env.DB.prepare(
      `INSERT INTO patient_details (patient_email,updated_at,updated_by) VALUES (?,?,?)
       ON CONFLICT(patient_email) DO NOTHING`,
    ).bind(patientEmail, now, auth.user.email).run();
    await env.DB.prepare(
      `UPDATE patient_details SET
       date_of_birth=CASE WHEN COALESCE(TRIM(date_of_birth),'')='' THEN ? ELSE date_of_birth END,
       gender=CASE WHEN COALESCE(TRIM(gender),'')='' THEN ? ELSE gender END,
       height_cm=COALESCE(height_cm,?),weight_kg=?,
       blood_group=CASE WHEN COALESCE(TRIM(blood_group),'')='' THEN ? ELSE blood_group END,
       home_address=?,caregiver_name=?,caregiver_phone=?,emergency_contact_name=?,emergency_contact_phone=?,
       doctor_name=?,doctor_phone=?,clinic_name=?,last_appointment=?,next_appointment=?,medications=?,
       allergies=?,medical_conditions=?,accessibility_needs=?,emergency_instructions=?,favorite_activities=?,
       favorite_food=?,favorite_music=?,daily_routine=?,comfort_notes=?,distress_triggers=?,caregiver_notes=?,
       help_instructions=?,updated_at=?,updated_by=? WHERE patient_email=?`,
    ).bind(
      values.dateOfBirth, values.gender, values.height, values.weight, values.bloodGroup,
      values.homeAddress, values.caregiverName, values.caregiverPhone,
      values.emergencyContactName, values.emergencyContactPhone, values.doctorName,
      values.doctorPhone, values.clinicName, values.lastAppointment, values.nextAppointment,
      values.medications, values.allergies, values.medicalConditions, values.accessibilityNeeds,
      values.emergencyInstructions, values.favoriteActivities, values.favoriteFood,
      values.favoriteMusic, values.dailyRoutine, values.comfortNotes, values.distressTriggers,
      values.caregiverNotes, values.helpInstructions, now, auth.user.email, patientEmail,
    ).run();
    await env.DB.prepare("UPDATE profiles SET preferred_language=?,updated_at=? WHERE email=?")
      .bind(preferredLanguage, now, patientEmail).run();
    return Response.json({ ok: true, updatedAt: now });
  }
  if (action === "reminder:add") {
    const title = String(body.title || "")
        .trim()
        .slice(0, 100),
      dueAt = String(body.dueAt || "");
    if (!title || !dueAt)
      return Response.json(
        { error: "Title and time are required" },
        { status: 400 },
      );
    await env.DB.prepare(
      "INSERT INTO reminders (patient_email,title,note,due_at,type,completed,created_by,created_at) VALUES (?,?,?,?,?,0,?,?)",
    )
      .bind(
        patientEmail,
        title,
        String(body.note || "").slice(0, 240),
        dueAt,
        String(body.type || "general"),
        auth.user.email,
        now,
      )
      .run();
    return Response.json({ ok: true });
  }
  if (action === "reminder:toggle") {
    const id = Number(body.id);
    const owned = await env.DB.prepare(
      "SELECT id FROM reminders WHERE id=? AND patient_email=?",
    )
      .bind(id, patientEmail)
      .first();
    if (!owned)
      return Response.json({ error: "Reminder not found" }, { status: 404 });
    await env.DB.prepare(
      "UPDATE reminders SET completed=CASE completed WHEN 1 THEN 0 ELSE 1 END WHERE id=?",
    )
      .bind(id)
      .run();
    return Response.json({ ok: true });
  }
  if (action === "emergency") {
    if (auth.profile.role !== "patient") return Response.json({ error: "Only patients can send an emergency alert" }, { status: 403 });
    const message = String(body.message || "Patient needs help or may be in an emergency.").slice(0, 240);
    const caregivers = await env.DB.prepare("SELECT caregiver_id AS email FROM caregiver_patient_links WHERE status='active' AND patient_id=?").bind(auth.user.email).all<{email:string}>();
    if (!caregivers.results.length) return Response.json({ error: "No caregiver is connected yet" }, { status: 400 });
    await env.DB.batch(caregivers.results.map((c: { email: string }) => env.DB.prepare("INSERT INTO care_notifications (caregiver_email,patient_email,kind,message,created_at) VALUES (?,?,?,?,?)").bind(c.email, auth.user.email, "emergency", message, now)));
    return Response.json({ ok: true, sent: caregivers.results.length });
  }
  if (action === "daily-activity:save" || action === "daily-activity:add") {
    if (auth.profile.role !== "caregiver" || !patientEmail) {
      return Response.json({ error: "Caregiver role and linked patient required" }, { status: 403 });
    }
    const validation = validateDailyActivityInput({
      ...(body.log && typeof body.log === "object" ? (body.log as Record<string, unknown>) : body),
      patient_email: patientEmail,
      caregiver_email: auth.user.email,
    });
    if (!validation.isValid || !validation.sanitized) {
      return Response.json({ error: validation.errors.join(", ") }, { status: 400 });
    }
    const d = validation.sanitized;
    await env.DB.prepare(`
      INSERT INTO daily_activity_logs (
        patient_email, caregiver_email, activity_date, sleep_quality, sleep_duration_hours,
        medication_status, physical_activity_level, routine_completion, mood,
        social_interaction, appetite, behaviour_notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (patient_email, activity_date) DO UPDATE SET
        sleep_quality = excluded.sleep_quality,
        sleep_duration_hours = excluded.sleep_duration_hours,
        medication_status = excluded.medication_status,
        physical_activity_level = excluded.physical_activity_level,
        routine_completion = excluded.routine_completion,
        mood = excluded.mood,
        social_interaction = excluded.social_interaction,
        appetite = excluded.appetite,
        behaviour_notes = excluded.behaviour_notes,
        updated_at = excluded.updated_at
    `).bind(
      d.patient_email, d.caregiver_email, d.activity_date, d.sleep_quality, d.sleep_duration_hours,
      d.medication_status, d.physical_activity_level, d.routine_completion, d.mood,
      d.social_interaction, d.appetite, d.behaviour_notes, now, now
    ).run();

    return Response.json({ ok: true, activity_date: d.activity_date });
  }
  if (action === "daily-activity:delete") {
    if (auth.profile.role !== "caregiver" || !patientEmail) {
      return Response.json({ error: "Caregiver role required" }, { status: 403 });
    }
    const id = Number(body.id);
    const date = String(body.activity_date || "");
    if (id) {
      await env.DB.prepare("DELETE FROM daily_activity_logs WHERE id=? AND patient_email=?").bind(id, patientEmail).run();
    } else if (date) {
      await env.DB.prepare("DELETE FROM daily_activity_logs WHERE activity_date=? AND patient_email=?").bind(date, patientEmail).run();
    }
    return Response.json({ ok: true });
  }
  if (action === "burnout:save" || action === "burnout:add") {
    if (auth.profile.role !== "caregiver" || !patientEmail) {
      return Response.json({ error: "Caregiver role and linked patient required" }, { status: 403 });
    }
    const totalScore = Number(body.total_score ?? body.totalScore) || 0;
    const riskLevel = String(body.risk_level ?? body.riskLevel ?? "low");
    const responses = JSON.stringify(body.responses || []);
    await env.DB.prepare(
      "INSERT INTO caregiver_burnout_assessments (caregiver_email, patient_email, responses, total_score, risk_level, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    )
      .bind(auth.user.email, patientEmail, responses, totalScore, riskLevel, now)
      .run();
    return Response.json({ ok: true });
  }
  if (action === "speech:save" || action === "speech-analysis:save") {
    const targetEmail = auth.profile.role === "patient" ? auth.user.email : patientEmail;
    if (!targetEmail) {
      return Response.json({ error: "Target patient required" }, { status: 400 });
    }
    await env.DB.prepare(
      "INSERT INTO speech_analysis_logs (patient_email, transcript, duration_ms, words_per_minute, hesitation_count, repetition_count, filler_word_count, unique_word_ratio, avg_sentence_length, sentiment_score, analysis_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    )
      .bind(
        targetEmail,
        String(body.transcript || ""),
        Number(body.duration_ms ?? body.durationMs) || 0,
        Number(body.words_per_minute ?? body.wordsPerMinute) || 0,
        Number(body.hesitation_count ?? body.hesitationCount) || 0,
        Number(body.repetition_count ?? body.repetitionCount) || 0,
        Number(body.filler_word_count ?? body.fillerWordCount) || 0,
        Number(body.unique_word_ratio ?? body.uniqueWordRatio) || 0,
        Number(body.avg_sentence_length ?? body.avgSentenceLength) || 0,
        Number(body.sentiment_score ?? body.sentimentScore) || 0,
        JSON.stringify(body.analysis_json ?? body.analysisJson ?? {}),
        now
      )
      .run();
    return Response.json({ ok: true });
  }
  if (action === "notification-preferences:save") {
    await env.DB.prepare(
      "UPDATE profiles SET notification_preferences=? WHERE email=?"
    )
      .bind(JSON.stringify(body.preferences || {}), auth.user.email)
      .run();
    return Response.json({ ok: true });
  }
  if (action === "session:add") {
    if (auth.profile.role !== "patient")
      return Response.json(
        { error: "Only patients can complete activities" },
        { status: 403 },
      );
    const activity = String(body.activity || "Memory Match").slice(0, 80),
      score = Math.max(0, Math.min(100, Math.round(Number(body.score) || 0)));
    const current = await env.DB.prepare(
      "SELECT level,best_score,plays FROM game_progress WHERE patient_email=? AND activity=?",
    )
      .bind(patientEmail, activity)
      .first<{ level: number; best_score: number; plays: number }>();
    const playedLevel = Math.max(1, Math.min(50, current?.level || 1));
    const historyRows = await env.DB.prepare(
      "SELECT score,level,duration_seconds FROM activity_sessions WHERE patient_email=? AND activity=? ORDER BY completed_at DESC LIMIT 10",
    )
      .bind(patientEmail, activity)
      .all<{ score: number; level: number; duration_seconds: number }>();
    const prediction = predictDifficulty({
      currentScore: score,
      currentLevel: playedLevel,
      durationSeconds: Math.max(0, Math.round(Number(body.duration) || 0)),
      plays: current?.plays || 0,
      history: historyRows.results.map((session: { score: number; level: number; duration_seconds: number }) => ({
        score: Number(session.score),
        level: Number(session.level),
        durationSeconds: Number(session.duration_seconds),
      })),
    });
    const nextLevel = prediction.nextLevel;

    const rawMetrics = (body.rawMetrics && typeof body.rawMetrics === "object" ? body.rawMetrics : {}) as Record<string, unknown>;
    const normalized = normalizeGameSession({
      activity,
      score,
      level: playedLevel,
      durationSeconds: Math.max(0, Math.round(Number(body.duration) || 0)),
      rawMetrics: {
        ...rawMetrics,
        accuracy: typeof body.accuracy === "number" ? body.accuracy : undefined,
        averageReactionTimeMs: typeof body.reactionTimeMs === "number" ? body.reactionTimeMs : undefined,
        completionTimeMs: typeof body.completionTimeMs === "number" ? body.completionTimeMs : undefined,
        errors: typeof body.errors === "number" ? body.errors : undefined,
        attempts: typeof body.attempts === "number" ? body.attempts : undefined,
      },
      completedAt: now,
    });

    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO activity_sessions (patient_email,activity,score,level,duration_seconds,completed_at,accuracy,reaction_time_ms,completion_time_ms,errors,attempts,cognitive_domain_scores,raw_metrics) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
      ).bind(
        patientEmail,
        activity,
        score,
        playedLevel,
        normalized.durationSeconds,
        now,
        normalized.accuracy,
        normalized.reactionTimeMs,
        normalized.completionTimeMs,
        normalized.errors,
        normalized.attempts,
        JSON.stringify(normalized.cognitiveDomainScores),
        JSON.stringify(normalized.rawMetrics),
      ),
      env.DB.prepare(
        "INSERT INTO game_progress (patient_email,activity,level,best_score,plays,updated_at) VALUES (?,?,?,?,1,?) ON CONFLICT(patient_email,activity) DO UPDATE SET level=excluded.level,best_score=MAX(game_progress.best_score,excluded.best_score),plays=game_progress.plays+1,updated_at=excluded.updated_at",
      ).bind(patientEmail, activity, nextLevel, score, now),
    ]);
    await env.DB.prepare("INSERT INTO ai_decisions(patient_email,activity,decision,created_at) VALUES (?,?,?::jsonb,?)").bind(patientEmail,activity,JSON.stringify({...prediction,activity,score,playedLevel,completedAt:now,title:prediction.delta>0?"Ready for a challenge":prediction.delta<0?"A gentler next game":"Keep practicing"}),now).run();

    try {
      const existingBaseline = await env.DB.prepare("SELECT * FROM patient_cognitive_baselines WHERE patient_email=?").bind(patientEmail).first<PatientBaseline>();
      if (!existingBaseline) {
        await env.DB.prepare(`
          INSERT INTO patient_cognitive_baselines (patient_email, memory_baseline, attention_baseline, reaction_baseline, accuracy_baseline, language_baseline, visuospatial_baseline, executive_baseline, established_sessions, is_established, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)
        `).bind(
          patientEmail,
          normalized.cognitiveDomainScores.memory ?? score,
          normalized.cognitiveDomainScores.attention ?? score,
          normalized.reactionTimeMs || 450,
          normalized.accuracy * 100,
          normalized.cognitiveDomainScores.language ?? score,
          normalized.cognitiveDomainScores.visuospatial ?? score,
          normalized.cognitiveDomainScores.planning ?? score,
          now, now
        ).run();
      } else if (!existingBaseline.is_established) {
        const nextSessions = existingBaseline.established_sessions + 1;
        const isEstablished = nextSessions >= 5 ? 1 : 0;
        const updatedMem = Math.round((existingBaseline.memory_baseline * existingBaseline.established_sessions + (normalized.cognitiveDomainScores.memory ?? score)) / nextSessions);
        const updatedAcc = Math.round((existingBaseline.accuracy_baseline * existingBaseline.established_sessions + (normalized.accuracy * 100)) / nextSessions);
        const updatedRt = normalized.reactionTimeMs > 0
          ? Math.round((existingBaseline.reaction_baseline * existingBaseline.established_sessions + normalized.reactionTimeMs) / nextSessions)
          : existingBaseline.reaction_baseline;

        await env.DB.prepare(`
          UPDATE patient_cognitive_baselines SET
            memory_baseline = ?, accuracy_baseline = ?, reaction_baseline = ?,
            established_sessions = ?, is_established = ?, updated_at = ?
          WHERE patient_email = ?
        `).bind(updatedMem, updatedAcc, updatedRt, nextSessions, isEstablished, now, patientEmail).run();
      }
    } catch {
      // Baseline table optional in transitional states
    }

    return Response.json({
      ok: true,
      playedLevel,
      nextLevel,
      change: prediction.delta,
      adaptive: prediction,
      normalized,
    });
  }
  return Response.json({ error: "Unknown action" }, { status: 400 });
}

export const GET = withRuntime(handleGET);

export const POST = withRuntime(handlePOST);

export const runtime = "nodejs";
