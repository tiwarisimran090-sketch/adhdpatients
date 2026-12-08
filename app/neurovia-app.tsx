"use client";
import { CareLinkApprovals } from "@/components/care-link-approvals";
import { ColorRecallGame } from "@/components/games/ColorRecallGame";
import { DrawingGame } from "@/components/games/DrawingGame";
import { NameThePictureGame } from "@/components/games/NameThePictureGame";
import { CategoryChallengeGame } from "@/components/games/CategoryChallengeGame";
import { StoryRecallGame } from "@/components/games/StoryRecallGame";
import { DescribeTheSceneGame } from "@/components/games/DescribeTheSceneGame";
import { FindTheWayGame } from "@/components/games/FindTheWayGame";
import { MusicMemoryGame } from "@/components/games/MusicMemoryGame";
import { FaceNameGame } from "@/components/games/FaceNameGame";
import { SpotDifferenceGame } from "@/components/games/SpotDifferenceGame";
import { RoutineSequencingGame } from "@/components/games/RoutineSequencingGame";
import { EmotionRecognitionGame } from "@/components/games/EmotionRecognitionGame";
import { DailyActivitySection } from "@/components/dashboard/DailyActivitySection";
import { CognitiveAnalysisDashboard } from "@/components/dashboard/CognitiveAnalysisDashboard";
import { CognitiveHeatmapCalendar } from "@/components/dashboard/CognitiveHeatmapCalendar";
import { DomainRadarChart } from "@/components/dashboard/DomainRadarChart";
import { CaregiverBurnoutAssessment } from "@/components/dashboard/CaregiverBurnoutAssessment";
import { WeeklyReportButton } from "@/components/dashboard/WeeklyReportButton";
import { SpeechInsightsCard } from "@/components/dashboard/SpeechInsightsCard";
import { NotificationPreferences } from "@/components/dashboard/NotificationPreferences";
import { initializeNativeMobileUI, triggerHaptic } from "@/lib/mobile/nativeBridge";
import type { ConditionType, RoleType } from "@/lib/types/condition";
import { AmnesiaMemoryGame } from "@/components/games/AmnesiaMemoryGame";
import { AdhdCognitiveGame } from "@/components/games/AdhdCognitiveGame";
import { GameHeader } from "@/components/games/common/GameHeader";
import { GameCompletionModal, MetricItem } from "@/components/games/common/GameCompletionModal";
import { AmnesiaAnalysisCard, AdhdAnalysisCard } from "@/components/dashboard/ConditionAnalysisCards";
import { AmnesiaPatientDashboard } from "@/components/dashboard/AmnesiaPatientDashboard";
import { AdhdPatientDashboard } from "@/components/dashboard/AdhdPatientDashboard";
import { AmnesiaCaregiverDashboard } from "@/components/dashboard/AmnesiaCaregiverDashboard";
import { AdhdCaregiverDashboard } from "@/components/dashboard/AdhdCaregiverDashboard";
import { AmnesiaDoctorDashboard } from "@/components/dashboard/AmnesiaDoctorDashboard";
import { AdhdSpecialistDashboard } from "@/components/dashboard/AdhdSpecialistDashboard";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  type ClinicalRiskReport,
  type ClinicalRiskPeriod,
  type RiskLevel,
  type RiskTrend,
  CLINICAL_DISCLAIMER,
} from "@/lib/ml/clinical-risk";
import {
  Activity,
  BarChart3,
  Bell,
  Brain,
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleUserRound,
  Clock3,
  HeartHandshake,
  Images,
  Languages,
  Link2,
  LockKeyhole,
  LogOut,
  Menu,
  MessageCircle,
  Mic,
  MapPin,
  Navigation,
  Phone,
  Plus,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Minus,
  Upload,
  UserRoundSearch,
  Gamepad2,
  ClipboardCheck,
  Users,
  Video,
  Stethoscope,
  Volume2,
  Wifi,
  Zap,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { supabase } from "@/lib/supabase";
import { predictDifficulty } from "@/lib/ml/adaptive-difficulty";
import { VoiceAssistant, createSpeechRecognizer, getSpeechSynthesizer, type SpeechRecognizer, type VoiceActionMap } from "@/voice";

type Profile = {
  display_name: string;
  role: "patient" | "caregiver" | "doctor";
  preferred_language: string;
  patient_code: string;
  linked_patient_email: string | null;
  consent_accepted: number;
};
type Reminder = {
  id: number;
  title: string;
  note: string;
  due_at: string;
  type: string;
  completed: number;
};
type Session = {
  id: number;
  activity: string;
  score: number;
  level: number;
  duration_seconds: number;
  completed_at: string;
};
type Cognitive = {
  score: number;
  level: number;
  trend: number;
  rating?: string;
};
type GameProgress = { level: number; bestScore: number; plays: number };
type DashboardView = "overview" | "progress" | "reminders" | "games" | "care-team" | "safety" | "daily-activity" | "burnout";
type CareToolkitTab = "memories" | "voice" | "family" | "assistant" | "privacy";
type CognitivePoint = {
  date: string;
  score: number;
  movingAverage: number;
  sessions: number;
  memoryScore: number | null;
  attentionScore: number | null;
};
type GameRecommendation = {
  activity: string;
  confidence: number;
  reason: string;
  algorithm: string;
};
type ModelDecision = {
  id: number;
  activity: string;
  score: number;
  playedLevel: number;
  nextLevel: number;
  delta: -1 | 0 | 1 | 2;
  confidence: number;
  label: "lighter" | "steady" | "harder" | "challenge";
  title: string;
  reason: string;
  completedAt: string;
  model: string;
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
  callmebot_api_key?: string;
  profile_photo_key: string | null;
  updated_at: string;
  updated_by: string;
};
type State = {
  careLinks?: import("@/components/care-link-approvals").CareLink[];
  profile: Profile;
  patient: { display_name: string; patient_code: string; preferred_language: string; consent_accepted: number } | null;
  patientDetails: PatientDetails;
  reminders: Reminder[];
  sessions: Session[];
  cognitive: Cognitive;
  gameLevels: Record<string, GameProgress>;
  notifications?: { id: number; kind: string; message: string; created_at: string; read_at: string | null }[];
  family?: FamilyMember[];
  memories?: MemoryItem[];
  cognitiveHistory?: CognitivePoint[];
  clinicalRisk?: ClinicalRiskReport;
  clinicalRiskWeekly?: ClinicalRiskReport;
  ai?: {
    recommendation: GameRecommendation;
    modelPolicy: string;
  };
  aiDecisions?: ModelDecision[];
  doctorProfile?: DoctorProfile | null;
  doctorPatients?: DoctorPatient[];
  doctorDirectory?: Array<DoctorProfile & { doctor_email: string; display_name: string }>;
  doctorLink?: (DoctorProfile & { doctor_email: string; display_name: string; status: string }) | null;
  appointments?: Appointment[];
  safetyZone?: SafetyZone | null;
  lastLocation?: PatientLocation | null;
  safetyAlerts?: SafetyAlert[];
  dailyActivities?: import("@/lib/services/activityService").DailyActivityLog[];
  activityTrends?: import("@/lib/services/activityService").ActivityTrends;
  cognitiveAnalysis?: import("@/lib/ml/cognitive-analysis").CognitiveAnalysisOutput;
  analysisHistory?: import("@/lib/ml/cognitive-analysis").CognitiveAnalysisOutput[];
  baseline?: import("@/lib/ml/features").PatientBaseline | null;
  burnoutAssessments?: import("@/components/dashboard/CaregiverBurnoutAssessment").BurnoutRecord[];
  speechAnalyses?: any[];
};
type DoctorProfile = {
  registration_number: string; hpr_id: string; specialty: string; clinic_name: string;
  city: string; state: string; phone: string; bio: string; verification_status: string;
  doctor_code: string; updated_at: string;
};
type DoctorPatient = { patient_email: string; caregiver_email: string; status: string; display_name: string; patient_code: string };
type Appointment = { id: number; doctor_email: string; patient_email: string; caregiver_email: string; starts_at: string; duration_minutes: number; mode: string; status: string; reason: string; meeting_room: string; doctor_name?: string; patient_name?: string };
type SafetyZone = { label: string; center_lat: number; center_lng: number; radius_meters: number; enabled: number; patient_consent_at: string | null; updated_at: string };
type PatientLocation = { latitude: number; longitude: number; accuracy_meters: number; inside_zone: number; outside_streak: number; outside_since: string | null; recorded_at: string };
type SafetyAlert = { id: number; kind: string; message: string; latitude: number; longitude: number; created_at: string; acknowledged_at: string | null };
type MemoryItem = {
  id: number;
  kind: "photo" | "voice";
  title: string;
  description: string;
  happened_on: string | null;
  family_member: string;
  content_type: string;
  created_at: string;
};
type FamilyMember = {
  id: number;
  name: string;
  relationship: string;
  notes: string;
};

const DEFAULT_PATIENT_DETAILS: PatientDetails = {
  date_of_birth: "",
  gender: "",
  height_cm: null,
  weight_kg: null,
  blood_group: "",
  home_address: "",
  caregiver_name: "",
  caregiver_phone: "",
  emergency_contact_name: "",
  emergency_contact_phone: "",
  doctor_name: "",
  doctor_phone: "",
  clinic_name: "",
  last_appointment: "",
  next_appointment: "",
  medications: "",
  allergies: "",
  medical_conditions: "",
  accessibility_needs: "",
  emergency_instructions: "",
  favorite_activities: "",
  favorite_food: "",
  favorite_music: "",
  daily_routine: "",
  comfort_notes: "",
  distress_triggers: "",
  caregiver_notes: "",
  help_instructions: "",
  callmebot_api_key: "",
  profile_photo_key: null,
  updated_at: "",
  updated_by: "",
};

function createDefaultState(
  userName = "User",
  userEmail = "user@neurovia.app",
  role?: RoleType,
  condition?: ConditionType
): State {
  const effectiveRole =
    role === "specialist" || role === "doctor"
      ? "doctor"
      : role === "caregiver"
        ? "caregiver"
        : "patient";
  const effectiveCondition = condition || "adhd";
  let hash = 0;
  for (const c of userEmail) hash = ((hash << 5) - hash + c.charCodeAt(0)) | 0;
  const patientCode = `NV-${Math.abs(hash).toString(36).toUpperCase().slice(0, 6).padStart(6, "0")}`;

  return {
    profile: {
      display_name: userName || userEmail.split("@")[0] || "User",
      role: effectiveRole,
      preferred_language: "en",
      patient_code: patientCode,
      linked_patient_email: null,
      consent_accepted: 1,
    },
    patient: {
      display_name: userName || userEmail.split("@")[0] || "User",
      patient_code: patientCode,
      preferred_language: "en",
      consent_accepted: 1,
    },
    patientDetails: {
      ...DEFAULT_PATIENT_DETAILS,
      updated_by: userEmail,
      updated_at: new Date().toISOString(),
    },
    reminders: [],
    sessions: [],
    cognitive: {
      score: 75,
      level: 1,
      trend: 0,
      rating: "Steady",
    },
    gameLevels: {},
    notifications: [],
    family: [],
    memories: [],
    cognitiveHistory: [],
    ai: {
      recommendation: {
        activity: effectiveCondition === "adhd" ? "Reaction Time" : "Mahjong Memories",
        confidence: 85,
        reason: "Initial baseline training",
        algorithm: "Baseline rule-based",
      },
      modelPolicy: "Free and open models only",
    },
    aiDecisions: [],
    doctorProfile:
      effectiveRole === "doctor"
        ? {
            registration_number: "",
            hpr_id: "",
            specialty: effectiveCondition === "adhd" ? "ADHD Clinical Care" : "Neurology",
            clinic_name: "",
            city: "",
            state: "",
            phone: "",
            bio: "",
            verification_status: "verified",
            doctor_code: `DR-${patientCode.slice(3)}`,
            updated_at: new Date().toISOString(),
          }
        : null,
    doctorPatients: [],
    doctorDirectory: [],
    doctorLink: null,
    appointments: [],
    safetyZone: null,
    lastLocation: null,
    safetyAlerts: [],
    dailyActivities: [],
    analysisHistory: [],
    baseline: null,
    burnoutAssessments: [],
    speechAnalyses: [],
    careLinks: [],
  };
}

const copy: Record<string, Record<string, string>> = {
  en: {
    hello: "A gentle day starts here",
    subtitle: "One small step at a time, with your care circle beside you.",
    today: "Today",
    reminders: "Your reminders",
    activities: "Brain garden",
    add: "Add reminder",
    done: "done",
    play: "Play",
    care: "Care overview",
    sessions: "Activities this week",
    comfort: "Average comfort",
    adherence: "Reminder adherence",
    connect: "Connect a patient",
    share: "Your private patient code",
    listen: "Listen",
    privacy: "Private care space",
    signin: "Sign in securely",
    role: "How will you use Neurovia?",
    patient: "I am a patient",
    caregiver: "I am a caregiver",
    continue: "Continue",
    consent:
      "I understand Neurovia provides supportive information and does not replace medical advice.",
    empty: "Nothing scheduled yet",
    timeline: "Recent activity",
    signout: "Sign out",
    upcoming: "Upcoming",
    completedTab: "Completed",
    noUpcoming: "No upcoming reminders",
    noCompleted: "No completed reminders yet",
  },
  hi: {
    hello: "एक शांत दिन की शुरुआत यहाँ से होती है",
    subtitle: "एक समय में एक छोटा कदम, आपके अपनों के साथ।",
    today: "आज",
    reminders: "आपके रिमाइंडर",
    activities: "मस्तिष्क अभ्यास",
    add: "रिमाइंडर जोड़ें",
    done: "पूरा",
    play: "खेलें",
    care: "देखभाल का सारांश",
    sessions: "इस सप्ताह की गतिविधियाँ",
    comfort: "औसत प्रदर्शन",
    adherence: "रिमाइंडर पालन",
    connect: "मरीज़ को जोड़ें",
    share: "आपका निजी मरीज़ कोड",
    listen: "सुनें",
    privacy: "निजी देखभाल स्थान",
    signin: "सुरक्षित साइन इन",
    role: "आप Neurovia का उपयोग कैसे करेंगे?",
    patient: "मैं मरीज़ हूँ",
    caregiver: "मैं देखभालकर्ता हूँ",
    continue: "आगे बढ़ें",
    consent: "मैं समझता/समझती हूँ कि Neurovia सहायक जानकारी देता है और चिकित्सा सलाह का विकल्प नहीं है।",
    empty: "अभी कोई रिमाइंडर निर्धारित नहीं है",
    timeline: "हाल की गतिविधि",
    signout: "साइन आउट",
    upcoming: "आने वाले",
    completedTab: "पूरे हुए",
    noUpcoming: "कोई आगामी रिमाइंडर नहीं है",
    noCompleted: "अभी कोई पूरा रिमाइंडर नहीं है",
  },
  as: {
    hello: "এটা কোমল দিনৰ আৰম্ভণি",
    subtitle: "আপোনাৰ যত্নৰ বৃত্তৰ সৈতে এটা সৰু খোজ।",
    today: "আজি",
    reminders: "আপোনাৰ সোঁৱৰাই দিয়া",
    activities: "মগজুৰ বাগিচা",
    add: "সোঁৱৰাই দিয়া যোগ কৰক",
    done: "সম্পূৰ্ণ",
    play: "খেলক",
    care: "যত্নৰ সাৰাংশ",
    sessions: "এই সপ্তাহৰ কাৰ্যকলাপ",
    comfort: "গড় স্বাচ্ছন্দ্য",
    adherence: "সোঁৱৰাই দিয়া পালন",
    connect: "ৰোগীক সংযোগ কৰক",
    share: "আপোনাৰ ব্যক্তিগত ৰোগী কোড",
    listen: "শুনক",
    privacy: "ব্যক্তিগত যত্ন স্থান",
    signin: "সুৰক্ষিতভাৱে ছাইন ইন",
    role: "আপুনি Neurovia কেনেকৈ ব্যৱহাৰ কৰিব?",
    patient: "মই এজন ৰোগী",
    caregiver: "মই এজন যত্ন লোৱা ব্যক্তি",
    continue: "আগবাঢ়ক",
    consent: "Neurovia-এ চিকিৎসাৰ বিকল্প নহয় বুলি মই বুজি পাওঁ।",
    empty: "আজি একো নিৰ্ধাৰিত নাই",
    timeline: "শেহতীয়া কাৰ্যকলাপ",
    signout: "ছাইন আউট",
  },
  bn: {
    hello: "একটি শান্ত দিনের শুরু",
    subtitle: "আপনার আপনজনদের সঙ্গে, একবারে একটি ছোট পদক্ষেপ।",
    today: "আজ",
    reminders: "আপনার রিমাইন্ডার",
    activities: "মস্তিষ্কের বাগান",
    add: "রিমাইন্ডার যোগ করুন",
    done: "সম্পন্ন",
    play: "খেলুন",
    care: "যত্নের সারাংশ",
    sessions: "এই সপ্তাহের কার্যকলাপ",
    comfort: "গড় স্বাচ্ছন্দ্য",
    adherence: "রিমাইন্ডার পালন",
    connect: "রোগীকে যুক্ত করুন",
    share: "আপনার ব্যক্তিগত রোগী কোড",
    listen: "শুনুন",
    privacy: "ব্যক্তিগত যত্নের স্থান",
    signin: "নিরাপদে সাইন ইন",
    role: "আপনি Neurovia কীভাবে ব্যবহার করবেন?",
    patient: "আমি একজন রোগী",
    caregiver: "আমি একজন পরিচর্যাকারী",
    continue: "এগিয়ে যান",
    consent: "আমি বুঝি Neurovia চিকিৎসা পরামর্শের বিকল্প নয়।",
    empty: "আজ কিছু নির্ধারিত নেই",
    timeline: "সাম্প্রতিক কার্যকলাপ",
    signout: "সাইন আউট",
  },
  kha: {
    hello: "Ka sngi kaba jem ka sdang hangne",
    subtitle: "Shi sien shi sien, ryngkat bad kiba sumar ia phi.",
    today: "Mynta",
    reminders: "Ki jingpynkynmaw",
    activities: "Ka kper jingmut",
    add: "Tambah jingpynkynmaw",
    done: "la pyndep",
    play: "Lehkai",
    care: "Ka jingpeit sumar",
    sessions: "Ki kam mynta ka taiew",
    comfort: "Ka jingsuk",
    adherence: "Jingbud jingpynkynmaw",
    connect: "Pyniasoh ia u nongpang",
    share: "U code shimet",
    listen: "Sngap",
    privacy: "Ka jaka sumar shimet",
    signin: "Sign in da kaba shngain",
    role: "Kumno phin pyndonkam Neurovia?",
    patient: "Nga long u nongpang",
    caregiver: "Nga long u nongsumar",
    continue: "Bteng",
    consent:
      "Nga sngewthuh ba Neurovia kam bujli ia ka jingai jingmut jong doktor.",
    empty: "Ym don ei ei mynta",
    timeline: "Ki kam ba dang shen",
    signout: "Sign out",
  },
  mni: {
    hello: "নুংশিবা নুমিদাং অসি মফম অসিদগী হৌই",
    subtitle: "নহাক্কী কেয়র সার্কলগা লোয়ননা খোংথাং অমমম।",
    today: "ঙসি",
    reminders: "নহাক্কী রিমাইন্দরশিং",
    activities: "ব্রেন গার্দেন",
    add: "রিমাইন্দর হাপচিনবা",
    done: "লোইরে",
    play: "শানবা",
    care: "কেয়র ওভরভিউ",
    sessions: "চয়োল অসিগী এক্তিভিতি",
    comfort: "এভরেজ কম্ফোর্ত",
    adherence: "রিমাইন্দর পালন",
    connect: "পেসেন্ত লিংক তৌবা",
    share: "নহাক্কী প্রাইভেত পেসেন্ত কোদ",
    listen: "তাবা",
    privacy: "প্রাইভেত কেয়র স্পেস",
    signin: "সেক্যুর ওইনা সাইন ইন",
    role: "Neurovia করমনা শিজিন্নগনি?",
    patient: "ঐ পেসেন্তনি",
    caregiver: "ঐ কেয়রগিভরনি",
    continue: "মখা চত্থবা",
    consent: "Neurovia অসি মেদিকেল এদভাইসকী মহুৎ শিন্দে হায়বা ঐ খঙই।",
    empty: "ঙসি করিমত্তা শেদ্যুল তৌদে",
    timeline: "খ্বাইদগী নৌবা এক্তিভিতি",
    signout: "সাইন আউট",
  },
};

const interfaceCopy: Record<string, Record<string, string>> = {
  en: {
    goodMorning: "Good morning", goodAfternoon: "Good afternoon", goodEvening: "Good evening",
    backHome: "Back to home", region: "Assam · Meghalaya · NER care", cognitiveProgress: "Cognitive progress",
    remindersPlan: "Reminders and care plan", adaptiveGames: "Adaptive cognitive games",
    progressIntro: "Review scores, trends and the AI decisions made after each game.",
    remindersIntro: "See upcoming tasks and review completed care activities.",
    gamesIntro: "Choose a focused activity matched to the current level.",
    memoryPerformance: "Memory performance", buildingBaseline: "Building baseline", cognitiveLevel: "Cognitive level",
    averageScore: "Average score", steadyImproving: "Performance is steady or improving.", lighterSession: "A lighter session may help today.",
    startBaseline: "Complete a five-round game to create a personal baseline.", memoriesFamily: "My memories & family",
    emergency: "Emergency — notify caregiver", careSpace: "Your care space", whatDo: "What would you like to do?",
    chooseArea: "Choose one area. Everything else stays out of the way.", insights: "Insights", viewProgress: "View my progress",
    recentAverage: "recent average", openReminders: "Open reminders", brainGarden: "Brain garden", playGame: "Play a cognitive game",
    chooseActivities: "Choose from 10 activities", adaptiveLevels: "50 adaptive levels", aiPick: "AI pick",
    level: "Level", best: "Best", pending: "Pending", tapComplete: "Tap when completed", tasksCompleted: "tasks completed",
    recentFirst: "Most recent completed tasks are shown first.", showFewer: "Show fewer", viewAll: "View all",
    correct: "correct", round: "Round", rememberItem: "Remember this item", rememberOrder: "Remember the items in this exact order",
    rememberCarefully: "Remember carefully—the question appears quickly.", exactQuestion: "Which exact item or order did you see?",
    unscramble: "Unscramble this familiar word", chooseWord: "Choose the correct word before time runs out.", whichWord: "Which word is correct?",
    nextRound: "Next round", seeScore: "See my score", sessionComplete: "Your five-round memory session is complete.",
    outOf100: "out of 100", correctAnswers: "Correct answers", averageResponse: "Average response", difficultyLevel: "Difficulty level",
    nextLevel: "Next level", dailyStreak: "Daily streak", saveFinish: "Save score and finish", continueLevel: "Continue to Level",
    matched: "matched", misses: "misses", matchPairs: "Match", pairs: "pairs", hiddenCard: "Hidden card",
    score: "Score", highestLevel: "You completed the highest level.", gentlePractice: "Replay this level for gentle practice.",
    unlockedPair: "is unlocked with one more pair.", attempt: "Attempt", tapStart: "Tap start for attempt 1 of 5",
    waitGreen: "Wait for green…", tapNow: "TAP NOW!", tooSoon: "Too soon — 700 ms penalty", fiveComplete: "Five attempts complete",
    goodTap: "Good. Tap for attempt", respondGreen: "Respond only when the panel turns green.", averageReaction: "ms average reaction",
    accuracyFirst: "Accuracy matters more than rushing. Try again when ready.", whoIs: "Who is", chooseRelationship: "Choose their relationship to you.",
    recognised: "recognised correctly", question: "Question", relationshipSister: "Sister", relationshipBrother: "Brother",
    relationshipDaughter: "Daughter", relationshipFather: "Father", relationshipMother: "Mother", relationshipFriend: "Friend",
    relationshipWife: "Wife", relationshipHusband: "Husband", supportiveFooter: "Supportive information only — always follow your clinician’s advice.",
    privateDesign: "Private by design"
  },
  hi: {
    goodMorning: "सुप्रभात", goodAfternoon: "नमस्कार", goodEvening: "शुभ संध्या", backHome: "होम पर वापस जाएँ", region: "असम · मेघालय · पूर्वोत्तर देखभाल",
    cognitiveProgress: "संज्ञानात्मक प्रगति", remindersPlan: "रिमाइंडर और देखभाल योजना", adaptiveGames: "अनुकूलित स्मृति खेल",
    progressIntro: "स्कोर, रुझान और हर खेल के बाद AI के निर्णय देखें।", remindersIntro: "आने वाले और पूरे किए गए काम देखें।", gamesIntro: "अपने वर्तमान स्तर के अनुसार खेल चुनें।",
    memoryPerformance: "स्मृति प्रदर्शन", buildingBaseline: "प्रारंभिक स्तर बन रहा है", cognitiveLevel: "संज्ञानात्मक स्तर", averageScore: "औसत स्कोर",
    steadyImproving: "प्रदर्शन स्थिर है या बेहतर हो रहा है।", lighterSession: "आज हल्का अभ्यास सहायक हो सकता है।", startBaseline: "व्यक्तिगत प्रारंभिक स्तर के लिए पाँच राउंड का खेल पूरा करें।",
    memoriesFamily: "मेरी यादें और परिवार", emergency: "आपातकाल — देखभालकर्ता को बताएँ", careSpace: "आपका देखभाल स्थान", whatDo: "आप क्या करना चाहेंगे?",
    chooseArea: "एक भाग चुनें। बाकी चीज़ें रास्ते से हट जाएँगी।", insights: "जानकारी", viewProgress: "मेरी प्रगति देखें", recentAverage: "हाल का औसत",
    openReminders: "रिमाइंडर खोलें", brainGarden: "मस्तिष्क अभ्यास", playGame: "स्मृति खेल खेलें", chooseActivities: "10 गतिविधियों में से चुनें", adaptiveLevels: "50 अनुकूल स्तर", aiPick: "AI की पसंद",
    level: "स्तर", best: "सर्वश्रेष्ठ", pending: "बाकी", tapComplete: "पूरा होने पर टैप करें", tasksCompleted: "काम पूरे", recentFirst: "नए पूरे किए गए काम पहले दिख रहे हैं।",
    showFewer: "कम दिखाएँ", viewAll: "सभी देखें", correct: "सही", round: "राउंड", rememberItem: "इस वस्तु को याद रखें", rememberOrder: "वस्तुओं का यही क्रम याद रखें",
    rememberCarefully: "ध्यान से याद रखें—प्रश्न जल्दी आएगा।", exactQuestion: "आपने कौन-सी वस्तु या क्रम देखा?", unscramble: "इस परिचित शब्द को सही क्रम में लगाएँ",
    chooseWord: "समय खत्म होने से पहले सही शब्द चुनें।", whichWord: "सही शब्द कौन-सा है?", nextRound: "अगला राउंड", seeScore: "मेरा स्कोर देखें",
    sessionComplete: "आपका पाँच राउंड का स्मृति अभ्यास पूरा हुआ।", outOf100: "100 में से", correctAnswers: "सही उत्तर", averageResponse: "औसत समय", difficultyLevel: "कठिनाई स्तर",
    nextLevel: "अगला स्तर", dailyStreak: "दैनिक सिलसिला", saveFinish: "स्कोर सहेजें और समाप्त करें", continueLevel: "अगले स्तर पर जाएँ",
    matched: "जोड़े मिले", misses: "गलतियाँ", matchPairs: "मिलाएँ", pairs: "जोड़े", hiddenCard: "छिपा कार्ड", score: "स्कोर", highestLevel: "आपने सबसे ऊँचा स्तर पूरा कर लिया।",
    gentlePractice: "हल्के अभ्यास के लिए यह स्तर फिर खेलें।", unlockedPair: "एक अतिरिक्त जोड़े के साथ खुल गया है।", attempt: "प्रयास", tapStart: "5 में से पहले प्रयास के लिए टैप करें",
    waitGreen: "हरा होने तक रुकें…", tapNow: "अभी टैप करें!", tooSoon: "बहुत जल्दी — 700 ms जुर्माना", fiveComplete: "पाँच प्रयास पूरे", goodTap: "अच्छा। अगले प्रयास के लिए टैप करें",
    respondGreen: "पैनल हरा होने पर ही जवाब दें।", averageReaction: "ms औसत प्रतिक्रिया", accuracyFirst: "जल्दी से अधिक सही होना जरूरी है। फिर प्रयास करें।",
    whoIs: "कौन हैं", chooseRelationship: "अपने साथ उनका रिश्ता चुनें।", recognised: "को सही पहचाना", question: "प्रश्न", relationshipSister: "बहन", relationshipBrother: "भाई",
    relationshipDaughter: "बेटी", relationshipFather: "पिता", relationshipMother: "माँ", relationshipFriend: "मित्र", relationshipWife: "पत्नी", relationshipHusband: "पति",
    supportiveFooter: "केवल सहायक जानकारी — हमेशा चिकित्सक की सलाह मानें।", privateDesign: "गोपनीयता को ध्यान में रखकर बनाया गया"
  },
  as: {
    goodMorning:"সুপ্ৰভাত",goodAfternoon:"শুভ দুপৰীয়া",goodEvening:"শুভ সন্ধিয়া",backHome:"মূল পৃষ্ঠালৈ ঘূৰি যাওক",region:"অসম · মেঘালয় · উত্তৰ-পূব যত্ন",cognitiveProgress:"জ্ঞানীয় অগ্ৰগতি",remindersPlan:"সোঁৱৰাই দিয়া আৰু যত্ন পৰিকল্পনা",adaptiveGames:"খাপ খোৱা স্মৃতি খেল",progressIntro:"প্ৰতিটো খেলৰ পাছৰ নম্বৰ, ধাৰা আৰু AI সিদ্ধান্ত চাওক।",remindersIntro:"আগন্তুক আৰু সম্পূৰ্ণ কাম চাওক।",gamesIntro:"বৰ্তমান স্তৰ অনুসৰি এটা খেল বাছক।",memoryPerformance:"স্মৃতিৰ প্ৰদৰ্শন",buildingBaseline:"আৰম্ভণিৰ মান তৈয়াৰ হৈছে",cognitiveLevel:"জ্ঞানীয় স্তৰ",averageScore:"গড় নম্বৰ",steadyImproving:"প্ৰদৰ্শন স্থিৰ বা উন্নত হৈছে।",lighterSession:"আজি পাতল অনুশীলনে সহায় কৰিব পাৰে।",startBaseline:"নিজৰ আৰম্ভণিৰ মান পাবলৈ পাঁচ ৰাউণ্ডৰ খেল শেষ কৰক।",memoriesFamily:"মোৰ স্মৃতি আৰু পৰিয়াল",emergency:"জৰুৰী — যত্ন লোৱা ব্যক্তিক জনাওক",careSpace:"আপোনাৰ যত্ন স্থান",whatDo:"আপুনি কি কৰিব বিচাৰে?",chooseArea:"এটা অংশ বাছক। বাকীখিনি আঁতৰি থাকিব।",insights:"অন্তৰ্দৃষ্টি",viewProgress:"মোৰ অগ্ৰগতি চাওক",recentAverage:"শেহতীয়া গড়",openReminders:"সোঁৱৰাই দিয়াবোৰ খোলক",brainGarden:"মগজুৰ বাগিচা",playGame:"স্মৃতি খেল খেলক",chooseActivities:"১০টা কাৰ্যৰ পৰা বাছক",adaptiveLevels:"৫০টা খাপ খোৱা স্তৰ",aiPick:"AI পছন্দ",level:"স্তৰ",best:"শ্ৰেষ্ঠ",pending:"বাকী",tapComplete:"সম্পূৰ্ণ হলে টেপ কৰক",tasksCompleted:"কাম সম্পূৰ্ণ",recentFirst:"শেহতীয়াকৈ সম্পূৰ্ণ কৰা কাম প্ৰথমে দেখুওৱা হৈছে।",showFewer:"কম দেখুৱাওক",viewAll:"সকলো চাওক",correct:"শুদ্ধ",round:"ৰাউণ্ড",rememberItem:"এই বস্তুটো মনত ৰাখক",rememberOrder:"বস্তুবোৰ ঠিক এই ক্ৰমত মনত ৰাখক",rememberCarefully:"সাৱধানে মনত ৰাখক—প্ৰশ্নটো সোনকালে আহিব।",exactQuestion:"আপুনি কোন বস্তু বা ক্ৰম দেখিছিল?",unscramble:"এই চিনাকি শব্দটো সজাওক",chooseWord:"সময় শেষ হোৱাৰ আগতে শুদ্ধ শব্দ বাছক।",whichWord:"শুদ্ধ শব্দ কোনটো?",nextRound:"পৰৱৰ্তী ৰাউণ্ড",seeScore:"মোৰ নম্বৰ চাওক",sessionComplete:"আপোনাৰ পাঁচ ৰাউণ্ডৰ স্মৃতি অনুশীলন সম্পূৰ্ণ।",outOf100:"১০০ৰ ভিতৰত",correctAnswers:"শুদ্ধ উত্তৰ",averageResponse:"গড় সময়",difficultyLevel:"কঠিনতা স্তৰ",nextLevel:"পৰৱৰ্তী স্তৰ",dailyStreak:"দৈনিক ধাৰা",saveFinish:"নম্বৰ সাঁচি শেষ কৰক",continueLevel:"স্তৰলৈ আগবাঢ়ক",matched:"মিলিছে",misses:"ভুল",matchPairs:"মিলাওক",pairs:"যোৰ",hiddenCard:"ঢকা কাৰ্ড",score:"নম্বৰ",highestLevel:"আপুনি সৰ্বোচ্চ স্তৰ সম্পূৰ্ণ কৰিলে।",gentlePractice:"সহজ অনুশীলনৰ বাবে পুনৰ খেলক।",unlockedPair:"আৰু এটা যোৰৰ সৈতে খোলা হৈছে।",attempt:"চেষ্টা",tapStart:"৫ৰ ভিতৰত প্ৰথম চেষ্টা আৰম্ভ কৰিবলৈ টেপ কৰক",waitGreen:"সেউজীয়া হোৱালৈ অপেক্ষা কৰক…",tapNow:"এতিয়া টেপ কৰক!",tooSoon:"বেছি সোনকাল — ৭০০ ms জৰিমনা",fiveComplete:"পাঁচটা চেষ্টা সম্পূৰ্ণ",goodTap:"ভাল। পৰৱৰ্তী চেষ্টা কৰিবলৈ টেপ কৰক",respondGreen:"পেনেল সেউজীয়া হলেহে সঁহাৰি দিয়ক।",averageReaction:"ms গড় প্ৰতিক্ৰিয়া",accuracyFirst:"খৰখেদাতকৈ শুদ্ধতা গুৰুত্বপূৰ্ণ। পুনৰ চেষ্টা কৰক।",whoIs:"কোন হয়",chooseRelationship:"আপোনাৰ সৈতে সম্পৰ্ক বাছক।",recognised:"জনক শুদ্ধ চিনাক্ত",question:"প্ৰশ্ন",relationshipSister:"ভনী",relationshipBrother:"ভাই",relationshipDaughter:"জীয়ৰী",relationshipFather:"দেউতা",relationshipMother:"মা",relationshipFriend:"বন্ধু",relationshipWife:"পত্নী",relationshipHusband:"স্বামী",supportiveFooter:"কেৱল সহায়ক তথ্য — সদায় চিকিৎসকৰ পৰামৰ্শ মানক।",privateDesign:"গোপনীয়তাৰ বাবে নিৰ্মিত"
  },
  bn: {
    goodMorning:"সুপ্রভাত",goodAfternoon:"শুভ দুপুর",goodEvening:"শুভ সন্ধ্যা",backHome:"হোমে ফিরে যান",region:"আসাম · মেঘালয় · উত্তর-পূর্ব যত্ন",cognitiveProgress:"জ্ঞানীয় অগ্রগতি",remindersPlan:"রিমাইন্ডার ও যত্ন পরিকল্পনা",adaptiveGames:"অভিযোজিত স্মৃতি খেলা",progressIntro:"প্রতিটি খেলার পর স্কোর, প্রবণতা ও AI সিদ্ধান্ত দেখুন।",remindersIntro:"আসন্ন ও সম্পন্ন কাজ দেখুন।",gamesIntro:"বর্তমান স্তরের উপযোগী খেলা বেছে নিন।",memoryPerformance:"স্মৃতির পারফরম্যান্স",buildingBaseline:"প্রাথমিক মান তৈরি হচ্ছে",cognitiveLevel:"জ্ঞানীয় স্তর",averageScore:"গড় স্কোর",steadyImproving:"পারফরম্যান্স স্থির বা উন্নত হচ্ছে।",lighterSession:"আজ হালকা অনুশীলন সাহায্য করতে পারে।",startBaseline:"নিজস্ব প্রাথমিক মান পেতে পাঁচ রাউন্ডের খেলা শেষ করুন।",memoriesFamily:"আমার স্মৃতি ও পরিবার",emergency:"জরুরি — পরিচর্যাকারীকে জানান",careSpace:"আপনার যত্নের স্থান",whatDo:"আপনি কী করতে চান?",chooseArea:"একটি বিভাগ বেছে নিন। বাকি সব আড়ালে থাকবে।",insights:"অন্তর্দৃষ্টি",viewProgress:"আমার অগ্রগতি দেখুন",recentAverage:"সাম্প্রতিক গড়",openReminders:"রিমাইন্ডার খুলুন",brainGarden:"মস্তিষ্কের বাগান",playGame:"স্মৃতি খেলা খেলুন",chooseActivities:"১০টি কার্যকলাপ থেকে বেছে নিন",adaptiveLevels:"৫০টি অভিযোজিত স্তর",aiPick:"AI পছন্দ",level:"স্তর",best:"সেরা",pending:"বাকি",tapComplete:"সম্পন্ন হলে ট্যাপ করুন",tasksCompleted:"কাজ সম্পন্ন",recentFirst:"সাম্প্রতিক সম্পন্ন কাজ আগে দেখানো হচ্ছে।",showFewer:"কম দেখান",viewAll:"সব দেখুন",correct:"সঠিক",round:"রাউন্ড",rememberItem:"এই বস্তুটি মনে রাখুন",rememberOrder:"বস্তুগুলো ঠিক এই ক্রমে মনে রাখুন",rememberCarefully:"মন দিয়ে মনে রাখুন—প্রশ্নটি দ্রুত আসবে।",exactQuestion:"আপনি কোন বস্তু বা ক্রম দেখেছিলেন?",unscramble:"পরিচিত শব্দটি সাজান",chooseWord:"সময় শেষ হওয়ার আগে সঠিক শব্দ বেছে নিন।",whichWord:"সঠিক শব্দ কোনটি?",nextRound:"পরের রাউন্ড",seeScore:"আমার স্কোর দেখুন",sessionComplete:"আপনার পাঁচ রাউন্ডের স্মৃতি অনুশীলন সম্পন্ন।",outOf100:"১০০-এর মধ্যে",correctAnswers:"সঠিক উত্তর",averageResponse:"গড় সময়",difficultyLevel:"কঠিনতার স্তর",nextLevel:"পরের স্তর",dailyStreak:"দৈনিক ধারা",saveFinish:"স্কোর সেভ করে শেষ করুন",continueLevel:"স্তরে যান",matched:"মিলেছে",misses:"ভুল",matchPairs:"মেলান",pairs:"জোড়া",hiddenCard:"লুকানো কার্ড",score:"স্কোর",highestLevel:"আপনি সর্বোচ্চ স্তর সম্পন্ন করেছেন।",gentlePractice:"সহজ অনুশীলনের জন্য আবার খেলুন।",unlockedPair:"আরও একটি জোড়াসহ খুলেছে।",attempt:"চেষ্টা",tapStart:"৫টির প্রথম চেষ্টা শুরু করতে ট্যাপ করুন",waitGreen:"সবুজ হওয়া পর্যন্ত অপেক্ষা করুন…",tapNow:"এখন ট্যাপ করুন!",tooSoon:"খুব তাড়াতাড়ি — ৭০০ ms জরিমানা",fiveComplete:"পাঁচটি চেষ্টা সম্পন্ন",goodTap:"ভালো। পরের চেষ্টার জন্য ট্যাপ করুন",respondGreen:"প্যানেল সবুজ হলেই সাড়া দিন।",averageReaction:"ms গড় প্রতিক্রিয়া",accuracyFirst:"তাড়াহুড়োর চেয়ে সঠিকতা গুরুত্বপূর্ণ। আবার চেষ্টা করুন।",whoIs:"কে",chooseRelationship:"আপনার সঙ্গে সম্পর্ক বেছে নিন।",recognised:"জনকে সঠিক চিনেছেন",question:"প্রশ্ন",relationshipSister:"বোন",relationshipBrother:"ভাই",relationshipDaughter:"মেয়ে",relationshipFather:"বাবা",relationshipMother:"মা",relationshipFriend:"বন্ধু",relationshipWife:"স্ত্রী",relationshipHusband:"স্বামী",supportiveFooter:"শুধু সহায়ক তথ্য — সবসময় চিকিৎসকের পরামর্শ মানুন।",privateDesign:"গোপনীয়তাকে গুরুত্ব দিয়ে তৈরি"
  },
  kha: {
    goodMorning:"Khublei mynstep",goodAfternoon:"Khublei mynsngi",goodEvening:"Khublei janmiet",backHome:"Phai biang sha home",region:"Assam · Meghalaya · NER care",cognitiveProgress:"Ka jingkiew ha ka jingmut",remindersPlan:"Ki jingpynkynmaw bad ka plan sumar",adaptiveGames:"Ki jingïalehkai jingkynmaw",progressIntro:"Peit ïa ki score, ki jingkylla bad ki rai AI hadien man ka jingïalehkai.",remindersIntro:"Peit ïa ki kam ban wan bad kiba la dep.",gamesIntro:"Jied ka jingïalehkai katkum ka level mynta.",memoryPerformance:"Ka jingtrei ka jingkynmaw",buildingBaseline:"Dang tei ïa ka baseline",cognitiveLevel:"Level jingmut",averageScore:"Average score",steadyImproving:"Ka jingtrei ka neh ne ka nang bha.",lighterSession:"Ka session kaba suk ka lah ban iarap mynta.",startBaseline:"Pyndep ïa ka jingïalehkai san round ban ioh baseline.",memoriesFamily:"Ki jingkynmaw bad ka ïing",emergency:"Emergency — pyntip nongsumar",careSpace:"Ka jaka sumar jong phi",whatDo:"Phi kwah ban leh aiu?",chooseArea:"Jied tang kawei ka bynta.",insights:"Jingtip",viewProgress:"Peit ka jingkiew jong nga",recentAverage:"average ba dang shen",openReminders:"Plie ki jingpynkynmaw",brainGarden:"Ka kper jingmut",playGame:"Lehkai ka memory game",chooseActivities:"Jied na 10 tylli",adaptiveLevels:"50 tylli ki level",aiPick:"AI jied",level:"Level",best:"Ba bha tam",pending:"Dang sah",tapComplete:"Tap ynda la dep",tasksCompleted:"kam la dep",recentFirst:"Ki kam ba dang dep ki paw shwa.",showFewer:"Pynpaw khyndiat",viewAll:"Peit baroh",correct:"dei",round:"Round",rememberItem:"Kynmaw ïa kane",rememberOrder:"Kynmaw ïa kane ka jingïaid ryntih",rememberCarefully:"Kynmaw bha—ka jingkylli kan wan kloi.",exactQuestion:"Kaei kaba phi la iohi?",unscramble:"Pynbeit ïa kane ka kyntien",chooseWord:"Jied ka kyntien kaba dei shwa ban kut por.",whichWord:"Kano ka kyntien kaba dei?",nextRound:"Round ba bud",seeScore:"Peit score",sessionComplete:"Ka memory session san round ka la dep.",outOf100:"na 100",correctAnswers:"Jubab ba dei",averageResponse:"Por average",difficultyLevel:"Level jingeh",nextLevel:"Level ba bud",dailyStreak:"Daily streak",saveFinish:"Save score bad pynkut",continueLevel:"Bteng sha Level",matched:"la ïahap",misses:"bakla",matchPairs:"Pynïahap",pairs:"pair",hiddenCard:"Card ba rieh",score:"Score",highestLevel:"Phi la pyndep ïa ka level ba heh tam.",gentlePractice:"Lehkai biang na ka bynta ka practice kaba suk.",unlockedPair:"la plie bad sa kawei ka pair.",attempt:"Attempt",tapStart:"Tap ban sdang attempt 1 na 5",waitGreen:"Ap haduh ba kan long green…",tapNow:"TAP MYNTA!",tooSoon:"Kloi palat — 700 ms penalty",fiveComplete:"San attempt la dep",goodTap:"Bha. Tap ïa ka attempt ba bud",respondGreen:"Jubab tang ynda ka panel ka long green.",averageReaction:"ms average reaction",accuracyFirst:"Ka jubab ba dei ka kham kongsan. Pyrshang biang.",whoIs:"Uei/Uei ka",chooseRelationship:"Jied ka jingïadei bad phi.",recognised:"la ithuh bha",question:"Jingkylli",relationshipSister:"Para kynthei",relationshipBrother:"Para shynrang",relationshipDaughter:"Khun kynthei",relationshipFather:"Kpa",relationshipMother:"Kmiei",relationshipFriend:"Lok",relationshipWife:"Kmie",relationshipHusband:"Shynrang",supportiveFooter:"Jingtip jingïarap — bud ïa ka jingai jingmut doktor.",privateDesign:"La shna ban long shimet"
  },
  mni: {
    goodMorning:"নুংথাংবা অয়ুক",goodAfternoon:"নুংথাংবা নুমিদাং",goodEvening:"নুংথাংবা নুমিদাং",backHome:"হোমদা হল্লকউ",region:"অসম · মেঘালয় · NER কেয়র",cognitiveProgress:"খঙবা-নিংশিংবগী খোংচৎ",remindersPlan:"রিমাইন্দর অমসুং কেয়র প্লান",adaptiveGames:"খোংচৎ মতুং ইন্না হোংদোকপা মেমোরি গেম",progressIntro:"গেম খুদিংগী মতুংদা স্কোর, ট্রেন্দ অমসুং AI-গী ৱারেপ য়েংবিয়ু।",remindersIntro:"লাক্কদবা অমসুং লোইরবা থবকশিং য়েংবিয়ু।",gamesIntro:"হৌজিক্কী লেভেলগা চান্নবা গেম খল্লু।",memoryPerformance:"মেমোরি পারফোরমেন্স",buildingBaseline:"বেসলাইন শেমগৎলি",cognitiveLevel:"কগনিটিভ লেভেল",averageScore:"এভরেজ স্কোর",steadyImproving:"পারফোরমেন্স লেপ্পা নত্ত্রগা ফগৎলি।",lighterSession:"ঙসি লাইবা প্রেক্তিসনা মতেং পাংগনি।",startBaseline:"পার্সোনেল বেসলাইনগীদমক রাউন্দ মঙা লোইশিনবিয়ু।",memoriesFamily:"ঐগী নীংশিং অমসুং ইমুং",emergency:"ইমর্জেন্সি — কেয়রগিভরদা খঙহল্লু",careSpace:"নহাক্কী কেয়র স্পেস",whatDo:"নহাক করিগুম্বা তৌবা পাম্ব্রা?",chooseArea:"মফম অমা খল্লু। অতৈ অদু লোৎতুনা লৈগনি।",insights:"ইনসাইট",viewProgress:"ঐগী খোংচৎ য়েংবিয়ু",recentAverage:"নৌবা এভরেজ",openReminders:"রিমাইন্দরশিং হাংদোকউ",brainGarden:"ব্রেন গার্দেন",playGame:"মেমোরি গেম শানবিয়ু",chooseActivities:"এক্টিভিটি ১০দগী খল্লু",adaptiveLevels:"এদাপ্টিভ লেভেল ৫০",aiPick:"AI খল্লবা",level:"লেভেল",best:"খ্বাইদগী ফবা",pending:"লোইদ্রি",tapComplete:"লোইরবদা তেপ তৌবিয়ু",tasksCompleted:"থবক লোইরে",recentFirst:"খ্বাইদগী নৌনা লোইরবা থবক হান্না উৎলি।",showFewer:"খরা তম্না উৎলু",viewAll:"পুম্নমক য়েংবিয়ু",correct:"চুম্মি",round:"রাউন্দ",rememberItem:"পোৎ অসি নীংশিংবিয়ু",rememberOrder:"পোৎশিং অসি মথং-মনাও অসিদা নীংশিংবিয়ু",rememberCarefully:"চেকশিন্না নীংশিংবিয়ু—ৱাহং থুনা লাক্কনি।",exactQuestion:"নহাক্না করম্বা পোৎ নত্ত্রগা মথং উরম্বগে?",unscramble:"চঙশিন্নবা ৱাহৈ অসি মথং চুম্না শেম্মু",chooseWord:"মতম লোইদ্রিঙৈদা ৱাহৈ চুম্বা খল্লু।",whichWord:"ৱাহৈ চুম্বা করম্বনো?",nextRound:"মথংগী রাউন্দ",seeScore:"ঐগী স্কোর য়েংবিয়ু",sessionComplete:"নহাক্কী রাউন্দ মঙাগী মেমোরি সেসন লোইরে।",outOf100:"১০০দগী",correctAnswers:"পাউখুম চুম্বা",averageResponse:"এভরেজ মতম",difficultyLevel:"অরুবা লেভেল",nextLevel:"মথংগী লেভেল",dailyStreak:"নুমিদাংগী স্ত্রিক",saveFinish:"স্কোর সেভ তৌদুনা লোইশিনবিয়ু",continueLevel:"লেভেলদা মখা চত্থবিয়ু",matched:"চান্নরে",misses:"অশোয়বা",matchPairs:"চান্নহনবিয়ু",pairs:"পেয়র",hiddenCard:"লোৎলবা কার্দ",score:"স্কোর",highestLevel:"নহাক্না খ্বাইদগী ৱাংবা লেভেল লোইরে।",gentlePractice:"লাইবা প্রেক্তিসগীদমক অমুক শানবিয়ু।",unlockedPair:"পেয়র অমা হেন্না হাপতুনা হাংদোক্লে।",attempt:"হোৎনবা",tapStart:"মঙাদগী অহানবা হোৎনবা হৌনবা তেপ তৌবিয়ু",waitGreen:"অশংবা ওইদ্রিঙৈ ফাওবা ঙাইবিয়ু…",tapNow:"হৌজিক তেপ তৌবিয়ু!",tooSoon:"য়াম্না থুনা — ৭০০ ms পেনাল্টি",fiveComplete:"হোৎনবা মঙা লোইরে",goodTap:"ফরে। মথংগী হোৎনবগীদমক তেপ তৌবিয়ু",respondGreen:"পেনেল অশংবা ওইরবখক্তদা পাউখুম পীবিয়ু।",averageReaction:"ms এভরেজ রিএক্সন",accuracyFirst:"থুনা তৌবদগী চুম্না তৌবা হেন্না মরুওই। অমুক হোৎনবিয়ু।",whoIs:"কনানো",chooseRelationship:"নহাক্কা মখোয়গী মরী খল্লু।",recognised:"মী চুম্না শকখঙলে",question:"ৱাহং",relationshipSister:"নুপী মচা",relationshipBrother:"নুপা মচা",relationshipDaughter:"মচানুপী",relationshipFather:"মপা",relationshipMother:"মমা",relationshipFriend:"মরূপ",relationshipWife:"নুপী",relationshipHusband:"নুপা",supportiveFooter:"মতেংগী ঈপাউখক্তমক — ডোক্তরগী ৱারোল মতম পুম্নমক্তা ইল্লু।",privateDesign:"প্রাইভেসিগীদমক শেম্বা"
  },
  nag: {
    goodMorning:"Good morning",goodAfternoon:"Good afternoon",goodEvening:"Good evening",backHome:"Home te wapas jai",region:"Assam · Meghalaya · NER care",cognitiveProgress:"Monor progress",remindersPlan:"Reminder aru care plan",adaptiveGames:"Level hisab memory games",progressIntro:"Prottek game laga score, trend aru AI decision sabi.",remindersIntro:"Ahibole thaka aru complete kora kaam sabi.",gamesIntro:"Etiya laga level hisab ekta game choose koribi.",memoryPerformance:"Memory performance",buildingBaseline:"Baseline bonai ase",cognitiveLevel:"Monor level",averageScore:"Average score",steadyImproving:"Performance steady ase nohoile improve hoi ase.",lighterSession:"Aji olop easy practice korile bhal hobo.",startBaseline:"Nijor baseline banabole five-round game complete koribi.",memoriesFamily:"Moi laga memories aru family",emergency:"Emergency — caregiver ke jonabi",careSpace:"Apuni laga care space",whatDo:"Apuni ki koribo mon ase?",chooseArea:"Ekta section choose koribi. Baki sob side te thakibo.",insights:"Progress",viewProgress:"Moi laga progress sabi",recentAverage:"recent average",openReminders:"Reminder khulibi",brainGarden:"Brain garden",playGame:"Memory game khelibi",chooseActivities:"10 ta activity pora choose koribi",adaptiveLevels:"50 ta adaptive level",aiPick:"AI choice",level:"Level",best:"Best",pending:"Pending",tapComplete:"Complete hole tap koribi",tasksCompleted:"kaam complete",recentFirst:"Notun complete kora kaam age te dikhai ase.",showFewer:"Kom dikhabi",viewAll:"Sob sabi",correct:"thik",round:"Round",rememberItem:"Eitu item yaad rakhibi",rememberOrder:"Item khan ekdom eitu order te yaad rakhibi",rememberCarefully:"Bhal para yaad rakhibi—question joldi ahibo.",exactQuestion:"Apuni kun item nohoile order dikhise?",unscramble:"Eitu jana word thik order te sajabi",chooseWord:"Time khotom nohoar age thik word choose koribi.",whichWord:"Kun word thik ase?",nextRound:"Next round",seeScore:"Moi laga score sabi",sessionComplete:"Apuni laga five-round memory session complete hoise.",outOf100:"100 pora",correctAnswers:"Thik answer",averageResponse:"Average time",difficultyLevel:"Difficulty level",nextLevel:"Next level",dailyStreak:"Daily streak",saveFinish:"Score save kori finish",continueLevel:"Level te jai",matched:"match hoise",misses:"mistake",matchPairs:"Match",pairs:"pair",hiddenCard:"Lukha card",score:"Score",highestLevel:"Apuni sobse bisi level complete korise.",gentlePractice:"Easy practice nimite eitu level aru ekbar khelibi.",unlockedPair:"aru ekta pair logot unlock hoise.",attempt:"Attempt",tapStart:"5 pora attempt 1 start koribole tap koribi",waitGreen:"Green nohoa tak wait koribi…",tapNow:"ETIYA TAP KORIBI!",tooSoon:"Bisi joldi — 700 ms penalty",fiveComplete:"Five attempt complete",goodTap:"Bhal. Next attempt nimite tap koribi",respondGreen:"Panel green hole he tap koribi.",averageReaction:"ms average reaction",accuracyFirst:"Joldi pora thik answer bisi important. Aru ekbar try koribi.",whoIs:"Kun ase",chooseRelationship:"Apuni logot tai laga relation choose koribi.",recognised:"jon thik para sinise",question:"Question",relationshipSister:"Sister",relationshipBrother:"Brother",relationshipDaughter:"Daughter",relationshipFather:"Father",relationshipMother:"Mother",relationshipFriend:"Friend",relationshipWife:"Wife",relationshipHusband:"Husband",supportiveFooter:"Supportive information he — doctor laga advice hodai follow koribi.",privateDesign:"Privacy nimite bonai ase"
  }
};
const languageEssentials: Record<string, Record<string, string>> = {
  en: { secureFamily:"Secure care for every family",landingTitle:"Memory care feels lighter when you’re together.",landingSubtitle:"Neurovia connects gentle cognitive activities, daily reminders and trusted caregivers in one calm, private space.",encrypted:"Encrypted care records",controlAccess:"You control who connects",calmPath:"A calmer path forward",builtFor:"Built for patients and the people who care for them",footerDisclaimer:"Supportive information only — not a substitute for medical care.",northeast:"Made for North Eastern India" },
  hi: { secureFamily:"हर परिवार के लिए सुरक्षित देखभाल",landingTitle:"साथ होने पर स्मृति की देखभाल आसान लगती है।",landingSubtitle:"Neurovia शांत और निजी स्थान में स्मृति अभ्यास, दैनिक रिमाइंडर और भरोसेमंद देखभालकर्ताओं को जोड़ता है।",encrypted:"एन्क्रिप्टेड देखभाल रिकॉर्ड",controlAccess:"कौन जुड़ेगा, यह आप तय करते हैं",calmPath:"आगे बढ़ने का शांत रास्ता",builtFor:"मरीज़ों और उनकी देखभाल करने वालों के लिए बनाया गया",footerDisclaimer:"केवल सहायक जानकारी — चिकित्सा देखभाल का विकल्प नहीं।",northeast:"पूर्वोत्तर भारत के लिए बनाया गया",upcoming:"आने वाले",completedTab:"पूरे हुए",noUpcoming:"कोई आगामी रिमाइंडर नहीं",noCompleted:"अभी कोई पूरा रिमाइंडर नहीं" },
  as: { secureFamily:"প্ৰতিটো পৰিয়ালৰ বাবে সুৰক্ষিত যত্ন",landingTitle:"একে লগে থাকিলে স্মৃতিৰ যত্ন সহজ হয়।",landingSubtitle:"Neurovia-এ কোমল স্মৃতি অনুশীলন, দৈনিক সোঁৱৰাই দিয়া আৰু বিশ্বাসযোগ্য যত্ন লোৱা লোকক এটা শান্ত ব্যক্তিগত স্থানত সংযোগ কৰে।",encrypted:"এনক্ৰিপ্ট কৰা যত্নৰ নথি",controlAccess:"কোন সংযোগ কৰিব সেয়া আপুনি ঠিক কৰে",calmPath:"আগলৈ যোৱাৰ শান্ত পথ",builtFor:"ৰোগী আৰু যত্ন লোৱা লোকৰ বাবে নিৰ্মিত",footerDisclaimer:"কেৱল সহায়ক তথ্য — চিকিৎসাৰ বিকল্প নহয়।",northeast:"উত্তৰ-পূব ভাৰতৰ বাবে নিৰ্মিত",upcoming:"আগন্তুক",completedTab:"সম্পূৰ্ণ",noUpcoming:"কোনো আগন্তুক সোঁৱৰাই দিয়া নাই",noCompleted:"এতিয়াও কোনো সম্পূৰ্ণ সোঁৱৰাই দিয়া নাই" },
  bn: { secureFamily:"প্রতিটি পরিবারের জন্য নিরাপদ যত্ন",landingTitle:"একসঙ্গে থাকলে স্মৃতির যত্ন সহজ হয়।",landingSubtitle:"Neurovia কোমল স্মৃতি অনুশীলন, দৈনিক রিমাইন্ডার ও বিশ্বস্ত পরিচর্যাকারীদের একটি শান্ত ব্যক্তিগত স্থানে যুক্ত করে।",encrypted:"এনক্রিপ্ট করা যত্নের রেকর্ড",controlAccess:"কে যুক্ত হবে তা আপনি ঠিক করেন",calmPath:"সামনে এগোনোর শান্ত পথ",builtFor:"রোগী ও তাদের পরিচর্যাকারীদের জন্য তৈরি",footerDisclaimer:"শুধু সহায়ক তথ্য — চিকিৎসার বিকল্প নয়।",northeast:"উত্তর-পূর্ব ভারতের জন্য তৈরি",upcoming:"আসন্ন",completedTab:"সম্পন্ন",noUpcoming:"কোনো আসন্ন রিমাইন্ডার নেই",noCompleted:"এখনও কোনো সম্পন্ন রিমাইন্ডার নেই" },
  kha: { secureFamily:"Ka jingsumar kaba shngain ïa man ka ïing",landingTitle:"Ka jingsumar jingkynmaw ka kham suk haba ngi don lang.",landingSubtitle:"Neurovia ka pynïasoh ïa ki jingïalehkai jingmut, ki jingpynkynmaw bad ki nongsumar ha ka jaka kaba jai jai bad shimet.",encrypted:"Ki record sumar ba la kyrshan",controlAccess:"Phi jied mano ban pynïasoh",calmPath:"Ka lynti kaba jai jai sha khmat",builtFor:"La shna na ka bynta ki nongpang bad nongsumar",footerDisclaimer:"Jingtip jingïarap — kam bujli ïa ka jingsumar doktor.",northeast:"La shna na ka bynta North Eastern India",upcoming:"Ban wan",completedTab:"La dep",noUpcoming:"Ym don jingpynkynmaw ban wan",noCompleted:"Ym pat don jingpynkynmaw ba la dep" },
  mni: { secureFamily:"ইমুং খুদিংগীদমক শোয়দনা ঙম্লবা কেয়র",landingTitle:"লয়ননা লৈমিন্নরবদি নীংশিংবগী কেয়র লাইথোকই।",landingSubtitle:"Neurovia-না লাইবা মেমোরি এক্টিভিটি, নুমিৎসিগী রিমাইন্দর অমসুং থাজবা কেয়রগিভরশিং প্রাইভেত মফম অমদা পুনশিল্লি।",encrypted:"এনক্রিপ্ত তৌরবা কেয়র রেকোর্দ",controlAccess:"কনা লিংক তৌগদগে নহাক্না খল্লি",calmPath:"মাঙজৌননা চৎনবগী শান্ত লম্বী",builtFor:"পেসেন্ত অমসুং কেয়রগিভরশিংগীদমক শেম্বা",footerDisclaimer:"মতেংগী ঈপাউখক্তমক — মেদিকেল কেয়রগী মহুৎ শিন্দে।",northeast:"অৱাং-নোংপোক ভারতকীদমক শেম্বা",upcoming:"লাক্কদবা",completedTab:"লোইরবা",noUpcoming:"লাক্কদবা রিমাইন্দর লৈতে",noCompleted:"লোইরবা রিমাইন্দর লৈত্রি" },
  nag: { hello:"Aji ekta shanti laga din start koribi",subtitle:"Ekta ekta chutu step, apuni laga care circle logot.",today:"Aji",reminders:"Apuni laga reminder",activities:"Brain garden",add:"Reminder add koribi",done:"complete",play:"Khelibi",care:"Care overview",sessions:"Eitu hafta laga activity",comfort:"Average performance",adherence:"Reminder follow kora",connect:"Patient connect koribi",share:"Apuni laga private patient code",listen:"Hunibi",privacy:"Private care space",signin:"Secure sign in",role:"Apuni Neurovia kineka use koribo?",patient:"Moi patient ase",caregiver:"Moi caregiver ase",continue:"Agete jai",consent:"Moi bujise Neurovia supportive information diye, medical advice laga replacement nohoi.",empty:"Etiya eku schedule nai",timeline:"Notun activity",signout:"Sign out",upcoming:"Ahibole ase",completedTab:"Complete",noUpcoming:"Ahibole reminder nai",noCompleted:"Etiya complete reminder nai",secureFamily:"Prottek family nimite secure care",landingTitle:"Ekloge thakile memory care olop easy lage.",landingSubtitle:"Neurovia gentle memory activity, daily reminder aru trusted caregiver ke ekta shanti private space te connect kore.",encrypted:"Encrypted care record",controlAccess:"Kun connect koribo apuni decide kore",calmPath:"Agete jabole shanti laga rasta",builtFor:"Patient aru care kora manu nimite bonai ase",footerDisclaimer:"Supportive information he — medical care laga replacement nohoi.",northeast:"North Eastern India nimite bonai ase" }
};
const careSafetyCopy: Record<string, Record<string, string>> = {
  en: {
    careTeam:"Care team",doctorAppointments:"Doctor & appointments",connectDoctor:"Connect with a doctor",safety:"Safety",mySafetyZone:"My safety zone",sharingActive:"Sharing is active",consentNeeded:"Consent needed",notActive:"Not active",selectDoctor:"Select doctor",noDoctor:"No doctor connected",setSafetyZone:"Set safety zone",boundaryActive:"Boundary active",notConfigured:"Not configured",careTeamIntro:"Manage trusted care connections, appointments and calls.",safetyZone:"Safety zone",safetyIntro:"A consent-based boundary and clear alerts for the care circle.",doctorSelection:"Doctor selection",connectedDoctor:"Connected doctor",connectADoctor:"Connect a doctor",doctorSearchHelp:"Search registered profiles across India or enter a doctor’s Neurovia code. Verification status is always shown.",searchDoctors:"Search by doctor, specialty, city or state",orPrivateCode:"or use a private code",connect:"Connect",myCareTeam:"My care team",caregiverConnectHelp:"Your caregiver can connect a doctor using the doctor’s private code.",scheduling:"Scheduling",newAppointment:"New appointment",connectBeforeScheduling:"Connect a doctor before scheduling.",dateTime:"Date and time",consultationType:"Consultation type",videoCall:"Video call",voiceCall:"Voice call",inPerson:"In person",reasonBrief:"Reason (keep it brief)",reasonPlaceholder:"Follow-up or concern",schedulingNow:"Scheduling…",scheduleAppointment:"Schedule appointment",consultations:"Consultations",appointments:"Appointments",careAppointment:"Care appointment",join:"Join",noAppointments:"No appointments scheduled.",verifiedRegistration:"HPR / registration verified",verificationPending:"Verification pending",appointmentScheduled:"Appointment scheduled.",safetyBoundary:"Safety boundary",familiarSafeArea:"Set a familiar safe area",live:"Live",notTracking:"Not tracking",safetyMap:"Safety zone map",setSafeBoundary:"Set a safe boundary",setupIntro:"Follow these three steps. The teal pin is the centre and can be dragged.",findCentre:"Find the correct centre",findCentreHelp:"Search the home/address, use the patient's last position, or tap the map.",searchHome:"Search home, landmark or address",search:"Search",searching:"Searching…",usePatientLocation:"Use patient location",useMyLocation:"Use my location",mapHelp:"You can also tap anywhere on the map or drag the teal pin to fine-tune the centre.",chooseAreaSize:"Choose the area size",circleUpdates:"The circle updates instantly.",zoneName:"Zone name",customRadius:"Custom radius",metres:"metres",checkSave:"Check and save",consentRemains:"The patient's one-time consent remains active when a boundary is edited.",saveSafetyZone:"Save safety zone",saveChanges:"Save changes",safetyZoneSaved:"Safety zone saved",locationSharing:"Location sharing",caregiverSetBoundary:"Your caregiver set this boundary. Neurovia stores only the latest location and boundary alerts.",noZone:"Your caregiver has not configured a safety zone.",allowOnce:"Allow only once",futureTracking:"Your consent is saved. On future visits, tracking starts automatically if this browser still has location permission.",allowLocation:"Allow location and start",outsideBoundary:"Outside boundary",insideBoundary:"Inside boundary",waitingLocation:"Waiting for location",startTracking:"Start tracking when leaving home.",locationBlocked:"Location is blocked",locationHelp:"Open browser settings → this website → Location → Allow, then return here.",pauseDevice:"Pause on this device",enableTracking:"Enable automatic tracking",resumeTracking:"Resume tracking",withdrawConsent:"Withdraw consent and delete latest location",boundaryAlerts:"Boundary alerts",reviewed:"Reviewed",needsAttention:"Needs attention",openMaps:"Open in Google Maps",markReviewed:"Mark reviewed",trackingHow:"How automatic tracking works",trackingExplanation:"Consent is requested once and tracking resumes whenever Neurovia is open. Web browsers stop sharing after the app/tab is closed; reliable always-on tracking requires the future native Android/iOS app."
  },
  hi: {
    careTeam:"देखभाल टीम",doctorAppointments:"डॉक्टर और अपॉइंटमेंट",connectDoctor:"डॉक्टर से जुड़ें",safety:"सुरक्षा",mySafetyZone:"मेरा सुरक्षा क्षेत्र",sharingActive:"स्थान साझा हो रहा है",consentNeeded:"अनुमति आवश्यक",notActive:"सक्रिय नहीं",selectDoctor:"डॉक्टर चुनें",noDoctor:"कोई डॉक्टर जुड़ा नहीं",setSafetyZone:"सुरक्षा क्षेत्र तय करें",boundaryActive:"सीमा सक्रिय है",notConfigured:"अभी तय नहीं",careTeamIntro:"विश्वसनीय डॉक्टर, अपॉइंटमेंट और कॉल प्रबंधित करें।",safetyZone:"सुरक्षा क्षेत्र",safetyIntro:"सहमति-आधारित सुरक्षित सीमा और देखभालकर्ता के लिए स्पष्ट अलर्ट।",doctorSelection:"डॉक्टर का चयन",connectedDoctor:"जुड़ा हुआ डॉक्टर",connectADoctor:"डॉक्टर जोड़ें",doctorSearchHelp:"भारत भर के पंजीकृत डॉक्टर खोजें या उनका Neurovia कोड दर्ज करें। सत्यापन स्थिति हमेशा दिखाई जाएगी।",searchDoctors:"डॉक्टर, विशेषज्ञता, शहर या राज्य खोजें",orPrivateCode:"या निजी कोड का उपयोग करें",connect:"जोड़ें",myCareTeam:"मेरी देखभाल टीम",caregiverConnectHelp:"आपका देखभालकर्ता डॉक्टर के निजी कोड से उन्हें जोड़ सकता है।",scheduling:"समय तय करना",newAppointment:"नया अपॉइंटमेंट",connectBeforeScheduling:"समय तय करने से पहले डॉक्टर जोड़ें।",dateTime:"तारीख और समय",consultationType:"परामर्श का प्रकार",videoCall:"वीडियो कॉल",voiceCall:"वॉइस कॉल",inPerson:"आमने-सामने",reasonBrief:"कारण (संक्षेप में)",reasonPlaceholder:"फॉलो-अप या चिंता",schedulingNow:"समय तय हो रहा है…",scheduleAppointment:"अपॉइंटमेंट तय करें",consultations:"परामर्श",appointments:"अपॉइंटमेंट",careAppointment:"देखभाल अपॉइंटमेंट",join:"जुड़ें",noAppointments:"कोई अपॉइंटमेंट तय नहीं है।",verifiedRegistration:"HPR / पंजीकरण सत्यापित",verificationPending:"सत्यापन बाकी",appointmentScheduled:"अपॉइंटमेंट तय हो गया।",safetyBoundary:"सुरक्षा सीमा",familiarSafeArea:"परिचित सुरक्षित क्षेत्र तय करें",live:"लाइव",notTracking:"ट्रैकिंग बंद",safetyMap:"सुरक्षा क्षेत्र का नक्शा",setSafeBoundary:"सुरक्षित सीमा तय करें",setupIntro:"ये तीन चरण पूरे करें। हरे-नीले पिन को खींचकर केंद्र बदल सकते हैं।",findCentre:"सही केंद्र खोजें",findCentreHelp:"घर/पता खोजें, मरीज़ का अंतिम स्थान लें या नक्शे पर टैप करें।",searchHome:"घर, पहचान-चिह्न या पता खोजें",search:"खोजें",searching:"खोज रहे हैं…",usePatientLocation:"मरीज़ का स्थान लें",useMyLocation:"मेरा स्थान लें",mapHelp:"केंद्र ठीक करने के लिए नक्शे पर टैप करें या पिन खींचें।",chooseAreaSize:"क्षेत्र का आकार चुनें",circleUpdates:"वृत्त तुरंत बदलता है।",zoneName:"क्षेत्र का नाम",customRadius:"अपनी त्रिज्या",metres:"मीटर",checkSave:"जाँचें और सहेजें",consentRemains:"सीमा बदलने पर मरीज़ की एक बार दी गई अनुमति सक्रिय रहती है।",saveSafetyZone:"सुरक्षा क्षेत्र सहेजें",locationSharing:"स्थान साझा करना",caregiverSetBoundary:"आपके देखभालकर्ता ने यह सीमा तय की है। Neurovia केवल नवीनतम स्थान और सीमा अलर्ट रखता है।",noZone:"देखभालकर्ता ने अभी सुरक्षा क्षेत्र तय नहीं किया है।",allowOnce:"केवल एक बार अनुमति दें",futureTracking:"आपकी सहमति सहेजी गई है। ब्राउज़र की अनुमति रहने पर अगली बार ट्रैकिंग अपने आप शुरू होगी।",allowLocation:"स्थान की अनुमति देकर शुरू करें",outsideBoundary:"सीमा के बाहर",insideBoundary:"सीमा के अंदर",waitingLocation:"स्थान की प्रतीक्षा",startTracking:"घर से निकलते समय ट्रैकिंग शुरू करें।",locationBlocked:"स्थान की अनुमति बंद है",locationHelp:"ब्राउज़र सेटिंग → यह वेबसाइट → स्थान → अनुमति दें, फिर वापस आएँ।",pauseDevice:"इस डिवाइस पर रोकें",enableTracking:"स्वचालित ट्रैकिंग चालू करें",resumeTracking:"ट्रैकिंग फिर शुरू करें",withdrawConsent:"सहमति हटाएँ और नवीनतम स्थान मिटाएँ",boundaryAlerts:"सीमा अलर्ट",reviewed:"देख लिया",needsAttention:"ध्यान आवश्यक",openMaps:"Google Maps में खोलें",markReviewed:"देखा हुआ चिन्हित करें",trackingHow:"स्वचालित ट्रैकिंग कैसे काम करती है",trackingExplanation:"अनुमति एक बार ली जाती है और Neurovia खुलने पर ट्रैकिंग फिर शुरू होती है। ऐप या टैब बंद होने पर वेब ब्राउज़र स्थान साझा करना रोक देते हैं; हमेशा चालू ट्रैकिंग के लिए भविष्य का Android/iOS ऐप आवश्यक होगा।"
  },
  as: {careTeam:"যত্ন দল",doctorAppointments:"চিকিৎসক আৰু সাক্ষাৎ",connectDoctor:"চিকিৎসকৰ সৈতে সংযোগ কৰক",safety:"সুৰক্ষা",mySafetyZone:"মোৰ সুৰক্ষা অঞ্চল",sharingActive:"স্থান ভাগ-বতৰা সক্ৰিয়",consentNeeded:"অনুমতি প্ৰয়োজন",notActive:"সক্ৰিয় নহয়",selectDoctor:"চিকিৎসক বাছক",noDoctor:"কোনো চিকিৎসক সংযুক্ত নাই",setSafetyZone:"সুৰক্ষা অঞ্চল নিৰ্ধাৰণ কৰক",boundaryActive:"সীমা সক্ৰিয়",notConfigured:"নিৰ্ধাৰণ কৰা নাই",careTeamIntro:"বিশ্বাসযোগ্য চিকিৎসক, সাক্ষাৎ আৰু কল পৰিচালনা কৰক।",safetyZone:"সুৰক্ষা অঞ্চল",safetyIntro:"সন্মতি-ভিত্তিক সীমা আৰু যত্ন দলৰ বাবে স্পষ্ট সতৰ্কতা।",doctorSelection:"চিকিৎসক বাছনি",connectedDoctor:"সংযুক্ত চিকিৎসক",connectADoctor:"চিকিৎসক সংযোগ কৰক",searchDoctors:"চিকিৎসক, বিশেষত্ব, চহৰ বা ৰাজ্য বিচাৰক",connect:"সংযোগ কৰক",myCareTeam:"মোৰ যত্ন দল",scheduling:"সময় নিৰ্ধাৰণ",newAppointment:"নতুন সাক্ষাৎ",dateTime:"তাৰিখ আৰু সময়",consultationType:"পৰামৰ্শৰ ধৰণ",videoCall:"ভিডিঅ’ কল",voiceCall:"ভইচ কল",inPerson:"সশৰীৰে",reasonBrief:"কাৰণ (চমুকৈ)",scheduleAppointment:"সাক্ষাৎ নিৰ্ধাৰণ কৰক",consultations:"পৰামৰ্শ",appointments:"সাক্ষাৎ",noAppointments:"কোনো সাক্ষাৎ নিৰ্ধাৰিত নাই।",verificationPending:"যাচাই বাকী",safetyBoundary:"সুৰক্ষা সীমা",familiarSafeArea:"চিনাকি সুৰক্ষিত অঞ্চল নিৰ্ধাৰণ কৰক",live:"লাইভ",notTracking:"ট্ৰেকিং বন্ধ",setSafeBoundary:"সুৰক্ষিত সীমা নিৰ্ধাৰণ কৰক",findCentre:"সঠিক কেন্দ্ৰ বিচাৰক",searchHome:"ঘৰ, চিন বা ঠিকনা বিচাৰক",search:"বিচাৰক",usePatientLocation:"ৰোগীৰ স্থান লওক",useMyLocation:"মোৰ স্থান লওক",chooseAreaSize:"অঞ্চলৰ আকাৰ বাছক",zoneName:"অঞ্চলৰ নাম",customRadius:"নিজা ব্যাসাৰ্ধ",metres:"মিটাৰ",checkSave:"পৰীক্ষা কৰি সাঁচক",saveSafetyZone:"সুৰক্ষা অঞ্চল সাঁচক",locationSharing:"স্থান ভাগ-বতৰা",noZone:"এতিয়াও সুৰক্ষা অঞ্চল নিৰ্ধাৰণ কৰা নাই।",allowOnce:"কেৱল এবাৰ অনুমতি দিয়ক",allowLocation:"স্থানৰ অনুমতি দি আৰম্ভ কৰক",outsideBoundary:"সীমাৰ বাহিৰত",insideBoundary:"সীমাৰ ভিতৰত",waitingLocation:"স্থানৰ অপেক্ষা",locationBlocked:"স্থান বন্ধ আছে",pauseDevice:"এই ডিভাইচত ৰখাওক",enableTracking:"স্বয়ংক্ৰিয় ট্ৰেকিং চালু কৰক",resumeTracking:"ট্ৰেকিং পুনৰ আৰম্ভ কৰক",withdrawConsent:"সন্মতি আঁতৰাই শেহতীয়া স্থান মচক",boundaryAlerts:"সীমা সতৰ্কতা",reviewed:"চোৱা হৈছে",needsAttention:"মনোযোগ প্ৰয়োজন",openMaps:"Google Maps-ত খোলক",markReviewed:"চোৱা বুলি চিহ্নিত কৰক",trackingHow:"স্বয়ংক্ৰিয় ট্ৰেকিং কেনেকৈ কাম কৰে"},
  bn: {careTeam:"যত্ন দল",doctorAppointments:"ডাক্তার ও অ্যাপয়েন্টমেন্ট",connectDoctor:"ডাক্তারের সঙ্গে যুক্ত হন",safety:"নিরাপত্তা",mySafetyZone:"আমার নিরাপত্তা অঞ্চল",sharingActive:"লোকেশন শেয়ার সক্রিয়",consentNeeded:"অনুমতি প্রয়োজন",notActive:"সক্রিয় নয়",selectDoctor:"ডাক্তার বাছুন",noDoctor:"কোনো ডাক্তার যুক্ত নেই",setSafetyZone:"নিরাপত্তা অঞ্চল ঠিক করুন",boundaryActive:"সীমা সক্রিয়",notConfigured:"ঠিক করা হয়নি",careTeamIntro:"বিশ্বস্ত ডাক্তার, অ্যাপয়েন্টমেন্ট ও কল পরিচালনা করুন।",safetyZone:"নিরাপত্তা অঞ্চল",safetyIntro:"সম্মতি-ভিত্তিক সীমা ও পরিচর্যাকারীর জন্য স্পষ্ট সতর্কতা।",doctorSelection:"ডাক্তার নির্বাচন",connectedDoctor:"যুক্ত ডাক্তার",connectADoctor:"ডাক্তার যুক্ত করুন",searchDoctors:"ডাক্তার, বিশেষত্ব, শহর বা রাজ্য খুঁজুন",connect:"যুক্ত করুন",myCareTeam:"আমার যত্ন দল",scheduling:"সময় নির্ধারণ",newAppointment:"নতুন অ্যাপয়েন্টমেন্ট",dateTime:"তারিখ ও সময়",consultationType:"পরামর্শের ধরন",videoCall:"ভিডিও কল",voiceCall:"ভয়েস কল",inPerson:"সশরীরে",reasonBrief:"কারণ (সংক্ষেপে)",scheduleAppointment:"অ্যাপয়েন্টমেন্ট ঠিক করুন",consultations:"পরামর্শ",appointments:"অ্যাপয়েন্টমেন্ট",noAppointments:"কোনো অ্যাপয়েন্টমেন্ট নেই।",verificationPending:"যাচাই বাকি",safetyBoundary:"নিরাপত্তা সীমা",familiarSafeArea:"পরিচিত নিরাপদ এলাকা ঠিক করুন",live:"লাইভ",notTracking:"ট্র্যাকিং বন্ধ",setSafeBoundary:"নিরাপদ সীমা ঠিক করুন",findCentre:"সঠিক কেন্দ্র খুঁজুন",searchHome:"বাড়ি, ল্যান্ডমার্ক বা ঠিকানা খুঁজুন",search:"খুঁজুন",usePatientLocation:"রোগীর লোকেশন নিন",useMyLocation:"আমার লোকেশন নিন",chooseAreaSize:"এলাকার আকার বাছুন",zoneName:"এলাকার নাম",customRadius:"নিজস্ব ব্যাসার্ধ",metres:"মিটার",checkSave:"যাচাই করে সেভ করুন",saveSafetyZone:"নিরাপত্তা অঞ্চল সেভ করুন",locationSharing:"লোকেশন শেয়ারিং",noZone:"পরিচর্যাকারী নিরাপত্তা অঞ্চল ঠিক করেননি।",allowOnce:"শুধু একবার অনুমতি দিন",allowLocation:"লোকেশন অনুমতি দিয়ে শুরু করুন",outsideBoundary:"সীমার বাইরে",insideBoundary:"সীমার ভিতরে",waitingLocation:"লোকেশনের অপেক্ষা",locationBlocked:"লোকেশন বন্ধ আছে",pauseDevice:"এই ডিভাইসে থামান",enableTracking:"স্বয়ংক্রিয় ট্র্যাকিং চালু করুন",resumeTracking:"ট্র্যাকিং আবার চালু করুন",withdrawConsent:"সম্মতি তুলে সর্বশেষ লোকেশন মুছুন",boundaryAlerts:"সীমা সতর্কতা",reviewed:"দেখা হয়েছে",needsAttention:"মনোযোগ প্রয়োজন",openMaps:"Google Maps-এ খুলুন",markReviewed:"দেখা হয়েছে চিহ্নিত করুন",trackingHow:"স্বয়ংক্রিয় ট্র্যাকিং কীভাবে কাজ করে"},
  kha: {careTeam:"Ka kynhun sumar",doctorAppointments:"Doktor bad ki appointment",connectDoctor:"Pynïasoh bad doktor",safety:"Jingshngain",mySafetyZone:"Ka thaiñ jingshngain jong nga",sharingActive:"Ka jingïasam jaka ka treikam",consentNeeded:"Donkam jingmynjur",notActive:"Kam treikam",selectDoctor:"Jied doktor",noDoctor:"Ym pat pynïasoh doktor",setSafetyZone:"Burom ïa ka thaiñ jingshngain",boundaryActive:"Ka pud ka treikam",notConfigured:"Ym pat buh",careTeamIntro:"Pynïaid ïa ki doktor, appointment bad call ba shaniah.",safetyZone:"Ka thaiñ jingshngain",safetyIntro:"Ka pud ba don jingmynjur bad ki jingmaham kiba shai.",doctorSelection:"Jied doktor",connectedDoctor:"Doktor ba la pynïasoh",connectADoctor:"Pynïasoh doktor",searchDoctors:"Wad doktor, specialty, shnong ne jylla",connect:"Pynïasoh",myCareTeam:"Ka kynhun sumar jong nga",scheduling:"Buh por",newAppointment:"Appointment thymmai",dateTime:"Tarik bad por",consultationType:"Jait jingïakynduh",videoCall:"Video call",voiceCall:"Voice call",inPerson:"Face to face",reasonBrief:"Daw (lyngkot)",scheduleAppointment:"Buh appointment",consultations:"Ki jingïakynduh",appointments:"Ki appointment",noAppointments:"Ym don appointment.",verificationPending:"Dang ap jingpynshisha",safetyBoundary:"Ka pud jingshngain",familiarSafeArea:"Buh ka jaka ba shngain",live:"Live",notTracking:"Ym tracking",setSafeBoundary:"Buh ka pud ba shngain",findCentre:"Wad ïa ka pdeng",searchHome:"Wad ïing, landmark ne address",search:"Wad",usePatientLocation:"Py_n_donkam jaka nongpang",useMyLocation:"Pyndonkam jaka jong nga",chooseAreaSize:"Jied jingheh ka jaka",zoneName:"Kyrteng ka jaka",customRadius:"Radius",metres:"metre",checkSave:"Peit bad save",saveSafetyZone:"Save safety zone",locationSharing:"Sam jaka",noZone:"Ym pat buh safety zone.",allowOnce:"Ai jingbit tang shisien",allowLocation:"Ai jingbit jaka bad sdang",outsideBoundary:"Shabar pud",insideBoundary:"Hapoh pud",waitingLocation:"Ap ïa ka jaka",locationBlocked:"La khang location",pauseDevice:"Pynsangeh ha kane ka device",enableTracking:"Pynmeh automatic tracking",resumeTracking:"Sdang biang tracking",withdrawConsent:"Weng jingmynjur bad delete jaka",boundaryAlerts:"Ki jingmaham pud",reviewed:"La peit",needsAttention:"Donkam jingpeit",openMaps:"Plie ha Google Maps",markReviewed:"Mark ba la peit",trackingHow:"Kumno automatic tracking ka treikam"},
  mni: {careTeam:"কেয়র তীম",doctorAppointments:"দোক্তর অমসুং এপোইন্তমেন্ত",connectDoctor:"দোক্তরগা লিংক তৌবা",safety:"শোয়দনা লেইবা",mySafetyZone:"ঐগী সেফ্তি জোন",sharingActive:"লোকেসন শেয়র তৌরি",consentNeeded:"অয়াবা দরকার",notActive:"এক্টিভ নত্তে",selectDoctor:"দোক্তর খনবা",noDoctor:"দোক্তর লিংক তৌদ্রি",setSafetyZone:"সেফ্তি জোন শেম্বা",boundaryActive:"বাউন্দরি এক্টিভ ওই",notConfigured:"শেমদ্রি",careTeamIntro:"থাজবা দোক্তর, এপোইন্তমেন্ত অমসুং কোল মেনেজ তৌরো।",safetyZone:"সেফ্তি জোন",safetyIntro:"কনসেন্তগী মতুং ইন্না বাউন্দরি অমসুং কেয়রগিভরগী এলার্ত।",doctorSelection:"দোক্তর খনবা",connectedDoctor:"লিংক তৌরবা দোক্তর",connectADoctor:"দোক্তর লিংক তৌবা",searchDoctors:"দোক্তর, স্পেসিএলিতি, সহর নত্রগা স্তেত থিবা",connect:"লিংক তৌবা",myCareTeam:"ঐগী কেয়র তীম",scheduling:"মতম লেপ্পা",newAppointment:"অনৌবা এপোইন্তমেন্ত",dateTime:"তারিখ অমসুং মতম",consultationType:"কনসলতেসনগী মখল",videoCall:"ভিদিও কোল",voiceCall:"ভোইস কোল",inPerson:"মীৎয়েংনা",reasonBrief:"মরম (অতেনবা)",scheduleAppointment:"এপোইন্তমেন্ত শেদ্যুল তৌবা",consultations:"কনসলতেসন",appointments:"এপোইন্তমেন্ত",noAppointments:"এপোইন্তমেন্ত লেইতে।",verificationPending:"ভেরিফিকেসন লোইদ্রি",safetyBoundary:"সেফ্তি বাউন্দরি",familiarSafeArea:"চঙনবা সেফ এরিয়া শেম্বা",live:"লাইভ",notTracking:"ত্রেক তৌদে",setSafeBoundary:"সেফ বাউন্দরি শেম্বা",findCentre:"অচুম্বা সেন্তর থিবা",searchHome:"য়ুম, লেন্দমার্ক নত্রগা এদ্রেস থিবা",search:"থিবা",usePatientLocation:"পেসেন্তকী লোকেসন শিজিন্নবা",useMyLocation:"ঐগী লোকেসন শিজিন্নবা",chooseAreaSize:"এরিয়াগী চাওবা খনবা",zoneName:"জোনগী মমিং",customRadius:"রেদিয়স",metres:"মিতর",checkSave:"য়েংসিনদুনা সেভ তৌবা",saveSafetyZone:"সেফ্তি জোন সেভ তৌবা",locationSharing:"লোকেসন শেয়রিং",noZone:"কেয়রগিভরনা সেফ্তি জোন শেমদ্রি।",allowOnce:"অমুক্তং অয়াবা পীবা",allowLocation:"লোকেসন অয়াবা পীদুনা হৌবা",outsideBoundary:"বাউন্দরি মপান্দা",insideBoundary:"বাউন্দরি মনুংদা",waitingLocation:"লোকেসন ঙাইরি",locationBlocked:"লোকেসন ব্লোক তৌরে",pauseDevice:"দিভাইস অসিদা লেপ্পা",enableTracking:"ওতোমেতিক ত্রেকিং হৌবা",resumeTracking:"ত্রেকিং অমুক হৌবা",withdrawConsent:"কনসেন্ত লৌথোকদুনা লোকেসন মুথত্পা",boundaryAlerts:"বাউন্দরি এলার্ত",reviewed:"য়েংলে",needsAttention:"খন্নবা দরকার",openMaps:"Google Maps-তা হাংবা",markReviewed:"য়েংলে হায়না মার্ক তৌবা",trackingHow:"ওতোমেতিক ত্রেকিং করম্না তৌবগে"},
  nag: {careTeam:"Care team",doctorAppointments:"Doctor aru appointment",connectDoctor:"Doctor logot connect koribi",safety:"Safety",mySafetyZone:"Moi laga safety zone",sharingActive:"Location share hoi ase",consentNeeded:"Permission lage",notActive:"Active nai",selectDoctor:"Doctor choose koribi",noDoctor:"Doctor connect nai",setSafetyZone:"Safety zone set koribi",boundaryActive:"Boundary active ase",notConfigured:"Set kora nai",careTeamIntro:"Trusted doctor, appointment aru call manage koribi.",safetyZone:"Safety zone",safetyIntro:"Permission logot boundary aru caregiver nimite clear alert.",doctorSelection:"Doctor selection",connectedDoctor:"Connected doctor",connectADoctor:"Doctor connect koribi",searchDoctors:"Doctor, specialty, city nohoile state bisaribi",connect:"Connect",myCareTeam:"Moi laga care team",scheduling:"Time set kora",newAppointment:"Notun appointment",dateTime:"Date aru time",consultationType:"Consultation type",videoCall:"Video call",voiceCall:"Voice call",inPerson:"Samna-samni",reasonBrief:"Karon (short te)",scheduleAppointment:"Appointment set koribi",consultations:"Consultation",appointments:"Appointment",noAppointments:"Appointment schedule nai.",verificationPending:"Verification baki ase",safetyBoundary:"Safety boundary",familiarSafeArea:"Jana safe area set koribi",live:"Live",notTracking:"Tracking nai",setSafeBoundary:"Safe boundary set koribi",findCentre:"Thik centre bisaribi",searchHome:"Ghor, landmark nohoile address bisaribi",search:"Bisaribi",usePatientLocation:"Patient laga location use koribi",useMyLocation:"Moi laga location use koribi",chooseAreaSize:"Area size choose koribi",zoneName:"Zone laga naam",customRadius:"Custom radius",metres:"metre",checkSave:"Check kori save koribi",saveSafetyZone:"Safety zone save koribi",locationSharing:"Location sharing",noZone:"Caregiver etiya safety zone set kora nai.",allowOnce:"Ekbar permission dibi",allowLocation:"Location allow kori start",outsideBoundary:"Boundary bahar te",insideBoundary:"Boundary bhitor te",waitingLocation:"Location wait kori ase",locationBlocked:"Location block ase",pauseDevice:"Eitu device te pause",enableTracking:"Automatic tracking on koribi",resumeTracking:"Tracking aru start koribi",withdrawConsent:"Permission hatai latest location delete koribi",boundaryAlerts:"Boundary alert",reviewed:"Sabi loise",needsAttention:"Attention lage",openMaps:"Google Maps te khulibi",markReviewed:"Reviewed mark koribi",trackingHow:"Automatic tracking kineka kaam kore"}
};
Object.entries(careSafetyCopy).forEach(([language, values]) => Object.assign(interfaceCopy[language], values));
const careStatusCopy: Record<string, Record<string, string>> = {
  en: { appointmentMinute:"minute",statusScheduled:"Scheduled",statusCompleted:"Completed",statusCancelled:"Cancelled",homeSafetyZone:"Home safety zone" },
  hi: { appointmentMinute:"मिनट",statusScheduled:"निर्धारित",statusCompleted:"पूरा",statusCancelled:"रद्द",homeSafetyZone:"घर का सुरक्षा क्षेत्र" },
  as: { appointmentMinute:"মিনিট",statusScheduled:"নিৰ্ধাৰিত",statusCompleted:"সম্পূৰ্ণ",statusCancelled:"বাতিল",homeSafetyZone:"ঘৰৰ সুৰক্ষা অঞ্চল" },
  bn: { appointmentMinute:"মিনিট",statusScheduled:"নির্ধারিত",statusCompleted:"সম্পন্ন",statusCancelled:"বাতিল",homeSafetyZone:"বাড়ির নিরাপত্তা অঞ্চল" },
  kha: { appointmentMinute:"minit",statusScheduled:"La buh",statusCompleted:"La dep",statusCancelled:"La pynduh",homeSafetyZone:"Ka thaiñ jingshngain ïing" },
  mni: { appointmentMinute:"মিনিত",statusScheduled:"মতম লেপ্পা",statusCompleted:"লোইরে",statusCancelled:"কেনসেল তৌরে",homeSafetyZone:"য়ুমগী সেফ্তি জোন" },
  nag: { appointmentMinute:"minute",statusScheduled:"Schedule hoise",statusCompleted:"Complete",statusCancelled:"Cancel",homeSafetyZone:"Ghor laga safety zone" }
};
Object.entries(careStatusCopy).forEach(([language, values]) => Object.assign(interfaceCopy[language], values));
const toolkitCopy: Record<string, Record<string, string>> = {
  en: {lifeStory:"Your private life story",lifeStoryIntro:"Photos, voices and family details stay linked to this patient ID.",photos:"Photos",voice:"Voice",family:"Family",myAI:"My AI",privacyTab:"Privacy",addMoment:"Add a life moment",momentHelp:"Marriage, children, celebrations, school days or any meaningful memory.",photo:"Photo",memoryTitle:"Memory title",memoryTitlePlaceholder:"Our wedding day",dateYear:"Date or year",whoHere:"Who is here?",whoHerePlaceholder:"Maya and Arun",whatHappened:"What happened?",storyPlaceholder:"Tell the story in simple words",saving:"Saving…",savePhoto:"Save photo privately",recordVoice:"Record a familiar voice",recordVoiceHelp:"Save a story, name, song, reassurance or family message.",recordingTitle:"Recording title",recordingPlaceholder:"Daughter’s welcome message",helpfulContext:"Helpful context",contextPlaceholder:"Who is speaking and what this means",stopSave:"Stop and save",startRecording:"Start voice recording",chooseAudio:"Or choose an audio file",addFamilyTree:"Add to the family tree",name:"Name",relationship:"Relationship",helpfulDetails:"Helpful details",detailsPlaceholder:"Lives in Guwahati, loves gardening",addFamily:"Add family member",familyEmpty:"Your family tree will appear here.",onlineAI:"Online AI",privateAssistant:"Private assistant",onlineHelp:"Using secure online help with your saved context.",privateHelp:"Working now with saved memories and on-device voice.",stopListening:"Stop listening",talkTo:"Talk to Neurovia",listeningNow:"I’m listening…",assistantHelp:"Speak naturally about your day, worries, family or memories. You can also type below.",yourQuestion:"Your question",questionPlaceholder:"Who is Maya? What happened at our wedding?",thinking:"Thinking…",askNeurovia:"Ask Neurovia",listenAgain:"Listen again",cognitiveScore:"Cognitive score",buildingBaselineShort:"Building baseline",adaptiveTracking:"Adaptive level {level}. Supportive pattern tracking only—not a medical diagnosis.",privacyControls:"Patient privacy controls",privacyOne:"Every request requires a valid signed-in account.",privacyTwo:"Photos and recordings are private and checked against the linked patient ID.",privacyThree:"Caregivers only see data after entering the patient’s private code.",privacyFour:"Face recognition enrollment needs the patient’s clear consent.",allowFace:"Allow encrypted face profile setup",allowFaceHelp:"Use only to recognize trusted family in this private care space. Never for surveillance.",addFace:"Add consented face photo",faceNote:"Face matching is prepared as a consent-based cloud integration. It will remain off until a verified recognition provider is connected.",savedPrivately:"Saved privately",couldNotSave:"Could not save",micNeeded:"Microphone permission is needed to record.",voiceCouldNotStart:"Voice input could not start. You can still type your question.",deleteMemory:"Delete",deleteConfirm:"Delete this memory permanently?",tapOpen:"Tap to open",noMemories:"No memories here yet. Add as many as you like."},
  hi: {lifeStory:"आपकी निजी जीवन कहानी",lifeStoryIntro:"फोटो, आवाज़ें और परिवार की जानकारी इसी मरीज़ आईडी से सुरक्षित जुड़ी रहती हैं।",photos:"फोटो",voice:"आवाज़",family:"परिवार",myAI:"मेरा AI",privacyTab:"गोपनीयता",addMoment:"जीवन का एक पल जोड़ें",momentHelp:"शादी, बच्चे, उत्सव, स्कूल के दिन या कोई भी खास याद।",photo:"फोटो",memoryTitle:"याद का शीर्षक",memoryTitlePlaceholder:"हमारी शादी का दिन",dateYear:"तारीख या वर्ष",whoHere:"यहाँ कौन है?",whoHerePlaceholder:"माया और अरुण",whatHappened:"क्या हुआ था?",storyPlaceholder:"कहानी आसान शब्दों में लिखें",saving:"सहेजा जा रहा है…",savePhoto:"फोटो निजी रूप से सहेजें",recordVoice:"पहचानी आवाज़ रिकॉर्ड करें",recordVoiceHelp:"कोई कहानी, नाम, गीत, भरोसा देने वाली बात या परिवार का संदेश सहेजें।",recordingTitle:"रिकॉर्डिंग का शीर्षक",recordingPlaceholder:"बेटी का स्वागत संदेश",helpfulContext:"सहायक जानकारी",contextPlaceholder:"कौन बोल रहा है और इसका क्या अर्थ है",stopSave:"रोकें और सहेजें",startRecording:"आवाज़ रिकॉर्ड करना शुरू करें",chooseAudio:"या ऑडियो फ़ाइल चुनें",addFamilyTree:"परिवार वृक्ष में जोड़ें",name:"नाम",relationship:"रिश्ता",helpfulDetails:"सहायक विवरण",detailsPlaceholder:"गुवाहाटी में रहती हैं, बागवानी पसंद है",addFamily:"परिवार का सदस्य जोड़ें",familyEmpty:"आपका परिवार वृक्ष यहाँ दिखाई देगा।",onlineAI:"ऑनलाइन AI",privateAssistant:"निजी सहायक",onlineHelp:"आपकी सहेजी जानकारी के साथ सुरक्षित ऑनलाइन सहायता का उपयोग हो रहा है।",privateHelp:"सहेजी यादों और डिवाइस की आवाज़ के साथ काम कर रहा है।",stopListening:"सुनना बंद करें",talkTo:"Neurovia से बात करें",listeningNow:"मैं सुन रहा हूँ…",assistantHelp:"अपने दिन, चिंता, परिवार या यादों के बारे में सहजता से बोलें। नीचे लिख भी सकते हैं।",yourQuestion:"आपका प्रश्न",questionPlaceholder:"माया कौन है? हमारी शादी में क्या हुआ था?",thinking:"सोच रहा हूँ…",askNeurovia:"Neurovia से पूछें",listenAgain:"फिर से सुनें",cognitiveScore:"संज्ञानात्मक स्कोर",buildingBaselineShort:"प्रारंभिक स्तर बन रहा है",adaptiveTracking:"अनुकूल स्तर {level}। यह केवल सहायक पैटर्न ट्रैकिंग है, चिकित्सकीय निदान नहीं।",privacyControls:"मरीज़ की गोपनीयता नियंत्रण",privacyOne:"हर अनुरोध के लिए सुरक्षित साइन-इन खाता आवश्यक है।",privacyTwo:"फोटो और रिकॉर्डिंग निजी हैं तथा जुड़ी मरीज़ आईडी से जाँची जाती हैं।",privacyThree:"देखभालकर्ता निजी मरीज़ कोड डालने के बाद ही डेटा देख सकते हैं।",privacyFour:"चेहरा पहचान प्रोफ़ाइल के लिए मरीज़ की स्पष्ट सहमति आवश्यक है।",allowFace:"एन्क्रिप्टेड चेहरा प्रोफ़ाइल की अनुमति दें",allowFaceHelp:"केवल इस निजी स्थान में भरोसेमंद परिवार को पहचानने के लिए। निगरानी के लिए कभी नहीं।",addFace:"सहमति वाली चेहरे की फोटो जोड़ें",faceNote:"चेहरा मिलान सहमति-आधारित क्लाउड सुविधा के रूप में तैयार है। सत्यापित प्रदाता जुड़ने तक यह बंद रहेगा।",savedPrivately:"निजी रूप से सहेजा गया",couldNotSave:"सहेजा नहीं जा सका",micNeeded:"रिकॉर्ड करने के लिए माइक्रोफोन की अनुमति आवश्यक है।",voiceCouldNotStart:"आवाज़ इनपुट शुरू नहीं हुआ। आप प्रश्न लिख सकते हैं।",deleteMemory:"मिटाएँ",deleteConfirm:"क्या इस याद को हमेशा के लिए मिटाना है?",tapOpen:"खोलने के लिए टैप करें",noMemories:"अभी यहाँ कोई याद नहीं है। आप जितनी चाहें जोड़ें।"},
  as: {lifeStory:"আপোনাৰ ব্যক্তিগত জীৱন কাহিনী",lifeStoryIntro:"ফটো, কণ্ঠ আৰু পৰিয়ালৰ তথ্য এই ৰোগী ID-ৰ সৈতে সুৰক্ষিত থাকে।",photos:"ফটো",voice:"কণ্ঠ",family:"পৰিয়াল",myAI:"মোৰ AI",privacyTab:"গোপনীয়তা",addMoment:"জীৱনৰ এটা মুহূৰ্ত যোগ কৰক",photo:"ফটো",memoryTitle:"স্মৃতিৰ শিৰোনাম",dateYear:"তাৰিখ বা বছৰ",whoHere:"ইয়াত কোন আছে?",whatHappened:"কি হৈছিল?",savePhoto:"ফটো গোপনে সাঁচক",recordVoice:"চিনাকি কণ্ঠ ৰেকৰ্ড কৰক",recordingTitle:"ৰেকৰ্ডিঙৰ শিৰোনাম",helpfulContext:"সহায়ক তথ্য",stopSave:"ৰখাই সাঁচক",startRecording:"কণ্ঠ ৰেকৰ্ড আৰম্ভ কৰক",chooseAudio:"বা অডিঅ’ ফাইল বাছক",addFamilyTree:"পৰিয়াল বৃক্ষত যোগ কৰক",name:"নাম",relationship:"সম্পৰ্ক",helpfulDetails:"সহায়ক বিৱৰণ",addFamily:"পৰিয়ালৰ সদস্য যোগ কৰক",familyEmpty:"আপোনাৰ পৰিয়াল বৃক্ষ ইয়াত দেখা যাব।",privateAssistant:"ব্যক্তিগত সহায়ক",talkTo:"Neurovia-ৰ সৈতে কথা পাতক",listeningNow:"মই শুনি আছোঁ…",yourQuestion:"আপোনাৰ প্ৰশ্ন",thinking:"ভাবি আছে…",askNeurovia:"Neurovia-ক সোধক",listenAgain:"পুনৰ শুনক",privacyControls:"ৰোগীৰ গোপনীয়তা নিয়ন্ত্ৰণ",deleteMemory:"মচক",deleteConfirm:"এই স্মৃতি স্থায়ীভাৱে মচিবনে?",tapOpen:"খোলিবলৈ টেপ কৰক",noMemories:"এতিয়াও কোনো স্মৃতি নাই। ইচ্ছামতে যোগ কৰক।"},
  bn: {lifeStory:"আপনার ব্যক্তিগত জীবনকথা",lifeStoryIntro:"ছবি, কণ্ঠ ও পরিবারের তথ্য এই রোগী ID-র সঙ্গে নিরাপদে যুক্ত থাকে।",photos:"ছবি",voice:"কণ্ঠ",family:"পরিবার",myAI:"আমার AI",privacyTab:"গোপনীয়তা",addMoment:"জীবনের একটি মুহূর্ত যোগ করুন",photo:"ছবি",memoryTitle:"স্মৃতির শিরোনাম",dateYear:"তারিখ বা বছর",whoHere:"এখানে কে আছেন?",whatHappened:"কী ঘটেছিল?",savePhoto:"ছবি ব্যক্তিগতভাবে সেভ করুন",recordVoice:"পরিচিত কণ্ঠ রেকর্ড করুন",recordingTitle:"রেকর্ডিংয়ের শিরোনাম",helpfulContext:"সহায়ক তথ্য",stopSave:"থামিয়ে সেভ করুন",startRecording:"কণ্ঠ রেকর্ড শুরু করুন",chooseAudio:"অথবা অডিও ফাইল বাছুন",addFamilyTree:"পরিবারের গাছে যোগ করুন",name:"নাম",relationship:"সম্পর্ক",helpfulDetails:"সহায়ক বিবরণ",addFamily:"পরিবারের সদস্য যোগ করুন",familyEmpty:"আপনার পরিবার এখানে দেখা যাবে।",privateAssistant:"ব্যক্তিগত সহায়ক",talkTo:"Neurovia-র সঙ্গে কথা বলুন",listeningNow:"আমি শুনছি…",yourQuestion:"আপনার প্রশ্ন",thinking:"ভাবছি…",askNeurovia:"Neurovia-কে জিজ্ঞাসা করুন",listenAgain:"আবার শুনুন",privacyControls:"রোগীর গোপনীয়তা নিয়ন্ত্রণ",deleteMemory:"মুছুন",deleteConfirm:"এই স্মৃতি স্থায়ীভাবে মুছবেন?",tapOpen:"খুলতে ট্যাপ করুন",noMemories:"এখনও কোনো স্মৃতি নেই। ইচ্ছেমতো যোগ করুন।"},
  kha: {lifeStory:"Ka jingïathuhkhana shimet jong phi",lifeStoryIntro:"Ki dur, ki sur bad ka jingtip ïing ki neh bad kane ka patient ID.",photos:"Ki dur",voice:"Sur",family:"Ka ïing",myAI:"AI jong nga",privacyTab:"Privacy",addMoment:"Pynrung kawei ka jingkynmaw",photo:"Dur",memoryTitle:"Kyrteng jingkynmaw",dateYear:"Tarik ne snem",whoHere:"Mano ba don hangne?",whatHappened:"Kaei kaba jia?",savePhoto:"Save dur shimet",recordVoice:"Record ïa ka sur ba ju tip",recordingTitle:"Kyrteng recording",helpfulContext:"Jingtip jingïarap",stopSave:"Pynsangeh bad save",startRecording:"Sdang voice recording",chooseAudio:"Ne jied audio file",addFamilyTree:"Pynrung ha family tree",name:"Kyrteng",relationship:"Jingïadei",helpfulDetails:"Ki detail jingïarap",addFamily:"Pynrung family member",familyEmpty:"Ka family tree kan paw hangne.",privateAssistant:"Private assistant",talkTo:"Kren bad Neurovia",listeningNow:"Nga dang sngap…",yourQuestion:"Ka jingkylli jong phi",thinking:"Dang pyrkhat…",askNeurovia:"Kylli Neurovia",listenAgain:"Sngap biang",privacyControls:"Patient privacy controls",deleteMemory:"Delete",deleteConfirm:"Delete ïa kane ka memory junom?",tapOpen:"Tap ban plie",noMemories:"Ym pat don memory hangne. Pynrung katba phi kwah."},
  mni: {lifeStory:"নহাক্কী প্রাইভেত পুন্সি ৱারী",lifeStoryIntro:"ফোতো, খোনজেল অমসুং ইমুংগী ঈপাউ পেসেন্ত ID অসিগা লোয়ননা সেফ ওইনা লৈ।",photos:"ফোতো",voice:"খোনজেল",family:"ইমুং",myAI:"ঐগী AI",privacyTab:"প্রাইভেসি",addMoment:"পুন্সিগী নীংশিংবা অমা হাপচিল্লু",photo:"ফোতো",memoryTitle:"নীংশিংবগী মমিং",dateYear:"তারিখ নত্রগা চহী",whoHere:"মফম অসিদা কনা লৈ?",whatHappened:"করি থোকখিবগে?",savePhoto:"ফোতো প্রাইভেত ওইনা সেভ তৌরো",recordVoice:"শকখঙবা খোনজেল রেকোর্দ তৌরো",recordingTitle:"রেকোর্দিংগী মমিং",helpfulContext:"মতেং ঈপাউ",stopSave:"লেপ্পা অমসুং সেভ",startRecording:"ভোইস রেকোর্দিং হৌরো",chooseAudio:"নত্রগা অদিও ফাইল খল্লু",addFamilyTree:"ইমুংগী ত্রীদা হাপচিল্লু",name:"মমিং",relationship:"মরী",helpfulDetails:"মতেং ঈপাউ",addFamily:"ইমুং মী হাপচিল্লু",familyEmpty:"নহাক্কী ইমুং ত্রী মফম অসিদা উগনি।",privateAssistant:"প্রাইভেত এসিস্তেন্ত",talkTo:"Neurovia-গা ৱারী শান্নৌ",listeningNow:"ঐ তারি…",yourQuestion:"নহাক্কী ৱাহং",thinking:"খল্লি…",askNeurovia:"Neurovia-দা হংউ",listenAgain:"অমুক তারো",privacyControls:"পেসেন্ত প্রাইভেসি কন্ত্রোল",deleteMemory:"মুথৎউ",deleteConfirm:"নীংশিংবা অসি মতম চুপ্পগীদমক মুথৎকদ্রা?",tapOpen:"হাংনবা তেপ তৌরো",noMemories:"হৌজিক ফাওবা নীংশিংবা লৈতে। পাম্বা মখৈ হাপচিল্লু।"},
  nag: {lifeStory:"Apuni laga private life story",lifeStoryIntro:"Photo, voice aru family details eitu patient ID logot safe thake.",photos:"Photo",voice:"Voice",family:"Family",myAI:"Moi laga AI",privacyTab:"Privacy",addMoment:"Life laga moment add koribi",photo:"Photo",memoryTitle:"Memory title",dateYear:"Date nohoile year",whoHere:"Yate kun ase?",whatHappened:"Ki hoise?",savePhoto:"Photo privately save koribi",recordVoice:"Jana voice record koribi",recordingTitle:"Recording title",helpfulContext:"Helpful context",stopSave:"Stop kori save",startRecording:"Voice recording start",chooseAudio:"Nohoile audio file choose koribi",addFamilyTree:"Family tree te add koribi",name:"Naam",relationship:"Relation",helpfulDetails:"Helpful detail",addFamily:"Family member add koribi",familyEmpty:"Apuni laga family tree yate dikhabo.",privateAssistant:"Private assistant",talkTo:"Neurovia logot kotha koribi",listeningNow:"Moi huni ase…",yourQuestion:"Apuni laga question",thinking:"Bhabi ase…",askNeurovia:"Neurovia ke hudibi",listenAgain:"Aru ekbar hunibi",privacyControls:"Patient privacy control",deleteMemory:"Delete",deleteConfirm:"Eitu memory permanently delete koribo?",tapOpen:"Khulibole tap koribi",noMemories:"Etiya memory nai. Jitna mon jai add koribi."}
};
Object.entries(toolkitCopy).forEach(([language, values]) => Object.assign(interfaceCopy[language], values));
Object.entries(languageEssentials).forEach(([language, values]) => Object.assign(interfaceCopy[language], values));
const clinicalRiskCopy: Record<string, Record<string, string>> = {
  en: {
    clinicallyInformedStaging: "Clinically Informed AI Staging",
    cognitiveRiskProgression: "Cognitive-Risk Progression Tracking",
    patientProgressionSuffix: "’s Cognitive-Risk Progression",
    clinicalRiskIntro: "AI-driven interval risk classification grounded in OASIS-2 longitudinal dementia benchmarks and CDR staging analogs.",
    clinicalRiskEmptyIntro: "Longitudinal cognitive risk tracking based on clinical dementia staging benchmarks (OASIS-2 cohort & CDR scale analogs).",
    baselineProgressTitle: "Baseline assessment in progress",
    baselineProgressDesc: "Play cognitive games to begin weekly and monthly longitudinal risk tracking. The AI model will compare performance periods to identify improving, stable, or declining trajectories.",
    clinicalSafetyNotice: "Clinical Framing & Safety Notice:",
    monthlyTimeline: "Monthly timeline",
    weeklyTimeline: "Weekly timeline",
    aiRiskScore: "AI Risk Score",
    lowerRiskScoreHint: "Lower score = lower cognitive risk",
    memoryRetention: "Memory Retention",
    recallRecognitionHint: "Recall & recognition tasks",
    attentionExecutive: "Attention & Executive",
    speedVisualHint: "Speed & visual sequencing",
    performanceStability: "Performance Stability",
    lowFatigueHint: "Low fatigue variance",
    periodMilestonesTitle: "Period-by-Period Risk Milestones",
    periodMilestonesDesc: "Chronological cognitive-risk classifications. Click any milestone to inspect clinical details.",
    riskReductionSinceBaseline: "pt risk reduction since baseline",
    riskIncreaseSinceBaseline: "pt risk increase since baseline",
    taskScore: "Task score",
    riskScore: "Risk score",
    sessions: "Sessions",
    initialBaselineRecorded: "Initial baseline recorded",
    initialBaselineNote: "As you continue engaging in daily and weekly exercises, Neurovia will track multi-period comparisons (e.g. Month 1 → High Risk, Month 2 → High Risk (slight improvement), Month 3 → Moderate Risk (improved), Month 4 → Low Risk (significant improvement)).",
    longitudinalTimelineTitle: "Longitudinal Risk & Accuracy Timeline",
    longitudinalTimelineDesc: "Risk Score (inverted gauge, lower is safer) compared to task performance over time.",
    riskScoreLegend: "Risk Score (0-100)",
    taskAccuracyLegend: "Task Accuracy (0-100)",
    lowRiskZoneLegend: "Low Risk (≤28)",
    lowRiskThreshold: "Low Risk Threshold",
    moderateMciThreshold: "Moderate / MCI Threshold",
    clinicalFrameworkTitle: "Clinical Staging Framework (OASIS-2 & CDR Scale Analogs)",
    clinicalFrameworkDesc: "How Neurovia translates longitudinal task interactions into clinical risk estimates:",
    cdr0Title: "CDR 0 Analog (Score 80–100)",
    cdr0Desc: "Normal task engagement with high recall and executive stability. Minimal risk pattern.",
    cdr05Title: "CDR 0.5 MCI Pattern (Score 58–79)",
    cdr05Desc: "Mild Cognitive Impairment analog showing subtle memory delays or response latency.",
    cdr1Title: "CDR 1+ Deficit Analog (Score < 58)",
    cdr1Desc: "Elevated functional challenge across dual domains, requiring closer caregiver support.",
    cognitiveAiTitle: "Cognitive AI",
    yourLongitudinalProgress: "Your longitudinal progress",
    patientLongitudinalProgressSuffix: "’s longitudinal progress",
    cognitiveAiSubtitle: "Game performance over time. Supportive tracking only—not a diagnosis.",
    pointTrend: "point trend",
    allTime: "All",
    days: "days",
    baselineLabel: "Baseline",
    latestCheckIn: "Latest check-in",
    memoryGames: "Memory games",
    attentionGames: "Attention games",
    overallScore: "Overall score",
    sevenDayTrend: "7-day trend",
    memoryLabel: "Memory",
    attentionLabel: "Attention",
    overallLabel: "Overall",
    sessionsCompleted: "completed",
    moreGamesNeeded: "More games needed",
    recommendedNext: "Recommended next",
    playRecommendedGame: "Play recommended game",
    confidence: "confidence",
    howToReadThis: "How to read this",
    chartExplainerText: "Higher lines mean stronger scores in completed games. Compare the colored lines to see which type of practice is changing.",
    chartStartsFirst: "Your chart starts after the first completed game.",
    aiDecisionHistory: "AI decision history",
    whatChangedTitle: "What changed after each game",
    patientProgressChangesSuffix: "’s progress changes",
    whatChangedSubtitle: "See the score, level adjustment and reason used by the adaptive model.",
    gameScore: "Game score",
    levelChange: "Level change",
    modelConfidence: "Model confidence",
    whyReason: "Why:",
    recently: "Recently",
    noDecisionsYet: "No AI decisions yet",
    completeGamePrompt: "Complete a game to see why Neurovia keeps, raises or lowers its level.",
    careOverview: "Care overview",
    caregiverChooseArea: "Choose an area to review",
    caregiverFocusView: "Open one focused view at a time.",
    patientInsights: "Patient insights",
    reviewProgress: "Review progress",
    carePlan: "Care plan",
    reviewReminders: "Review reminders",
    upcomingTasks: "upcoming tasks",
    careNotifications: "Care notifications",
    emergencyAlert: "Emergency alert",
    noCompletedActivities: "No completed activities yet.",
    clinicalWorkspace: "Clinical workspace",
    completeDoctorProfile: "Complete your doctor profile",
    doctorProfileHelp: "Add your registration and practice details before connecting patients.",
    doctorCodeLabel: "Doctor connection code",
    doctorCodeShareHelp: "Share only with a patient’s caregiver",
    identityVerified: "Identity verified",
    clinicalRiskReview: "Clinical Risk Review",
    patientTrajectorySuffix: "’s Trajectory",
    shareCaregiverOnly: "Share only with a caregiver you trust.",
    taskAccuracy: "Task Accuracy",
    memory: "Memory",
    attention: "Attention"
  },
  hi: {
    clinicallyInformedStaging: "नैदानिक रूप से सूचित AI स्टेजिंग",
    cognitiveRiskProgression: "संज्ञानात्मक जोखिम प्रगति ट्रैकिंग",
    patientProgressionSuffix: "की संज्ञानात्मक जोखिम प्रगति",
    clinicalRiskIntro: "OASIS-2 दीर्घकालिक मनोभ्रंश बेंचमार्क और CDR स्टेजिंग एनालॉग्स पर आधारित AI-संचालित अंतराल जोखिम वर्गीकरण।",
    clinicalRiskEmptyIntro: "नैदानिक मनोभ्रंश स्टेजिंग बेंचमार्क (OASIS-2 कोहोर्ट और CDR स्केल एनालॉग्स) पर आधारित दीर्घकालिक संज्ञानात्मक जोखिम ट्रैकिंग।",
    baselineProgressTitle: "प्रारंभिक आधार मूल्यांकन जारी है",
    baselineProgressDesc: "साप्ताहिक और मासिक दीर्घकालिक जोखिम ट्रैकिंग शुरू करने के लिए संज्ञानात्मक खेल खेलें। AI मॉडल सुधार, स्थिरता या गिरावट के रुझानों की पहचान करेगा।",
    clinicalSafetyNotice: "नैदानिक दायरा और सुरक्षा सूचना:",
    monthlyTimeline: "मासिक समय-रेखा",
    weeklyTimeline: "साप्ताहिक समय-रेखा",
    aiRiskScore: "AI जोखिम स्कोर",
    lowerRiskScoreHint: "कम स्कोर = कम संज्ञानात्मक जोखिम",
    memoryRetention: "स्मृति अवधारण",
    recallRecognitionHint: "पुनः स्मरण और पहचान कार्य",
    attentionExecutive: "एकाग्रता और कार्य कौशल",
    speedVisualHint: "गति और दृश्य अनुक्रमण",
    performanceStability: "प्रदर्शन स्थिरता",
    lowFatigueHint: "थकान में कम विचलन",
    periodMilestonesTitle: "अवधि-दर-अवधि जोखिम मील के पत्थर",
    periodMilestonesDesc: "कालानुक्रमिक संज्ञानात्मक-जोखिम वर्गीकरण। नैदानिक विवरण देखने के लिए किसी भी मील के पत्थर पर क्लिक करें।",
    riskReductionSinceBaseline: "अंक जोखिम में कमी (आधार से)",
    riskIncreaseSinceBaseline: "अंक जोखिम में वृद्धि (आधार से)",
    taskScore: "कार्य स्कोर",
    riskScore: "जोखिम स्कोर",
    sessions: "सत्र",
    initialBaselineRecorded: "प्रारंभिक आधार रेखा दर्ज की गई",
    initialBaselineNote: "जैसे-जैसे आप दैनिक और साप्ताहिक अभ्यास जारी रखेंगे, Neurovia बहु-अवधि तुलना ट्रैक करेगा (उदा. माह 1 → उच्च जोखिम, माह 2 → उच्च जोखिम (मामूली सुधार), माह 3 → मध्यम जोखिम (सुधार), माह 4 → कम जोखिम (महत्वपूर्ण सुधार))।",
    longitudinalTimelineTitle: "दीर्घकालिक जोखिम एवं सटीकता समय-रेखा",
    longitudinalTimelineDesc: "जोखिम स्कोर (उल्टा पैमाना, कम सुरक्षित है) समय के साथ कार्य सटीकता की तुलना में।",
    riskScoreLegend: "जोखिम स्कोर (0-100)",
    taskAccuracyLegend: "कार्य सटीकता (0-100)",
    lowRiskZoneLegend: "कम जोखिम (≤28)",
    lowRiskThreshold: "कम जोखिम सीमा",
    moderateMciThreshold: "मध्यम / MCI सीमा",
    clinicalFrameworkTitle: "नैदानिक स्टेजिंग ढाँचा (OASIS-2 और CDR स्केल एनालॉग्स)",
    clinicalFrameworkDesc: "Neurovia कैसे दीर्घकालिक अभ्यासों को नैदानिक जोखिम अनुमानों में बदलता है:",
    cdr0Title: "CDR 0 एनालॉग (स्कोर 80–100)",
    cdr0Desc: "उच्च स्मृति स्मरण और कार्य स्थिरता के साथ सामान्य जुड़ाव। न्यूनतम जोखिम पैटर्न।",
    cdr05Title: "CDR 0.5 MCI पैटर्न (स्कोर 58–79)",
    cdr05Desc: "हल्का संज्ञानात्मक क्षीणता एनालॉग जो हल्की स्मृति देरी या प्रतिक्रिया विलंब दर्शाता है।",
    cdr1Title: "CDR 1+ कमी एनालॉग (स्कोर < 58)",
    cdr1Desc: "दोनों क्षेत्रों में बढ़ी हुई कार्यात्मक चुनौती, जिसके लिए देखभालकर्ता के अधिक सहयोग की आवश्यकता है।",
    cognitiveAiTitle: "संज्ञानात्मक AI",
    yourLongitudinalProgress: "आपकी दीर्घकालिक प्रगति",
    patientLongitudinalProgressSuffix: "की दीर्घकालिक प्रगति",
    cognitiveAiSubtitle: "समय के साथ खेल का प्रदर्शन। केवल सहायक ट्रैकिंग—कोई चिकित्सकीय निदान नहीं।",
    pointTrend: "अंक का रुझान",
    allTime: "सभी",
    days: "दिन",
    baselineLabel: "प्रारंभिक स्तर",
    latestCheckIn: "नवीनतम जांच",
    memoryGames: "स्मृति खेल",
    attentionGames: "एकाग्रता खेल",
    overallScore: "कुल स्कोर",
    sevenDayTrend: "7-दिवसीय रुझान",
    memoryLabel: "स्मृति",
    attentionLabel: "एकाग्रता",
    overallLabel: "कुल",
    sessionsCompleted: "पूरे हुए",
    moreGamesNeeded: "और खेल आवश्यक हैं",
    recommendedNext: "आगे के लिए अनुशंसित",
    playRecommendedGame: "अनुशंसित खेल खेलें",
    confidence: "विश्वसनीयता",
    howToReadThis: "इसे कैसे समझें",
    chartExplainerText: "ऊँची रेखाएँ पूरे किए गए खेलों में बेहतर स्कोर दर्शाती हैं। रंगीन रेखाओं की तुलना करके देखें कि किस प्रकार का अभ्यास बदल रहा है।",
    chartStartsFirst: "आपका चार्ट पहला खेल पूरा करने के बाद शुरू होगा।",
    aiDecisionHistory: "AI निर्णय इतिहास",
    whatChangedTitle: "प्रत्येक खेल के बाद क्या बदला",
    patientProgressChangesSuffix: "के प्रगति परिवर्तन",
    whatChangedSubtitle: "अनुकूली मॉडल द्वारा उपयोग किए गए स्कोर, स्तर समायोजन और कारण को देखें।",
    gameScore: "खेल स्कोर",
    levelChange: "स्तर परिवर्तन",
    modelConfidence: "मॉडल विश्वास",
    whyReason: "कारण:",
    recently: "हाल ही में",
    noDecisionsYet: "अभी तक कोई AI निर्णय नहीं",
    completeGamePrompt: "यह देखने के लिए खेल पूरा करें कि Neurovia अपना स्तर क्यों बनाए रखता है, बढ़ाता है या घटाता है।",
    careOverview: "देखभाल का सारांश",
    caregiverChooseArea: "समीक्षा के लिए एक क्षेत्र चुनें",
    caregiverFocusView: "एक समय में एक ही मुख्य भाग देखें।",
    patientInsights: "मरीज़ की जानकारी",
    reviewProgress: "प्रगति की समीक्षा करें",
    carePlan: "देखभाल योजना",
    reviewReminders: "रिमाइंडर देखें",
    upcomingTasks: "आगामी कार्य",
    careNotifications: "देखभाल सूचनाएँ",
    emergencyAlert: "आपातकालीन अलर्ट",
    noCompletedActivities: "अभी कोई पूर्ण गतिविधि नहीं है।",
    clinicalWorkspace: "चिकित्सकीय कार्यक्षेत्र",
    completeDoctorProfile: "अपनी डॉक्टर प्रोफ़ाइल पूरी करें",
    doctorProfileHelp: "मरीज़ों को जोड़ने से पहले अपना पंजीकरण और अभ्यास विवरण जोड़ें।",
    doctorCodeLabel: "डॉक्टर कनेक्शन कोड",
    doctorCodeShareHelp: "केवल मरीज़ के देखभालकर्ता के साथ साझा करें",
    identityVerified: "पहचान सत्यापित",
    clinicalRiskReview: "नैदानिक जोखिम समीक्षा",
    patientTrajectorySuffix: "की प्रगति",
    shareCaregiverOnly: "केवल उस देखभालकर्ता के साथ साझा करें जिस पर आप भरोसा करते हैं।",
    taskAccuracy: "कार्य सटीकता",
    memory: "स्मृति",
    attention: "एकाग्रता"
  },
  as: {
    clinicallyInformedStaging: "চিকিৎসাভিত্তিক AI পৰ্য্যায় নিৰ্ণয়",
    cognitiveRiskProgression: "জ্ঞানীয় বিপদ অগ্ৰগতি নিৰীক্ষণ",
    patientProgressionSuffix: "ৰ জ্ঞানীয় বিপদ অগ্ৰগতি",
    clinicalRiskIntro: "OASIS-2 ডিমেনচিয়া বেঞ্চমাৰ্ক আৰু CDR পৰ্যায়ৰ ওপৰত ভিত্তি কৰি AI-দ্বাৰা নিৰূপিত বিপদ শ্ৰেণীবিভাজন।",
    clinicalRiskEmptyIntro: "ক্লিনিকেল ডিমেনচিয়া পৰ্যায়ৰ নিৰিখ (OASIS-2 আৰু CDR স্কেল) অনুসৰি দীৰ্ঘম্যাদী জ্ঞানীয় বিপদ ট্ৰেকিং।",
    baselineProgressTitle: "প্ৰাথমিক মূল্যায়ন চলি আছে",
    baselineProgressDesc: "সাপ্তাহিক আৰু মাহেকীয়া ট্ৰেকিং আৰম্ভ কৰিবলৈ খেল খেলক। AI-য়ে উন্নতি, স্থিৰতা বা অৱনতি নিৰ্ণয় কৰিব।",
    clinicalSafetyNotice: "ক্লিনিকেল পৰিসৰ আৰু সুৰক্ষা জাননী:",
    monthlyTimeline: "মাহেকীয়া সময়ৰেখা",
    weeklyTimeline: "সাপ্তাহিক সময়ৰেখা",
    aiRiskScore: "AI বিপদ নম্বৰ",
    lowerRiskScoreHint: "কম নম্বৰ = কম জ্ঞানীয় বিপদ",
    memoryRetention: "স্মৃতি ধৰি ৰখা",
    recallRecognitionHint: "মনত পেলোৱা আৰু চিনাক্তকৰণ কাৰ্য্য",
    attentionExecutive: "মনোযোগ আৰু কাৰ্য্যকৰী দক্ষতা",
    speedVisualHint: "গতি আৰু দৃষ্টি ক্ৰমবদ্ধতা",
    performanceStability: "প্ৰদৰ্শনৰ স্থিৰতা",
    lowFatigueHint: "কম ভাগৰৰ তাৰতম্য",
    periodMilestonesTitle: "সময়ভিত্তিক বিপদৰ মাইলৰ খুঁটি",
    periodMilestonesDesc: "ক্ৰমানুসাৰিক জ্ঞানীয় বিপদ শ্ৰেণীবিভাজন। তথ্য চাবলৈ যিকোনো মাইলৰ খুঁটিত ক্লিক কৰক।",
    riskReductionSinceBaseline: "পইণ্ট বিপদ হ্ৰাস (প্ৰাৰম্ভিক মানৰ পৰা)",
    riskIncreaseSinceBaseline: "পইণ্ট বিপদ বৃদ্ধি (প্ৰাৰম্ভিক মানৰ পৰা)",
    taskScore: "কাৰ্য্য নম্বৰ",
    riskScore: "বিপদ নম্বৰ",
    sessions: "সত্ৰ",
    initialBaselineRecorded: "প্ৰাৰম্ভিক মান সংৰক্ষণ কৰা হ’ল",
    initialBaselineNote: "দৈনিক আৰু সাপ্তাহিক অনুশীলন অব্যাহত ৰাখিলে, Neurovia-এ সময়ভিত্তিক তুলনা কৰিব।",
    longitudinalTimelineTitle: "দীৰ্ঘম্যাদী বিপদ আৰু নিখুঁততাৰ সময়ৰেখা",
    longitudinalTimelineDesc: "বিপদ নম্বৰ আৰু কাৰ্য্যদক্ষতাৰ সময়ভিত্তিক তুলনা।",
    riskScoreLegend: "বিপদ নম্বৰ (০-১০০)",
    taskAccuracyLegend: "কাৰ্য্যৰ নিখুঁততা (০-১০০)",
    lowRiskZoneLegend: "কম বিপদ (≤২৮)",
    lowRiskThreshold: "কম বিপদৰ সীমা",
    moderateMciThreshold: "মধ্যম / MCI সীমা",
    clinicalFrameworkTitle: "ক্লিনিকেল পৰ্য্যায় কাঠামো (OASIS-2 আৰু CDR স্কেল অনুৰূপ)",
    clinicalFrameworkDesc: "Neurovia-এ কেনেকৈ দীৰ্ঘম্যাদী অনুশীলনসমূহক ক্লিনিকেল বিপদৰ হিচাপলৈ ৰূপান্তৰ কৰে:",
    cdr0Title: "CDR 0 অনুৰূপ (নম্বৰ ৮০–১০০)",
    cdr0Desc: "উচ্চ স্মৃতি আৰু স্থিৰতাৰ সৈতে স্বাভাৱিক অংশগ্ৰহণ। নূন্যতম বিপদ আৰ্হি।",
    cdr05Title: "CDR 0.5 MCI আৰ্হি (নম্বৰ ৫৮–৭৯)",
    cdr05Desc: "মৃদু জ্ঞানীয় দুৰ্বলতাৰ আৰ্হি যিয়ে সামান্য স্মৃতি পলম বা সঁহাৰিৰ বিলম্ব দেখুৱায়।",
    cdr1Title: "CDR 1+ ঘাটি অনুৰূপ (নম্বৰ < ৫৮)",
    cdr1Desc: "দুয়োটা ক্ষেত্ৰতে বৰ্ধিত কাৰ্য্যকৰী প্ৰত্যাহ্বান, যত্ন লোৱা ব্যক্তিৰ অধিক সহায়ৰ প্ৰয়োজন।",
    cognitiveAiTitle: "জ্ঞানীয় AI",
    yourLongitudinalProgress: "আপোনাৰ দীৰ্ঘম্যাদী অগ্ৰগতি",
    patientLongitudinalProgressSuffix: "ৰ দীৰ্ঘম্যাদী অগ্ৰগতি",
    cognitiveAiSubtitle: "সময়ৰ লগে লগে খেলৰ প্ৰদৰ্শন। সহায়ক ট্ৰেকিংহে—চিকিৎসা নিদান নহয়।",
    pointTrend: "পইণ্টৰ ধাৰা",
    allTime: "সকলো",
    days: "দিন",
    baselineLabel: "প্ৰাৰম্ভিক মান",
    latestCheckIn: "শেহতীয়া পৰীক্ষা",
    memoryGames: "স্মৃতি খেল",
    attentionGames: "মনোযোগ খেল",
    overallScore: "সামগ্ৰিক নম্বৰ",
    sevenDayTrend: "৭ দিনৰ ধাৰা",
    memoryLabel: "স্মৃতি",
    attentionLabel: "মনোযোগ",
    overallLabel: "সামগ্ৰিক",
    sessionsCompleted: "সম্পূৰ্ণ",
    moreGamesNeeded: "অধিক খেলৰ প্ৰয়োজন",
    recommendedNext: "পৰৱৰ্তী বাবে পৰামৰ্শিত",
    playRecommendedGame: "পৰামৰ্শিত খেল খেলক",
    confidence: "বিশ্বাসযোগ্যতা",
    howToReadThis: "ইয়াক কেনেকৈ বুজিব",
    chartExplainerText: "ওখ ৰেখাই সম্পূৰ্ণ কৰা খেলত ভাল নম্বৰ সূচায়।",
    chartStartsFirst: "প্ৰথম খেল শেষ কৰাৰ পিছত আপোনাৰ চাৰ্ট আৰম্ভ হ’ব।",
    aiDecisionHistory: "AI সিদ্ধান্তৰ ইতিহাস",
    whatChangedTitle: "প্ৰতিটো খেলৰ পিছত কি সলনি হ’ল",
    patientProgressChangesSuffix: "ৰ অগ্ৰগতি পৰিবৰ্তন",
    whatChangedSubtitle: "এডাপ্টিভ মডেলে ব্যৱহাৰ কৰা নম্বৰ, স্তৰ আৰু কাৰণ চাওক।",
    gameScore: "খেল নম্বৰ",
    levelChange: "স্তৰ সলনি",
    modelConfidence: "মডেলৰ বিশ্বাসযোগ্যতা",
    whyReason: "কাৰণ:",
    recently: "শেহতীয়াকৈ",
    noDecisionsYet: "এতিয়ালৈকে কোনো AI সিদ্ধান্ত নাই",
    completeGamePrompt: "Neurovia-এ স্তৰ কিয় একে ৰাখে বা সলনি কৰে চাবলৈ খেল শেষ কৰক।",
    careOverview: "যত্নৰ সাৰাংশ",
    caregiverChooseArea: "পৰ্যালোচনাৰ বাবে এটা অংশ বাছক",
    caregiverFocusView: "এটা সময়ত এটা অংশ চাওক।",
    patientInsights: "ৰোগীৰ তথ্য",
    reviewProgress: "অগ্ৰগতি পুনৰীক্ষণ কৰক",
    carePlan: "যত্ন পৰিকল্পনা",
    reviewReminders: "সোঁৱৰাই দিয়া চাওক",
    upcomingTasks: "আগন্তুক কাম",
    careNotifications: "যত্ন জাননী",
    emergencyAlert: "জৰুৰীকালীন সতৰ্কতা",
    noCompletedActivities: "এতিয়ালৈকে কোনো সম্পূৰ্ণ কাম নাই।",
    clinicalWorkspace: "ক্লিনিকেল কৰ্মক্ষেত্ৰ",
    completeDoctorProfile: "চিকিৎসক প্ৰফাইল সম্পূৰ্ণ কৰক",
    doctorProfileHelp: "ৰোগীক সংযোগ কৰাৰ আগতে পঞ্জীয়ন তথ্য দিয়ক।",
    doctorCodeLabel: "চিকিৎসক কোড",
    doctorCodeShareHelp: "কেৱল বিশ্বাসযোগ্য যত্ন লোৱা লোকক দিয়ক",
    identityVerified: "পৰিচয় পৰীক্ষিত",
    clinicalRiskReview: "ক্লিনিকেল বিপদ পুনৰীক্ষণ",
    patientTrajectorySuffix: "ৰ অগ্ৰগতি",
    shareCaregiverOnly: "কেৱল বিশ্বাসযোগ্য যত্ন লোৱা ব্যক্তিৰ সৈতে শ্বেয়াৰ কৰক।",
    taskAccuracy: "কাৰ্য্যৰ নিখুঁততা",
    memory: "স্মৃতি",
    attention: "মনোযোগ"
  },
  bn: {
    clinicallyInformedStaging: "ক্লিনিকালভাবে অবহিত AI স্টেজিং",
    cognitiveRiskProgression: "জ্ঞানীয় ঝুঁকি অগ্রগতি ট্র্যাকিং",
    patientProgressionSuffix: "-এর জ্ঞানীয় ঝুঁকি অগ্রগতি",
    clinicalRiskIntro: "OASIS-2 ডিমেনশিয়া বেঞ্চমার্ক এবং CDR স্টেজিং অনুরূপ মানের ওপর ভিত্তি করে AI-চালিত ঝুঁকি মূল্যায়ন।",
    clinicalRiskEmptyIntro: "ক্লিনিকাল ডিমেনশিয়া স্টেজিং বেঞ্চমার্কের (OASIS-2 ও CDR স্কেল) ওপর ভিত্তি করে দীর্ঘমেয়াদী জ্ঞানীয় ঝুঁকি ট্র্যাকিং।",
    baselineProgressTitle: "প্রাথমিক মূল্যায়ন প্রক্রিয়াধীন",
    baselineProgressDesc: "সাপ্তাহিক ও মাসিক ট্র্যাকিং শুরু করতে স্মৃতি খেলা খেলুন। AI মডেল উন্নতি, স্থিরতা বা অবনতির গতিপথ শনাক্ত করবে।",
    clinicalSafetyNotice: "ক্লিনিকাল কাঠামো ও নিরাপত্তা বিজ্ঞপ্তি:",
    monthlyTimeline: "মাসিক সময়রেখা",
    weeklyTimeline: "সাপ্তাহিক সময়রেখা",
    aiRiskScore: "AI ঝুঁকি স্কোর",
    lowerRiskScoreHint: "কম স্কোর = কম জ্ঞানীয় ঝুঁকি",
    memoryRetention: "স্মৃতি ধারণ ক্ষমতা",
    recallRecognitionHint: "স্মরণ ও শনাক্তকরণ কাজ",
    attentionExecutive: "মনোযোগ ও কর্মদক্ষতা",
    speedVisualHint: "গতি ও চাক্ষুষ ক্রমবিন্যাস",
    performanceStability: "কার্যক্ষমতার স্থিরতা",
    lowFatigueHint: "ক্লান্তির কম ওঠানামা",
    periodMilestonesTitle: "পর্যায়ভিত্তিক ঝুঁকির মাইলফলক",
    periodMilestonesDesc: "কালানুক্রমিক জ্ঞানীয় ঝুঁকি শ্রেণীবিন্যাস। ক্লিনিকাল বিবরণ দেখতে যেকোনো মাইলফলকে ক্লিক করুন।",
    riskReductionSinceBaseline: "পয়েন্ট ঝুঁকি হ্রাস (বেসলাইন থেকে)",
    riskIncreaseSinceBaseline: "পয়েন্ট ঝুঁকি বৃদ্ধি (বেসলাইন থেকে)",
    taskScore: "কাজের স্কোর",
    riskScore: "ঝুঁকি স্কোর",
    sessions: "সেশন",
    initialBaselineRecorded: "প্রাথমিক বেসলাইন রেকর্ড করা হয়েছে",
    initialBaselineNote: "দৈনিক এবং সাপ্তাহিক অনুশীলন অব্যাহত রাখলে, Neurovia পর্যায়ক্রমিক তুলনা ট্র্যাক করবে।",
    longitudinalTimelineTitle: "দীর্ঘমেয়াদী ঝুঁকি ও নির্ভুলতা সময়রেখা",
    longitudinalTimelineDesc: "ঝুঁকি স্কোর এবং সময়ের সাথে সাথে কাজের নির্ভুলতার তুলনা।",
    riskScoreLegend: "ঝুঁকি স্কোর (০-১০০)",
    taskAccuracyLegend: "কাজের নির্ভুলতা (০-১০০)",
    lowRiskZoneLegend: "কম ঝুঁকি (≤২৮)",
    lowRiskThreshold: "কম ঝুঁকির সীমা",
    moderateMciThreshold: "মাঝারি / MCI সীমা",
    clinicalFrameworkTitle: "ক্লিনিকাল স্টেজিং কাঠামো (OASIS-2 ও CDR স্কেল অনুরূপ)",
    clinicalFrameworkDesc: "কীভাবে Neurovia দীর্ঘমেয়াদী কার্যপদ্ধতিকে ক্লিনিকাল ঝুঁকির অনুমানে রূপান্তর করে:",
    cdr0Title: "CDR 0 অনুরূপ (স্কোর ৮০–১০০)",
    cdr0Desc: "উচ্চ স্মৃতিশক্তি ও স্থিতিশীলতার সাথে স্বাভাবিক সম্পৃক্ততা। ন্যূনতম ঝুঁকি প্যাটার্ন।",
    cdr05Title: "CDR 0.5 MCI প্যাটার্ন (স্কোর ৫৮–৭৯)",
    cdr05Desc: "মৃদু জ্ঞানীয় দুর্বলতার অনুরূপ যা সূক্ষ্ম স্মৃতি বিলম্ব বা প্রতিক্রিয়া বিলম্ব দেখায়।",
    cdr1Title: "CDR 1+ ঘাটতি অনুরূপ (স্কোর < ৫৮)",
    cdr1Desc: "উভয় ক্ষেত্রে বর্ধিত কার্যকরী চ্যালেঞ্জ, যার জন্য পরিচর্যাকারীর নিবিড় সহায়তা প্রয়োজন।",
    cognitiveAiTitle: "জ্ঞানীয় AI",
    yourLongitudinalProgress: "আপনার দীর্ঘমেয়াদী অগ্রগতি",
    patientLongitudinalProgressSuffix: "-এর দীর্ঘমেয়াদী অগ্রগতি",
    cognitiveAiSubtitle: "সময়ের সাথে সাথে খেলার পারফরম্যান্স। শুধুমাত্র সহায়ক ট্র্যাকিং—চিকিৎসা নির্ণয় নয়।",
    pointTrend: "পয়েন্টের প্রবণতা",
    allTime: "সব",
    days: "দিন",
    baselineLabel: "প্রাথমিক স্তর",
    latestCheckIn: "সাম্প্রতিক চেক-ইন",
    memoryGames: "স্মৃতি খেলা",
    attentionGames: "মনোযোগ খেলা",
    overallScore: "সামগ্রিক স্কোর",
    sevenDayTrend: "৭ দিনের প্রবণতা",
    memoryLabel: "স্মৃতি",
    attentionLabel: "মনোযোগ",
    overallLabel: "সামগ্রিক",
    sessionsCompleted: "সম্পন্ন",
    moreGamesNeeded: "আরও খেলা প্রয়োজন",
    recommendedNext: "পরবর্তীতে খেলার পরামর্শ",
    playRecommendedGame: "পরামর্শিত খেলা খেলুন",
    confidence: "নির্ভরযোগ্যতা",
    howToReadThis: "কীভাবে এটি পড়বেন",
    chartExplainerText: "উঁচু রেখা মানে সম্পন্ন খেলায় ভালো স্কোর।",
    chartStartsFirst: "প্রথম খেলা সম্পন্ন করার পর আপনার চার্ট শুরু হবে।",
    aiDecisionHistory: "AI সিদ্ধান্তের ইতিহাস",
    whatChangedTitle: "প্রতিটি খেলার পর কী পরিবর্তন হলো",
    patientProgressChangesSuffix: "-এর অগ্রগতি পরিবর্তন",
    whatChangedSubtitle: "অ্যাডাপ্টিভ মডেল দ্বারা ব্যবহৃত স্কোর, স্তর সমন্বয় এবং কারণ দেখুন।",
    gameScore: "খেলার স্কোর",
    levelChange: "স্তর পরিবর্তন",
    modelConfidence: "মডেলের আত্মবিশ্বাস",
    whyReason: "কারণ:",
    recently: "সম্প্রতি",
    noDecisionsYet: "এখনও কোনো AI সিদ্ধান্ত নেই",
    completeGamePrompt: "Neurovia স্তর কেন বজায় রাখে বা পরিবর্তন করে তা দেখতে একটি খেলা সম্পূর্ণ করুন।",
    careOverview: "যত্নের সারাংশ",
    caregiverChooseArea: "পর্যালোচনার জন্য একটি ক্ষেত্র বেছে নিন",
    caregiverFocusView: "একবারে একটি বিভাগ দেখুন।",
    patientInsights: "রোগীর অন্তর্দৃষ্টি",
    reviewProgress: "অগ্রগতি পর্যালোচনা করুন",
    carePlan: "যত্ন পরিকল্পনা",
    reviewReminders: "রিমাইন্ডার দেখুন",
    upcomingTasks: "আসন্ন কাজ",
    careNotifications: "যত্ন বিজ্ঞপ্তি",
    emergencyAlert: "জরুরি সতর্কতা",
    noCompletedActivities: "এখনও কোনো সম্পন্ন কার্যকলাপ নেই।",
    clinicalWorkspace: "ক্লিনিকাল ওয়ার্কস্পেস",
    completeDoctorProfile: "ডাক্তার প্রোফাইল সম্পূর্ণ করুন",
    doctorProfileHelp: "রোগী যুক্ত করার আগে আপনার নিবন্ধনের বিবরণ যোগ করুন।",
    doctorCodeLabel: "ডাক্তার সংযোগ কোড",
    doctorCodeShareHelp: "শুধুমাত্র রোগীর পরিচর্যাকারীর সাথে শেয়ার করুন",
    identityVerified: "পরিচয় যাচাইকৃত",
    clinicalRiskReview: "ক্লিনিকাল ঝুঁকি পর্যালোচনা",
    patientTrajectorySuffix: "-এর অগ্রগতি",
    shareCaregiverOnly: "শুধুমাত্র আপনার বিশ্বস্ত পরিচর্যাকারীর সাথে শেয়ার করুন।",
    taskAccuracy: "কাজের নির্ভুলতা",
    memory: "স্মৃতি",
    attention: "মনোযোগ"
  },
  kha: {
    clinicallyInformedStaging: "AI Staging ba la ai jingmut da ki doktor",
    cognitiveRiskProgression: "Tracking jingma ka jingmut",
    patientProgressionSuffix: "ka jingma ka jingmut",
    clinicalRiskIntro: "Ka jingbuh jingma da ka AI katkum ki nongrim OASIS-2 bad CDR scale.",
    clinicalRiskEmptyIntro: "Longitudinal cognitive risk tracking katkum ka OASIS-2 bad CDR scale.",
    baselineProgressTitle: "Dang pynlong baseline assessment",
    baselineProgressDesc: "Lehkai ki game ban sdang tracking. Ka AI kan peit la ka nang bha, sah kumjuh, ne hiar.",
    clinicalSafetyNotice: "Ka jingtip sumar bad jingshngain:",
    monthlyTimeline: "Jingïaid man ka bnai",
    weeklyTimeline: "Jingïaid man ka taiew",
    aiRiskScore: "AI Risk Score",
    lowerRiskScoreHint: "Kham duna score = kham duna jingma",
    memoryRetention: "Ka jingsan ka jingkynmaw",
    recallRecognitionHint: "Ki kam kynmaw bad ithuh",
    attentionExecutive: "Jingphikir bad jingleh",
    speedVisualHint: "Jingkloi bad jingpeit ryntih",
    performanceStability: "Jingneh ka jingtrei",
    lowFatigueHint: "Duna ka jingthait",
    periodMilestonesTitle: "Ki dak jingma katkum ki por",
    periodMilestonesDesc: "Ki jingbuh jingma katkum ka por. Kynriah ha kino kino ki dak ban peit bniah.",
    riskReductionSinceBaseline: "point la duna ka jingma na ka baseline",
    riskIncreaseSinceBaseline: "point la kiew ka jingma na ka baseline",
    taskScore: "Score jingtrei",
    riskScore: "Risk score",
    sessions: "Ki session",
    initialBaselineRecorded: "La pynrung ïa ka baseline ba nyngkong",
    initialBaselineNote: "Haba phi nang lehkai man ka sngi, Neurovia kan pynïasoh ïa ki jingïaid katkum ki bnai.",
    longitudinalTimelineTitle: "Ka jingïaid ka jingma bad ka jingshisha ha ka por",
    longitudinalTimelineDesc: "Ka risk score haba pynïasoh bad ka jingtrei ha ki por.",
    riskScoreLegend: "Risk Score (0-100)",
    taskAccuracyLegend: "Task Accuracy (0-100)",
    lowRiskZoneLegend: "Duna jingma (≤28)",
    lowRiskThreshold: "Low Risk Threshold",
    moderateMciThreshold: "Moderate / MCI Threshold",
    clinicalFrameworkTitle: "Ka rukom buh jingma katkum ka OASIS-2 bad CDR Scale",
    clinicalFrameworkDesc: "Kumno Neurovia ka pynkylla ïa ki jingïalehkai sha ki jingbuh jingma:",
    cdr0Title: "CDR 0 Analog (Score 80–100)",
    cdr0Desc: "Ka jingïalehkai kaba bha bad jingkynmaw kaba skhem. Duna jingma.",
    cdr05Title: "CDR 0.5 MCI Pattern (Score 58–79)",
    cdr05Desc: "Khyndiat ka jingthut ha ka jingkynmaw ne por jubab.",
    cdr1Title: "CDR 1+ Deficit Analog (Score < 58)",
    cdr1Desc: "Jingeh ha ki kam, donkam ka jingïarap kaba kham jan na u nongsumar.",
    cognitiveAiTitle: "Cognitive AI",
    yourLongitudinalProgress: "Ka jingkiew ka jingmut jong phi",
    patientLongitudinalProgressSuffix: "ka jingkiew ka jingmut",
    cognitiveAiSubtitle: "Ka jingtrei ha ki game. Ka long tang ban ïarap—kam dei medical diagnosis.",
    pointTrend: "point trend",
    allTime: "Baroh",
    days: "sngi",
    baselineLabel: "Baseline",
    latestCheckIn: "Check-in ba dang shen",
    memoryGames: "Memory games",
    attentionGames: "Attention games",
    overallScore: "Score baroh",
    sevenDayTrend: "7-sngi trend",
    memoryLabel: "Memory",
    attentionLabel: "Attention",
    overallLabel: "Baroh",
    sessionsCompleted: "la dep",
    moreGamesNeeded: "Donkam kham bun ki game",
    recommendedNext: "Ba la ai jingmut ban lehkai",
    playRecommendedGame: "Lehkai ïa ka game ba la ai jingmut",
    confidence: "confidence",
    howToReadThis: "Kumno ban pule ïa kane",
    chartExplainerText: "Ki line ba kiew ki mut score ba kham bha ha ki game.",
    chartStartsFirst: "Ka chart jong phi kan sdang hadien ka game ba nyngkong.",
    aiDecisionHistory: "AI decision history",
    whatChangedTitle: "Kaei kaba kylla hadien man ka game",
    patientProgressChangesSuffix: "ki jingkylla ha ka jingkiew",
    whatChangedSubtitle: "Peit score, jingpynkylla level bad daw ba pyndonkam da ka model.",
    gameScore: "Game score",
    levelChange: "Jingkylla level",
    modelConfidence: "Model confidence",
    whyReason: "Daw:",
    recently: "Dang shen",
    noDecisionsYet: "Ym pat don rai AI",
    completeGamePrompt: "Pyndep kawei ka game ban iohi balei Neurovia ka neh, kiew ne hiar level.",
    careOverview: "Ka jingpeit sumar",
    caregiverChooseArea: "Jied ka jaka ban peit",
    caregiverFocusView: "Plie tang kawei ka view.",
    patientInsights: "Jingtip nongpang",
    reviewProgress: "Peit biang ka jingkiew",
    carePlan: "Plan sumar",
    reviewReminders: "Peit ki jingpynkynmaw",
    upcomingTasks: "ki kam ban wan",
    careNotifications: "Ki jingpyntip sumar",
    emergencyAlert: "Jingmaham emergency",
    noCompletedActivities: "Ym pat don kam ba la dep.",
    clinicalWorkspace: "Jaka treikam doktor",
    completeDoctorProfile: "Pyndep doctor profile",
    doctorProfileHelp: "Pynrung registration shwa ban pynïasoh nongpang.",
    doctorCodeLabel: "Doctor connection code",
    doctorCodeShareHelp: "Sam tang bad nongsumar ba shaniah",
    identityVerified: "La pynshisha identity",
    clinicalRiskReview: "Clinical Risk Review",
    patientTrajectorySuffix: "ka trajectory",
    shareCaregiverOnly: "Sam tang bad u nongsumar ba phi shaniah.",
    taskAccuracy: "Task Accuracy",
    memory: "Memory",
    attention: "Attention"
  },
  mni: {
    clinicallyInformedStaging: "ক্লিনিকেল ওইনা AI স্তেজিং",
    cognitiveRiskProgression: "কগনিটিভ রিস্ক খোংচৎ ত্রেকিং",
    patientProgressionSuffix: "গী কগনিটিভ রিস্ক খোংচৎ",
    clinicalRiskIntro: "OASIS-2 অমসুং CDR স্তেজ এনালগশিংগী মতুং ইন্না AI-না কগনিটিভ রিস্ক খায়দোকপা।",
    clinicalRiskEmptyIntro: "OASIS-2 অমসুং CDR স্কেলগী মতুং ইন্না কগনিটিভ রিস্ক ত্রেক তৌবা।",
    baselineProgressTitle: "বেসলাইন এসেসমেন্ত চত্থরি",
    baselineProgressDesc: "চয়োল অমসুং থাগী ত্রেকিং হৌনবা গেম শানবিয়ু। AI মোদেলনা ফগৎপা, লেপ্পা নত্রগা হন্থবগী ট্রেন্দ য়েংগনি।",
    clinicalSafetyNotice: "ক্লিনিকেল সেফ্তি নোতিস:",
    monthlyTimeline: "থাগী তাইমলাইন",
    weeklyTimeline: "চয়োলগী তাইমলাইন",
    aiRiskScore: "AI রিস্ক স্কোর",
    lowerRiskScoreHint: "স্কোর হন্থবা = রিস্ক হন্থবা",
    memoryRetention: "নীংশিংবা ঙম্বা",
    recallRecognitionHint: "নীংশিংবা অমসুং শকখঙবগী থবক",
    attentionExecutive: "মিৎয়েং অমসুং থবক তৌবা",
    speedVisualHint: "য়াংবা অমসুং উবগী মথং",
    performanceStability: "পারফোরমেন্স লেপ্পা",
    lowFatigueHint: "থবক্তা শোন্থদবা",
    periodMilestonesTitle: "মতমগী মতুং ইন্না রিস্ক মাইলেস্তোন",
    periodMilestonesDesc: "মতমগী মতুং ইন্না রিস্ক ক্লাসিফিকেসন। অকুপ্পা য়েংনবা তেপ তৌবিয়ু।",
    riskReductionSinceBaseline: "পয়েন্ত রিস্ক হন্থরে",
    riskIncreaseSinceBaseline: "পয়েন্ত রিস্ক হেনগৎলে",
    taskScore: "থবক স্কোর",
    riskScore: "রিস্ক স্কোর",
    sessions: "সেসন",
    initialBaselineRecorded: "অহানবা বেসলাইন রেকোর্দ তৌরে",
    initialBaselineNote: "নহাক্না নুমিৎ খুদিংগী অমসুং চয়োলগী এক্সরসাইজ তৌরকপগা লোয়ননা, Neurovia-না মসি ত্রেক তৌগনি।",
    longitudinalTimelineTitle: "রিস্ক অমসুং এক্যুরেসিগী তাইমলাইন",
    longitudinalTimelineDesc: "রিস্ক স্কোর অমসুং মতমগী মতুং ইন্না থবক তৌবগী চাংদম্নবা।",
    riskScoreLegend: "রিস্ক স্কোর (০-১০০)",
    taskAccuracyLegend: "থবক এক্যুরেসি (০-১০০)",
    lowRiskZoneLegend: "অচম্বা রিস্ক (≤২৮)",
    lowRiskThreshold: "অচম্বা রিস্ককী সীমা",
    moderateMciThreshold: "ময়ায় ওইবা / MCI সীমা",
    clinicalFrameworkTitle: "ক্লিনিকেল স্তেজিং ফ্রেমৱার্ক (OASIS-2 অমসুং CDR স্কেল)",
    clinicalFrameworkDesc: "Neurovia-না করম্না খোংচৎ অসিদগী রিস্ক এসেসমেন্ত তৌবগে:",
    cdr0Title: "CDR 0 এনালগ (স্কোর ৮০–১০০)",
    cdr0Desc: "নীংশিংবা অমসুং লেপ্পা পারফোরমেন্সগা লোয়ননা নোর্মােল এক্তিবিতি।",
    cdr05Title: "CDR 0.5 MCI পেতর্ন (স্কোর ৫৮–৭৯)",
    cdr05Desc: "তপ্না খঙবগী অৱাবা, নীংশিংবদা অমসুং পাউখুম পীবদা মতম খরা চঙবা।",
    cdr1Title: "CDR 1+ দেফিসিত এনালগ (স্কোর < ৫৮)",
    cdr1Desc: "থবক্তা খুদোংচাদবা হেনগৎলকপা, কেয়রগিভরগী মতেং হেন্না দরকার ওইবা।",
    cognitiveAiTitle: "কগনিটিভ AI",
    yourLongitudinalProgress: "নহাক্কী খোংচৎ",
    patientLongitudinalProgressSuffix: "গী খোংচৎ",
    cognitiveAiSubtitle: "গেম পারফোরমেন্স। মতেং পাংবা ত্রেকিংখক্তনি—দোক্তরগী দাইগ্নোসিস নত্তে।",
    pointTrend: "পয়েন্ত ট্রেন্দ",
    allTime: "পুম্নমক",
    days: "নুমিৎ",
    baselineLabel: "বেসলাইন",
    latestCheckIn: "নৌবা চেক-ইন",
    memoryGames: "মেমোরি গেম",
    attentionGames: "মিৎয়েং গেম",
    overallScore: "অপুন্বা স্কোর",
    sevenDayTrend: "নুমিৎ ৭গী ট্রেন্দ",
    memoryLabel: "মেমোরি",
    attentionLabel: "মিৎয়েং",
    overallLabel: "অপুন্বা",
    sessionsCompleted: "লোইরে",
    moreGamesNeeded: "গেম হেন্না দরকার লেই",
    recommendedNext: "মথং শাননবা খল্লবা",
    playRecommendedGame: "খল্লবা গেম শানবিয়ু",
    confidence: "কনফিডেন্স",
    howToReadThis: "মসি করম্না পাবগে",
    chartExplainerText: "ৱাংবা লাইননা গেমশিংদা ফবা স্কোর উৎলি।",
    chartStartsFirst: "অহানবা গেম লোইরবদা চার্ত হৌগনি।",
    aiDecisionHistory: "AI ৱারেপ ইতিহাস",
    whatChangedTitle: "গেম খুদিংগী মতুংদা করি হোংলিবগে",
    patientProgressChangesSuffix: "গী হোংলকপশিং",
    whatChangedSubtitle: "স্কোর, লেভেল হোংবা অমসুং মোদেলগী মরম য়েংবিয়ু।",
    gameScore: "গেম স্কোর",
    levelChange: "লেভেল হোংবা",
    modelConfidence: "মোদেল কনফিডেন্স",
    whyReason: "মরম:",
    recently: "হন্দক্তা",
    noDecisionsYet: "AI ৱারেপ লৈত্রি",
    completeGamePrompt: "Neurovia-না লেভেল কদোমদা থম্বগে খঙনবা গেম অমা লোইশিনবিয়ু।",
    careOverview: "কেয়র ওভরভিউ",
    caregiverChooseArea: "য়েংনবা মফম অমা খল্লু",
    caregiverFocusView: "মতম অমদা মফম অমা হাংদোকউ।",
    patientInsights: "পেসেন্ত ইনসাইত",
    reviewProgress: "খোংচৎ অমুক য়েংবা",
    carePlan: "কেয়র প্লান",
    reviewReminders: "রিমাইন্দর য়েংবা",
    upcomingTasks: "লাক্কদবা থবক",
    careNotifications: "কেয়র নোতিফিকেসন",
    emergencyAlert: "ইমর্জেন্সি এলার্ত",
    noCompletedActivities: "হৌজিক ফাওবা লোইরবা থবক লৈতে।",
    clinicalWorkspace: "ক্লিনিকেল ৱার্কস্পেস",
    completeDoctorProfile: "দোক্তর প্রোফাইল শেম্বা",
    doctorProfileHelp: "পেসেন্তগা লিংক তৌদ্রিঙৈদা রেজিস্ত্রেসন ঈপাউ হাপচিল্লু।",
    doctorCodeLabel: "দোক্তর কোদ",
    doctorCodeShareHelp: "থাজবা কেয়রগিভরদখক্তা পীরো",
    identityVerified: "শকখঙলে",
    clinicalRiskReview: "ক্লিনিকেল রিস্ক য়েংবা",
    patientTrajectorySuffix: "গী খোংচৎ",
    shareCaregiverOnly: "নহাক্না থাজবা কেয়রগিভরগা খক্তা শেয়র তৌবিয়ু।",
    taskAccuracy: "থবক এক্যুরেসি",
    memory: "মেমোরি",
    attention: "মিৎয়েং"
  },
  nag: {
    clinicallyInformedStaging: "Clinically informed AI staging",
    cognitiveRiskProgression: "Cognitive-risk progress tracking",
    patientProgressionSuffix: "laga cognitive risk progress",
    clinicalRiskIntro: "OASIS-2 dementia benchmark aru CDR scale hisab AI risk classification.",
    clinicalRiskEmptyIntro: "OASIS-2 aru CDR scale laga benchmark hisab longitudinal risk tracking.",
    baselineProgressTitle: "Baseline assessment choli ase",
    baselineProgressDesc: "Hafta aru month laga tracking start koribole game khelibi. AI model trajectory check koribo.",
    clinicalSafetyNotice: "Clinical safety notice:",
    monthlyTimeline: "Monthly timeline",
    weeklyTimeline: "Weekly timeline",
    aiRiskScore: "AI risk score",
    lowerRiskScoreHint: "Kom score = kom cognitive risk",
    memoryRetention: "Memory retention",
    recallRecognitionHint: "Yaad kora aru sinishe task",
    attentionExecutive: "Attention aru executive",
    speedVisualHint: "Speed aru visual sequencing",
    performanceStability: "Performance stability",
    lowFatigueHint: "Kom fatigue variance",
    periodMilestonesTitle: "Time hisab risk milestone",
    periodMilestonesDesc: "Chronological cognitive-risk classification. Details sabole milestone te click koribi.",
    riskReductionSinceBaseline: "pt risk drop baseline pora",
    riskIncreaseSinceBaseline: "pt risk bishi hoise baseline pora",
    taskScore: "Task score",
    riskScore: "Risk score",
    sessions: "Session khan",
    initialBaselineRecorded: "Prothom baseline record hoise",
    initialBaselineNote: "Daily aru weekly exercise korile Neurovia multi-period comparison track koribo.",
    longitudinalTimelineTitle: "Longitudinal risk aru accuracy timeline",
    longitudinalTimelineDesc: "Risk score aru task performance time hisab compare kora ase.",
    riskScoreLegend: "Risk score (0-100)",
    taskAccuracyLegend: "Task accuracy (0-100)",
    lowRiskZoneLegend: "Kom risk (≤28)",
    lowRiskThreshold: "Low risk threshold",
    moderateMciThreshold: "Moderate / MCI threshold",
    clinicalFrameworkTitle: "Clinical staging framework (OASIS-2 aru CDR scale)",
    clinicalFrameworkDesc: "Neurovia kineka long-term game interactions pora clinical risk hisab kore:",
    cdr0Title: "CDR 0 Analog (Score 80–100)",
    cdr0Desc: "Normal performance, high recall aru executive stability. Minimal risk pattern.",
    cdr05Title: "CDR 0.5 MCI Pattern (Score 58–79)",
    cdr05Desc: "Mild cognitive impairment analog, olop memory delay nohoile response late.",
    cdr1Title: "CDR 1+ Deficit Analog (Score < 58)",
    cdr1Desc: "Functional challenge bishi, caregiver laga close support lage.",
    cognitiveAiTitle: "Cognitive AI",
    yourLongitudinalProgress: "Apuni laga progress",
    patientLongitudinalProgressSuffix: "laga progress",
    cognitiveAiSubtitle: "Game performance time hisab. Supportive tracking he—medical diagnosis nohoi.",
    pointTrend: "point trend",
    allTime: "Sob",
    days: "din",
    baselineLabel: "Baseline",
    latestCheckIn: "Notun check-in",
    memoryGames: "Memory games",
    attentionGames: "Attention games",
    overallScore: "Overall score",
    sevenDayTrend: "7-day trend",
    memoryLabel: "Memory",
    attentionLabel: "Attention",
    overallLabel: "Overall",
    sessionsCompleted: "complete hoise",
    moreGamesNeeded: "Aru game khelibole lage",
    recommendedNext: "Next khelibole advice",
    playRecommendedGame: "Recommended game khelibi",
    confidence: "confidence",
    howToReadThis: "Kineka porhibo",
    chartExplainerText: "Upor line matlab bhal score. Line khan compare koribi.",
    chartStartsFirst: "Prothom game complete hole chart start hobo.",
    aiDecisionHistory: "AI decision history",
    whatChangedTitle: "Game pichete ki change hoise",
    patientProgressChangesSuffix: "laga progress changes",
    whatChangedSubtitle: "Score, level adjustment aru model laga reason sabi.",
    gameScore: "Game score",
    levelChange: "Level change",
    modelConfidence: "Model confidence",
    whyReason: "Karon:",
    recently: "Recently",
    noDecisionsYet: "Etiya AI decision nai",
    completeGamePrompt: "Game complete korile bujhibo Neurovia kiyo level change kore.",
    careOverview: "Care overview",
    caregiverChooseArea: "Review koribole area choose koribi",
    caregiverFocusView: "Ekbar te ekta view khulibi.",
    patientInsights: "Patient insights",
    reviewProgress: "Progress review koribi",
    carePlan: "Care plan",
    reviewReminders: "Reminder review koribi",
    upcomingTasks: "ahibole thaka kaam",
    careNotifications: "Care notification",
    emergencyAlert: "Emergency alert",
    noCompletedActivities: "Etiya activity complete nai.",
    clinicalWorkspace: "Clinical workspace",
    completeDoctorProfile: "Doctor profile complete koribi",
    doctorProfileHelp: "Patient connect kora age registration detail add koribi.",
    doctorCodeLabel: "Doctor connection code",
    doctorCodeShareHelp: "Patient laga trusted caregiver logot he share koribi",
    identityVerified: "Identity verified",
    clinicalRiskReview: "Clinical risk review",
    patientTrajectorySuffix: "laga trajectory",
    shareCaregiverOnly: "Apuni bhal paya caregiver logot he share koribi.",
    taskAccuracy: "Task accuracy",
    memory: "Memory",
    attention: "Attention"
  }
};
Object.entries(clinicalRiskCopy).forEach(([language, values]) => Object.assign(interfaceCopy[language], values));
Object.entries(interfaceCopy).forEach(([language, values]) => {
  copy[language] = { ...(copy.en || {}), ...(copy[language] || {}), ...values };
});
const languages = [
  { id: "en", name: "English" },
  { id: "hi", name: "हिन्दी" },
  { id: "ta", name: "தமிழ்" },
  { id: "mr", name: "मराठी" },
  { id: "as", name: "অসমীয়া" },
  { id: "bn", name: "বাংলা" },
  { id: "kha", name: "Khasi" },
  { id: "mni", name: "মৈতৈলোন্" },
  { id: "nag", name: "Nagamese" },
];
const languageLocales: Record<string, string> = {
  en: "en-IN",
  hi: "hi-IN",
  ta: "ta-IN",
  mr: "mr-IN",
  as: "as-IN",
  bn: "bn-IN",
  kha: "en-IN",
  mni: "mni-IN",
  nag: "en-IN",
};
const activities = [
  { name: "Family Recognition", desc: "Recognise familiar family members", icon: "👨‍👩‍👧‍👦", tone: "mint" },
  {
    name: "Mahjong Memories",
    desc: "Match familiar Mahjong tiles",
    icon: "🀄",
    tone: "mint",
  },
  {
    name: "Word Scramble",
    desc: "Unscramble familiar words against time",
    icon: "🔤",
    tone: "amber",
  },
  {
    name: "Reaction Time",
    desc: "Wait for green, then respond quickly",
    icon: "⚡",
    tone: "mint",
  },
  {
    name: "Photo Memories",
    desc: "Match pictures from your own life story",
    icon: "🖼️",
    tone: "rose",
  },
  {
    name: "Color Recall",
    desc: "Memorise and recreate coloured grid squares",
    icon: "🎨",
    tone: "rose",
  },
  {
    name: "Copy The Drawing",
    desc: "Draw and replicate guided shapes on canvas",
    icon: "✏️",
    tone: "blue",
  },
  {
    name: "Name The Picture",
    desc: "Name the displayed picture using voice or typing",
    icon: "📸",
    tone: "mint",
  },
  {
    name: "Category Challenge",
    desc: "Speak or type items belonging to a category",
    icon: "⏱️",
    tone: "amber",
  },
  {
    name: "Story Recall",
    desc: "Listen to a short story and answer recall questions",
    icon: "📖",
    tone: "rose",
  },
  {
    name: "Describe The Scene",
    desc: "Observe a scene and describe what you notice",
    icon: "🌄",
    tone: "mint",
  },
  {
    name: "Find The Way",
    desc: "Navigate through the maze from start to goal",
    icon: "🧭",
    tone: "blue",
  },
  {
    name: "Music Memory",
    desc: "Listen to soothing chime melodies and repeat the sequence",
    icon: "🎵",
    tone: "mint",
  },
  {
    name: "Face & Name",
    desc: "Memorize friendly faces and match names accurately",
    icon: "👥",
    tone: "rose",
  },
  {
    name: "Spot The Difference",
    desc: "Observe two scenes and find subtle differences",
    icon: "🔍",
    tone: "amber",
  },
  {
    name: "Routine Sequencing",
    desc: "Arrange everyday morning and tea routines in order",
    icon: "📋",
    tone: "blue",
  },
  {
    name: "Emotion Reading",
    desc: "Identify emotional expressions and social cues",
    icon: "💖",
    tone: "rose",
  },
];

const AMNESIA_ACTIVITIES = [
  { name: "Memory Recall", desc: "Inspect and reproduce words or symbols immediately", icon: "🧠", tone: "mint", id: "memory_recall" },
  { name: "Delayed Recall", desc: "Remember items across timed retention intervals", icon: "⏳", tone: "blue", id: "delayed_recall" },
  { name: "Face Recognition", desc: "Identify family members and associate names", icon: "👥", tone: "rose", id: "face_recognition" },
  { name: "Picture Memory", desc: "Recognize visual elements and scene compositions", icon: "🖼️", tone: "amber", id: "picture_memory" },
  { name: "Sequence Memory", desc: "Recall temporal steps in exact order", icon: "🔢", tone: "blue", id: "sequence_memory" },
  { name: "Word Recall", desc: "Learn and retrieve familiar vocabulary lists", icon: "📖", tone: "mint", id: "word_recall" },
  { name: "Object Recognition", desc: "Recognize familiar items and spot distractors", icon: "🔍", tone: "amber", id: "object_recognition" },
  { name: "Location Memory", desc: "Memorize item locations on spatial grids", icon: "📍", tone: "mint", id: "location_memory" },
  { name: "Story Memory", desc: "Listen to narrative details and recall key events", icon: "📚", tone: "blue", id: "story_memory" },
  { name: "Personal Memory", desc: "Reconnect with autobiographical milestone albums", icon: "🌸", tone: "rose", id: "personal_memory" },
];

const ADHD_ACTIVITIES = [
  { name: "Go No-Go", desc: "Tap for green targets; withhold response on red", icon: "⚡", tone: "mint", id: "go_no_go" },
  { name: "Continuous Focus", desc: "Sustain attention over extended intervals", icon: "🎯", tone: "blue", id: "continuous_focus" },
  { name: "Target Hunt", desc: "Locate target shapes among dense visual distractors", icon: "🔍", tone: "amber", id: "target_hunt" },
  { name: "Distractor Challenge", desc: "Filter auditory and visual interference", icon: "🛡️", tone: "rose", id: "distractor_challenge" },
  { name: "Sequence Recall", desc: "Maintain and manipulate sequence order in working memory", icon: "🔢", tone: "blue", id: "sequence_recall" },
  { name: "Rule Switch", desc: "Switch sorting rules smoothly without cognitive lag", icon: "🔀", tone: "mint", id: "rule_switch" },
  { name: "Task Planner", desc: "Organize multi-step priorities under time limits", icon: "📋", tone: "amber", id: "task_planner" },
  { name: "Rapid Match", desc: "Process and match stimuli at high speed", icon: "⏱️", tone: "rose", id: "rapid_match" },
  { name: "Stroop Challenge", desc: "Identify ink color while resisting automatic word reading", icon: "🎨", tone: "mint", id: "stroop_challenge" },
  { name: "Impulse Control", desc: "Inhibit premature actions and stop on red signals", icon: "🛑", tone: "rose", id: "impulse_control" },
];

function getActivitiesForCondition(condition?: ConditionType) {
  if (condition === "amnesia") return AMNESIA_ACTIVITIES;
  if (condition === "adhd") return ADHD_ACTIVITIES;
  return activities;
}

const activityTranslations: Record<string, Record<string, { name: string; desc: string }>> = {
  hi: {
    "Family Recognition": { name: "परिवार पहचान", desc: "अपने परिवार के सदस्यों को पहचानें" },
    "Mahjong Memories": { name: "माहजोंग स्मृति", desc: "एक जैसे माहजोंग टाइल मिलाएँ" },
    "My Day": { name: "मेरा दिन", desc: "दैनिक कामों को सही क्रम में लगाएँ" },
    "Colour Garden": { name: "रंगों का बगीचा", desc: "परिचित क्रम को पूरा करें" },
    "Sequence Steps": { name: "क्रम के कदम", desc: "बढ़ते हुए क्रम को याद करें" },
    "Word Trail": { name: "शब्द यात्रा", desc: "परिचित शब्द पहचानें" },
    "Pattern Recall": { name: "पैटर्न याद करें", desc: "बढ़ते रंग क्रम को दोहराएँ" },
    "Grid Sequence": { name: "ग्रिड क्रम", desc: "चमके हुए खाने सही क्रम में याद करें" },
    "Word Scramble": { name: "शब्द सजाएँ", desc: "समय के भीतर अक्षरों को सही क्रम में लगाएँ" },
    "Reaction Time": { name: "प्रतिक्रिया समय", desc: "हरा होने की प्रतीक्षा करें, फिर तुरंत टैप करें" },
    "Photo Memories": { name: "फोटो यादें", desc: "अपनी जीवन-कहानी की तस्वीरों के जोड़े मिलाएँ" },
    "What Changed?": { name: "क्या बदला?", desc: "बदली हुई तस्वीर पहचानें" },
    "Picture Path": { name: "तस्वीरों का क्रम", desc: "परिचित तस्वीरों का क्रम याद रखें" },
    "Color Recall": { name: "रंग याद रखें", desc: "ग्रिड पर रंगों के स्थान याद रखें और दोहराएँ" },
    "Copy The Drawing": { name: "चित्र बनाएँ", desc: "दिखाए गए आकार को कैनवास पर बनाएँ" },
    "Name The Picture": { name: "चित्र पहचानें", desc: "दिखाई गई वस्तु का नाम बोलें या लिखें" },
    "Category Challenge": { name: "श्रेणी चुनौती", desc: "दी गई श्रेणी से संबंधित शब्द बताएं" },
    "Story Recall": { name: "कहानी याद रखें", desc: "कहानी सुनें और प्रश्नों के उत्तर दें" },
    "Describe The Scene": { name: "दृश्य का वर्णन", desc: "दृश्य देखें और जो दिखे उसे बताएं" },
    "Find The Way": { name: "रास्ता खोजें", desc: "शुरुआत से अंत तक भूलभुलैया पार करें" },
    "Music Memory": { name: "संगीत स्मृति", desc: "शांत धुनों को सुनें और उसी क्रम में दोहराएँ" },
    "Face & Name": { name: "चेहरा और नाम", desc: "चेहरों को पहचानें और सही नाम मिलाएँ" },
    "Spot The Difference": { name: "अंतर पहचानें", desc: "दोनों दृश्यों को देखकर सूक्ष्म अंतर खोजें" },
    "Routine Sequencing": { name: "दिनचर्या क्रम", desc: "दैनिक कार्यों को सही क्रम में लगाएँ" },
    "Emotion Reading": { name: "भाव पहचान", desc: "चेहरे के भावों और भावनाओं को समझें" },
  },
  ta: {
    "Family Recognition": { name: "குடும்ப அங்கீகாரம்", desc: "குடும்ப உறுப்பினர்களை அடையாளம் காணவும்" },
    "Mahjong Memories": { name: "மஹ்ஜோங் நினைவுகள்", desc: "பொருத்தமான டைல்களை இணைக்கவும்" },
    "My Day": { name: "எனது நாள்", desc: "அன்றாடப் பணிகளை வரிசைப்படுத்துங்கள்" },
    "Colour Garden": { name: "வண்ணத் தோட்டம்", desc: "வண்ண வரிசையை முடிக்கவும்" },
    "Sequence Steps": { name: "வரிசைப் படிகள்", desc: "வளரும் வரிசையை நினைவில் கொள்ளுங்கள்" },
    "Word Trail": { name: "சொல் பாதை", desc: "தெரிந்த வார்த்தைகளைக் கண்டறியவும்" },
    "Pattern Recall": { name: "வடிவ நினைவு", desc: "வண்ண அமைப்பை மீண்டும் செய்யவும்" },
    "Grid Sequence": { name: "கட்ட வரிசை", desc: "ஒளிரும் கட்டங்களை நினைவில் வைக்கவும்" },
    "Word Scramble": { name: "சொல் புதிர்கள்", desc: "எழுத்துக்களைச் சரியான வரிசையில் ஒழுங்குபடுத்துங்கள்" },
    "Reaction Time": { name: "எதிர்வினை நேரம்", desc: "பச்சை நிறத்தைக் கண்டதும் உடனே தொடவும்" },
    "Photo Memories": { name: "புகைப்பட நினைவுகள்", desc: "குடும்பப் புகைப்படங்களைப் பொருத்தவும்" },
    "What Changed?": { name: "என்ன மாறியது?", desc: "மாறிய படத்தை அடையாளம் காணவும்" },
    "Picture Path": { name: "படப் பாதை", desc: "படங்களின் வரிசையை நினைவில் வைக்கவும்" },
    "Color Recall": { name: "வண்ண நினைவு", desc: "கட்டங்களில் வண்ணங்களின் நிலைகளை நினைவில் வைக்கவும்" },
    "Copy The Drawing": { name: "வரைபட நகல்", desc: "திரையில் உள்ள வடிவத்தை வரையவும்" },
    "Name The Picture": { name: "படத்திற்குப் பெயரிடு", desc: "காட்டப்படும் பொருளைப் பெயரிடுங்கள்" },
    "Category Challenge": { name: "வகை சவால்", desc: "கொடுக்கப்பட்ட பிரிவின் சொற்களைக் கூறுங்கள்" },
    "Story Recall": { name: "கதை நினைவு", desc: "கதையைக் கேட்டு கேள்விகளுக்குப் பதிலளிக்கவும்" },
    "Describe The Scene": { name: "காட்சியை விவரி", desc: "காட்சியை உற்றுநோக்கி விவரிக்கவும்" },
    "Find The Way": { name: "வழி கண்டறி", desc: "புதிர்வழியில் பாதையைக் கண்டுபிடிக்கவும்" },
    "Music Memory": { name: "இசை நினைவு", desc: "இசை ஒலிகளைக் கேட்டு மீண்டும் செய்யவும்" },
    "Face & Name": { name: "முகம் மற்றும் பெயர்", desc: "முகங்களை நினைவில் வைத்துப் பெயர்களைப் பொருத்தவும்" },
    "Spot The Difference": { name: "வித்தியாசங்களைக் கண்டறி", desc: "இரு காட்சிகளுக்கு இடையே உள்ள வித்தியாசங்களைக் கண்டறியவும்" },
    "Routine Sequencing": { name: "வழக்கமான வரிசை", desc: "தினசரி பணிகளை வரிசைப்படுத்தவும்" },
    "Emotion Reading": { name: "உணர்வு வாசிப்பு", desc: "முகபாவனைகளை அடையாளம் காணவும்" },
  },
  mr: {
    "Family Recognition": { name: "कुटुंब ओळख", desc: "कुटुंबातील सदस्यांना ओळखा" },
    "Mahjong Memories": { name: "माहजोंग आठवणी", desc: "सारख्या फरशा जुळवा" },
    "My Day": { name: "माझा दिवस", desc: "दैनंदिन कामे योग्य क्रमाने लावा" },
    "Colour Garden": { name: "रंगांची बाग", desc: "रंगांचा क्रम पूर्ण करा" },
    "Sequence Steps": { name: "क्रमांची पावले", desc: "वाढणारा क्रम लक्षात ठेवा" },
    "Word Trail": { name: "शब्द वाट", desc: "ओळखीचे शब्द शोधा" },
    "Pattern Recall": { name: "रंग क्रम आठवा", desc: "रंगांची मालिका पुन्हा करा" },
    "Grid Sequence": { name: "ग्रिड क्रम", desc: "उजळलेले चौकोन क्रमाने आठवा" },
    "Word Scramble": { name: "शब्द कोडे", desc: "अक्षरे योग्य क्रमाने जुळवा" },
    "Reaction Time": { name: "प्रतिक्रिया वेळ", desc: "हिरवा रंग दिसताच लगेच टॅप करा" },
    "Photo Memories": { name: "फोटो आठवणी", desc: "जीवनातील फोटोंच्या जोड्या लावा" },
    "What Changed?": { name: "काय बदलले?", desc: "बदलेले चित्र ओळखा" },
    "Picture Path": { name: "चित्रांचा मार्ग", desc: "चित्रांचा क्रम आठवा" },
    "Color Recall": { name: "रंग आठवा", desc: "चौकटीतील रंगांचे स्थान लक्षात ठेवा" },
    "Copy The Drawing": { name: "चित्र काढा", desc: "दाखवलेला आकार कॅनव्हासवर काढा" },
    "Name The Picture": { name: "चित्र ओळखा", desc: "वस्तूचे नाव सांगा किंवा लिहा" },
    "Category Challenge": { name: "वर्ग आव्हान", desc: "संबंधित गटातील शब्द सांगा" },
    "Story Recall": { name: "गोष्ट आठवा", desc: "गोष्ट ऐका आणि प्रश्नांची उत्तरे द्या" },
    "Describe The Scene": { name: "दृश्याचे वर्णन", desc: "दृश्य पाहून त्याचे वर्णन करा" },
    "Find The Way": { name: "मार्ग शोधा", desc: "सुरुवातीपासून शेवटपर्यंत वाट काढा" },
    "Music Memory": { name: "संगीत आठवण", desc: "शांत धून ऐका आणि क्रमाने वाजवा" },
    "Face & Name": { name: "चेहरा आणि नाव", desc: "चेहरे ओळखून योग्य नावे जुळवा" },
    "Spot The Difference": { name: "फरक ओळखा", desc: "दोन चित्रांमधील सूक्ष्म फरक शोधा" },
    "Routine Sequencing": { name: "दिनचर्या क्रम", desc: "दैनंदिन कामे योग्य क्रमाने लावा" },
    "Emotion Reading": { name: "भावना वाचन", desc: "चेहऱ्यावरील भाव ओळखा" },
  },
  as: {
    "Family Recognition":{name:"পৰিয়াল চিনাক্তকৰণ",desc:"চিনাকি পৰিয়ালৰ সদস্যক চিনাক্ত কৰক"},"Mahjong Memories":{name:"মাহজং স্মৃতি",desc:"একে মাহজং টাইল মিলাওক"},"My Day":{name:"মোৰ দিন",desc:"দৈনিক কামবোৰ ক্ৰমত ৰাখক"},"Colour Garden":{name:"ৰঙৰ বাগিচা",desc:"চিনাকি আৰ্হি সম্পূৰ্ণ কৰক"},"Sequence Steps":{name:"ক্ৰমৰ খোজ",desc:"বাঢ়ি অহা ক্ৰম মনত ৰাখক"},"Word Trail":{name:"শব্দৰ পথ",desc:"চিনাকি শব্দ চিনাক্ত কৰক"},"Pattern Recall":{name:"আৰ্হি স্মৰণ",desc:"বাঢ়ি অহা ৰঙৰ ক্ৰম পুনৰাওক"},"Grid Sequence":{name:"গ্ৰিড ক্ৰম",desc:"উজলি উঠা ঘৰবোৰ ক্ৰমত মনত ৰাখক"},"Word Scramble":{name:"শব্দ সজোৱা",desc:"সময়ৰ ভিতৰত আখৰবোৰ সজাওক"},"Reaction Time":{name:"প্ৰতিক্ৰিয়া সময়",desc:"সেউজীয়া হোৱালৈ ৰৈ তৎক্ষণাত টেপ কৰক"}
  },
  bn: {
    "Family Recognition":{name:"পরিবার চেনা",desc:"পরিচিত পরিবারের সদস্যদের চিনুন"},"Mahjong Memories":{name:"মাহজং স্মৃতি",desc:"একই মাহজং টাইল মেলান"},"My Day":{name:"আমার দিন",desc:"দৈনিক কাজগুলো সঠিক ক্রমে সাজান"},"Colour Garden":{name:"রঙের বাগান",desc:"পরিচিত নকশাটি সম্পূর্ণ করুন"},"Sequence Steps":{name:"ক্রমের ধাপ",desc:"বাড়তে থাকা ক্রম মনে রাখুন"},"Word Trail":{name:"শব্দের পথ",desc:"পরিচিত শব্দ খুঁজুন"},"Pattern Recall":{name:"নকশা মনে রাখা",desc:"বাড়তে থাকা রঙের ক্রম পুনরাবৃত্তি করুন"},"Grid Sequence":{name:"গ্রিডের ক্রম",desc:"আলোকিত ঘরগুলোর ক্রম মনে রাখুন"},"Word Scramble":{name:"শব্দ সাজান",desc:"সময়ের মধ্যে অক্ষরগুলো সঠিকভাবে সাজান"},"Reaction Time":{name:"প্রতিক্রিয়ার সময়",desc:"সবুজ হওয়া পর্যন্ত অপেক্ষা করে দ্রুত ট্যাপ করুন"}
  },
  kha: {
    "Family Recognition":{name:"Ithuh ïa ka ïing",desc:"Ithuh ïa kiba ha ka ïing"},"Mahjong Memories":{name:"Mahjong jingkynmaw",desc:"Pynïahap ïa ki Mahjong tile"},"My Day":{name:"Ka sngi jong nga",desc:"Pynbeit ïa ki kam man ka sngi"},"Colour Garden":{name:"Kper rong",desc:"Pyndep ïa ka pattern ba ju tip"},"Sequence Steps":{name:"Ki mawjam ryntih",desc:"Kynmaw ïa ka sequence kaba nang jrong"},"Word Trail":{name:"Lynti kyntien",desc:"Wad ïa ka kyntien ba ju tip"},"Pattern Recall":{name:"Kynmaw pattern",desc:"Pynbud ïa ki rong ryntih"},"Grid Sequence":{name:"Grid ryntih",desc:"Kynmaw ïa ki jaka ba thaba"},"Word Scramble":{name:"Pynbeit kyntien",desc:"Pynbeit ïa ki dak hapoh ka por"},"Reaction Time":{name:"Por jubab",desc:"Ap ïa ka green, nangta tap kloi"}
  },
  mni: {
    "Family Recognition":{name:"ইমুং শকখঙবা",desc:"ইমুংগী শকখঙবা মীওইশিং শকখঙবিয়ু"},"Mahjong Memories":{name:"মাহজং নীংশিংবা",desc:"চান্নবা মাহজং টাইলশিং চান্নহনবিয়ু"},"My Day":{name:"ঐগী নুমিৎ",desc:"নুমিৎসিগী থবকশিং মথং চুম্না শেম্বিয়ু"},"Colour Garden":{name:"মচুগী লৈবাক",desc:"শকখঙবা পেতর্ন লোইশিনবিয়ু"},"Sequence Steps":{name:"মথংগী খোংথাং",desc:"চাওখৎলকপা মথং নীংশিংবিয়ু"},"Word Trail":{name:"ৱাহৈগী লম্বী",desc:"শকখঙবা ৱাহৈ থিবিয়ু"},"Pattern Recall":{name:"পেতর্ন নীংশিংবা",desc:"মচুগী মথং অমুক তৌবিয়ু"},"Grid Sequence":{name:"গ্রিদ মথং",desc:"মঙাল তাবা মফমশিং মথংদা নীংশিংবিয়ু"},"Word Scramble":{name:"ৱাহৈ শেম্বা",desc:"মতমগী মনুংদা ময়েকশিং মথং চুম্না শেম্বিয়ু"},"Reaction Time":{name:"পাউখুমগী মতম",desc:"অশংবা ওইবদা থুনা তেপ তৌবিয়ু"}
  },
  nag: {
    "Family Recognition":{name:"Family ke sinibi",desc:"Nijor family member khan ke sinibi"},"Mahjong Memories":{name:"Mahjong memory",desc:"Ekei Mahjong tile match koribi"},"My Day":{name:"Moi laga din",desc:"Daily kaam khan thik order te sajabi"},"Colour Garden":{name:"Colour garden",desc:"Jana pattern complete koribi"},"Sequence Steps":{name:"Sequence steps",desc:"Bari jai thaka sequence yaad rakhibi"},"Word Trail":{name:"Word trail",desc:"Jana word bisaribi"},"Pattern Recall":{name:"Pattern yaad",desc:"Colour pattern repeat koribi"},"Grid Sequence":{name:"Grid sequence",desc:"Jola grid position khan order te yaad rakhibi"},"Word Scramble":{name:"Word sajabi",desc:"Time bhitor te word thik para sajabi"},"Reaction Time":{name:"Reaction time",desc:"Green hobole wait kori joldi tap koribi"}
  }
};
const pictureGameTranslations: Record<string, Record<string, { name: string; desc: string }>> = {
  as: {
    "Photo Memories": { name: "ফটো স্মৃতি", desc: "নিজৰ জীৱন কাহিনীৰ ফটো মিলাওক" },
    "What Changed?": { name: "কি সলনি হ'ল?", desc: "সলনি হোৱা ছবিখন চিনাক্ত কৰক" },
    "Picture Path": { name: "ছবিৰ ক্ৰম", desc: "চিনাকি ছবিৰ ক্ৰম মনত ৰাখক" },
  },
  bn: {
    "Photo Memories": { name: "ছবির স্মৃতি", desc: "নিজের জীবনকথার ছবি মেলান" },
    "What Changed?": { name: "কী বদলেছে?", desc: "বদলে যাওয়া ছবিটি খুঁজুন" },
    "Picture Path": { name: "ছবির ক্রম", desc: "পরিচিত ছবির ক্রম মনে রাখুন" },
  },
  kha: {
    "Photo Memories": { name: "Ki dur jingkynmaw", desc: "Pynïahap ïa ki dur na ka life story" },
    "What Changed?": { name: "Kaei ba kylla?", desc: "Wad ïa ka dur ba kylla" },
    "Picture Path": { name: "Lynti ki dur", desc: "Kynmaw ïa ki dur ryntih" },
  },
  mni: {
    "Photo Memories": { name: "ফোতো নীংশিংবা", desc: "পুন্সি ৱারীগী ফোতোশিং চান্নহনবিয়ু" },
    "What Changed?": { name: "করি হোংলিবগে?", desc: "হোংলবা ফোতো থিয়ু" },
    "Picture Path": { name: "ফোতোগী মথং", desc: "শকখঙবা ফোতোগী মথং নীংশিংবিয়ু" },
  },
  nag: {
    "Photo Memories": { name: "Photo memory", desc: "Nijor life story laga photo match koribi" },
    "What Changed?": { name: "Ki change hoise?", desc: "Change hua picture bisaribi" },
    "Picture Path": { name: "Picture path", desc: "Jana picture laga order yaad rakhibi" },
  },
};
Object.entries(pictureGameTranslations).forEach(([language, values]) => {
  activityTranslations[language] = { ...(activityTranslations[language] || {}), ...values };
});
const allConditionActivities = [...activities, ...AMNESIA_ACTIVITIES, ...ADHD_ACTIVITIES];
function activityText(name: string, language: string) {
  const base = allConditionActivities.find((activity) => activity.name === name || ('id' in activity && (activity as any).id === name));
  return activityTranslations[language]?.[name] || { name: base?.name || name, desc: base?.desc || "" };
}

const clinicalTermTranslations: Record<string, Record<string, string>> = {
  hi: {
    month: "माह",
    week: "सप्ताह",
    "Low Risk": "कम जोखिम",
    "Moderate Risk": "मध्यम जोखिम",
    "High Risk": "उच्च जोखिम",
    "Improving / Risk Decreasing": "सुधार / जोखिम घट रहा है",
    Stable: "स्थिर",
    "Declining / Risk Increasing": "गिरावट / जोखिम बढ़ रहा है",
    "significant improvement": "महत्वपूर्ण सुधार",
    improved: "सुधार हुआ",
    "slight improvement": "मामूली सुधार",
    "slight decline": "मामूली गिरावट",
    declined: "गिरावट आई",
    stable: "स्थिर",
    "Normal / Minimal Task Impairment (CDR 0 Analog)": "सामान्य / न्यूनतम कार्य दुर्बलता (CDR 0 एनालॉग)",
    "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)": "हल्का संज्ञानात्मक जोखिम (MCI पैटर्न / CDR 0.5 एनालॉग)",
    "Elevated Functional Risk (CDR 1+ Analog)": "बढ़ा हुआ कार्यात्मक जोखिम (CDR 1+ एनालॉग)",
    "Elevated Functional Deficit (CDR 1+ Analog)": "बढ़ा हुआ कार्यात्मक घाटा (CDR 1+ एनालॉग)",
    "High task accuracy with stable response patterns across memory and attention domains.": "स्मृति और एकाग्रता दोनों क्षेत्रों में उच्च सटीकता और स्थिर प्रतिक्रिया।",
    "Moderate task performance with intermittent latency or selective memory retention drop.": "मध्यम कार्य प्रदर्शन, बीच-बीच में विलंब या स्मृति अवधारण में हल्की कमी।",
    "Sustained task challenge observed across memory recall and executive processing exercises.": "स्मृति स्मरण और कार्यकारी प्रसंस्करण अभ्यासों में लगातार कठिनाई देखी गई।",
    "Consistent task response patterns observed across memory and attention exercises.": "स्मृति और एकाग्रता अभ्यासों में सुसंगत प्रतिक्रिया पैटर्न देखे गए।",
    "Baseline: Play your first game to start longitudinal tracking.": "प्रारंभिक आधार: दीर्घकालिक ट्रैकिंग शुरू करने के लिए अपना पहला खेल खेलें।",
    [CLINICAL_DISCLAIMER]: "AI-अनुमानित संज्ञानात्मक जोखिम और प्रदर्शन ट्रैकिंग दीर्घकालिक कार्य प्रदर्शन और मान्य नैदानिक मनोभ्रंश स्टेजिंग सिद्धांतों (OASIS-2/CDR स्केल एनालॉग्स) पर आधारित है। परिवर्तन संज्ञानात्मक कार्यों में कार्यात्मक प्रगति दर्शाते हैं, न कि कोई चिकित्सीय निदान, उपचार या मनोभ्रंश विकृति का जैविक उलटाव।",
    "Level advanced": "स्तर बढ़ाया गया",
    "Level maintained": "स्तर बनाए रखा गया",
    "Level lowered": "स्तर घटाया गया",
    "Consistent accuracy above 80%": "80% से अधिक निरंतर सटीकता",
    "Steady performance, practicing current level": "स्थिर प्रदर्शन, वर्तमान स्तर का अभ्यास जारी",
    "Supportive adjustment to build confidence": "आत्मविश्वास बढ़ाने के लिए सहायक स्तर समायोजन",
  },
  as: {
    month: "মাহ",
    week: "সপ্তাহ",
    "Low Risk": "কম বিপদ",
    "Moderate Risk": "মধ্যম বিপদ",
    "High Risk": "উচ্চ বিপদ",
    "Improving / Risk Decreasing": "উন্নতি / বিপদ কমিছে",
    Stable: "স্থিৰ",
    "Declining / Risk Increasing": "অৱনতি / বিপদ বাঢ়িছে",
    "significant improvement": "উল্লেখযোগ্য উন্নতি",
    improved: "উন্নতি হৈছে",
    "slight improvement": "সামান্য উন্নতি",
    "slight decline": "সামান্য অৱনতি",
    declined: "অৱনতি ঘটিছে",
    stable: "স্থিৰ",
    "Normal / Minimal Task Impairment (CDR 0 Analog)": "স্বাভাৱিক / নূন্যতম কাৰ্য্যগত দুৰ্বলতা (CDR 0 অনুৰূপ)",
    "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)": "মৃদু জ্ঞানীয় বিপদ (MCI আৰ্হি / CDR 0.5 অনুৰূপ)",
    "Elevated Functional Risk (CDR 1+ Analog)": "উচ্চ কাৰ্য্যকৰী বিপদ (CDR 1+ অনুৰূপ)",
    "Elevated Functional Deficit (CDR 1+ Analog)": "উচ্চ কাৰ্য্যকৰী ঘাটি (CDR 1+ অনুৰূপ)",
    "High task accuracy with stable response patterns across memory and attention domains.": "স্মৃতি আৰু মনোযোগ দুয়োটা ক্ষেত্ৰতে উচ্চ নিখুঁততা আৰু স্থিৰ সঁহাৰি।",
    "Moderate task performance with intermittent latency or selective memory retention drop.": "মধ্যম কাৰ্য্যদক্ষতা, মাজে সময়ে পলম বা স্মৃতি হ্ৰাস।",
    "Sustained task challenge observed across memory recall and executive processing exercises.": "স্মৃতি আৰু কাৰ্য্যকৰী প্ৰক্ৰিয়াকৰণত ধাৰাবাহিক প্ৰত্যাহ্বান।",
    "Consistent task response patterns observed across memory and attention exercises.": "স্মৃতি আৰু মনোযোগৰ কাৰ্য্যত স্থিৰ সঁহাৰি দেখা গৈছে।",
    "Baseline: Play your first game to start longitudinal tracking.": "আৰম্ভণিৰ মান: দীৰ্ঘম্যাদী ট্ৰেকিং আৰম্ভ কৰিবলৈ প্ৰথম খেল খেলক।",
    [CLINICAL_DISCLAIMER]: "AI-অনুমিত জ্ঞানীয় বিপদ আৰু প্ৰদৰ্শন ট্ৰেকিং কাৰ্য্যসম্পাদন আৰু ক্লিনিকেল ডিমেনচিয়া পৰ্যায়ৰ নীতি (OASIS-2/CDR স্কেল অনুৰূপ)ৰ ওপৰত ভিত্তি কৰি কৰা হৈছে। পৰিবৰ্তনে কাৰ্য্যগত অগ্ৰগতিহে বুজায়, চিকিৎসা নিদান নহয়।",
    "Level advanced": "স্তৰ বৃদ্ধি কৰা হ’ল",
    "Level maintained": "স্তৰ একে ৰখা হ’ল",
    "Level lowered": "স্তৰ হ্ৰাস কৰা হ’ল",
    "Consistent accuracy above 80%": "৮০%তকৈ অধিক ধাৰাবাহিক নিখুঁততা",
    "Steady performance, practicing current level": "স্থিৰ প্ৰদৰ্শন, বৰ্তমান স্তৰৰ অনুশীলন",
    "Supportive adjustment to build confidence": "আত্মবিশ্বাস গঢ়িবলৈ সহায়ক সমাযোজন",
  },
  bn: {
    month: "মাস",
    week: "সপ্তাহ",
    "Low Risk": "কম ঝুঁকি",
    "Moderate Risk": "মাঝারি ঝুঁকি",
    "High Risk": "উচ্চ ঝুঁকি",
    "Improving / Risk Decreasing": "উন্নতি / ঝুঁকি কমছে",
    Stable: "স্থির",
    "Declining / Risk Increasing": "অবনতি / ঝুঁকি বাড়ছে",
    "significant improvement": "উল্লেখযোগ্য উন্নতি",
    improved: "উন্নতি হয়েছে",
    "slight improvement": "সামান্য উন্নতি",
    "slight decline": "সামান্য অবনতি",
    declined: "অবনতি ঘটেছে",
    stable: "স্থির",
    "Normal / Minimal Task Impairment (CDR 0 Analog)": "স্বাভাবিক / ন্যূনতম কার্যকরী দুর্বলতা (CDR 0 অনুরূপ)",
    "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)": "হালকা জ্ঞানীয় ঝুঁকি (MCI প্যাটার্ন / CDR 0.5 অনুরূপ)",
    "Elevated Functional Risk (CDR 1+ Analog)": "উচ্চ কার্যগত ঝুঁকি (CDR 1+ অনুরূপ)",
    "Elevated Functional Deficit (CDR 1+ Analog)": "উচ্চ কার্যগত ঘাটতি (CDR 1+ অনুরূপ)",
    "High task accuracy with stable response patterns across memory and attention domains.": "স্মৃতি ও মনোযোগ উভয় ক্ষেত্রেই উচ্চ নির্ভুলতা এবং স্থির প্রতিক্রিয়া।",
    "Moderate task performance with intermittent latency or selective memory retention drop.": "মাঝারি কার্যদক্ষতা, মাঝে মাঝে বিলম্ব বা স্মৃতি ধারণে ঘাটতি।",
    "Sustained task challenge observed across memory recall and executive processing exercises.": "স্মৃতি স্মরণ ও কার্যনির্বাহী প্রক্রিয়ায় ধারাবাহিক চ্যালেঞ্জ।",
    "Consistent task response patterns observed across memory and attention exercises.": "স্মৃতি ও মনোযোগ অনুশীলনে সামঞ্জস্যপূর্ণ প্রতিক্রিয়া দেখা গেছে।",
    "Baseline: Play your first game to start longitudinal tracking.": "প্রাথমিক মান: দীর্ঘমেয়াদী ট্র্যাকিং শুরু করতে আপনার প্রথম খেলা খেলুন।",
    [CLINICAL_DISCLAIMER]: "AI-ভিত্তিক জ্ঞানীয় ঝুঁকি ও কর্মক্ষমতা ট্র্যাকিং দীর্ঘমেয়াদী কার্যক্ষমতা এবং ক্লিনিকাল ডিমেনশিয়া স্টেজিং নীতির (OASIS-2/CDR স্কেল অনুরূপ) ওপর প্রতিষ্ঠিত। পরিবর্তনগুলি কার্যকরী অগ্রগতি নির্দেশ করে, কোনো চিকিৎসা নির্ণয় বা রোগ নিরাময় নয়।",
    "Level advanced": "স্তর বাড়ানো হয়েছে",
    "Level maintained": "স্তর অপরিবর্তিত রাখা হয়েছে",
    "Level lowered": "স্তর কমানো হয়েছে",
    "Consistent accuracy above 80%": "৮০%-এর বেশি ধারাবাহিক নির্ভুলতা",
    "Steady performance, practicing current level": "স্থিতিশীল পারফরম্যান্স, বর্তমান স্তরের অনুশীলন",
    "Supportive adjustment to build confidence": "আত্মবিশ্বাস বাড়াতে সহায়ক স্তর বিন্যাস",
  },
  kha: {
    month: "Bnai",
    week: "Taiew",
    "Low Risk": "Jingshngain",
    "Moderate Risk": "Pdeng ka jingma",
    "High Risk": "Jingma kaba heh",
    "Improving / Risk Decreasing": "Nang bha / Duna jingma",
    Stable: "Neh kumjuh",
    "Declining / Risk Increasing": "Nang hiar / Khraw jingma",
    "significant improvement": "bha shibun",
    improved: "la nang bha",
    "slight improvement": "bha khyndiat",
    "slight decline": "hiar khyndiat",
    declined: "la hiar",
    stable: "skhem",
    "Normal / Minimal Task Impairment (CDR 0 Analog)": "Bha / Duna jingthut (CDR 0)",
    "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)": "Khyndiat ka jingthut jingmut (CDR 0.5)",
    "Elevated Functional Risk (CDR 1+ Analog)": "Jingma kaba heh ha ka treikam (CDR 1+)",
    "Elevated Functional Deficit (CDR 1+ Analog)": "Jingma kaba heh ha ka treikam (CDR 1+)",
    "High task accuracy with stable response patterns across memory and attention domains.": "Bha ka jingtrei ha ka kynmaw bad phikir.",
    "Moderate task performance with intermittent latency or selective memory retention drop.": "Pdeng ka jingtrei, don por ba suki ka jingmut.",
    "Sustained task challenge observed across memory recall and executive processing exercises.": "Don jingeh kaba neh ha ka jingkynmaw.",
    "Consistent task response patterns observed across memory and attention exercises.": "Ka jingtrei kaba neh ha ki jingïalehkai.",
    "Baseline: Play your first game to start longitudinal tracking.": "Sdang: Lehkai ka game ba nyngkong ban sdang tracking.",
    [CLINICAL_DISCLAIMER]: "AI-estimated cognitive risk tracking ka pynshong nongrim ha ki clinical staging (OASIS-2/CDR scale). Kane kam dei ka medical diagnosis.",
    "Level advanced": "Level la kiew",
    "Level maintained": "Level neh kumjuh",
    "Level lowered": "Level la hiar",
    "Consistent accuracy above 80%": "Accuracy palat 80%",
    "Steady performance, practicing current level": "Jingtrei kaba neh, practice ïa kane ka level",
    "Supportive adjustment to build confidence": "Jingpynbeit ban tei jingshaniah",
  },
  mni: {
    month: "থা",
    week: "চয়োল",
    "Low Risk": "অচম্বা রিস্ক",
    "Moderate Risk": "ময়ায় ওইবা রিস্ক",
    "High Risk": "য়াম্না ৱাংবা রিস্ক",
    "Improving / Risk Decreasing": "ফগৎলকপা / রিস্ক হন্থরকপা",
    Stable: "লেপ্পা",
    "Declining / Risk Increasing": "হন্থরকপা / রিস্ক হেনগৎলকপা",
    "significant improvement": "য়াম্না ফগৎলকপা",
    improved: "ফগৎলে",
    "slight improvement": "খরা ফগৎলকপা",
    "slight decline": "খরা হন্থরকপা",
    declined: "হন্থরে",
    stable: "লেপ্পা",
    "Normal / Minimal Task Impairment (CDR 0 Analog)": "নরমাল / অপীকপা থবক খঙবা (CDR 0 এনালগ)",
    "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)": "তপ্না খঙবা রিস্ক (MCI পেতর্ন / CDR 0.5 এনালগ)",
    "Elevated Functional Risk (CDR 1+ Analog)": "থবক্তা ৱাবা রিস্ক (CDR 1+ এনালগ)",
    "Elevated Functional Deficit (CDR 1+ Analog)": "থবক্তা ৱাবা রিস্ক (CDR 1+ এনালগ)",
    "High task accuracy with stable response patterns across memory and attention domains.": "নীংশিংবা অমসুং মিৎয়েংদা য়াম্না চপ চাবা রেসপন্স।",
    "Moderate task performance with intermittent latency or selective memory retention drop.": "ময়ায় ওইবা পারফোরমেন্স, মতম খরা লেট তৌবা।",
    "Sustained task challenge observed across memory recall and executive processing exercises.": "নীংশিংবা অমসুং থবক তৌবদা লেপ্পা নাইনা খুদোংচাদবা উবা ফংই।",
    "Consistent task response patterns observed across memory and attention exercises.": "নীংশিংবা অমসুং মিৎয়েংগী এক্সরসাইজদা চান্নবা পেতর্ন উবা ফংলে।",
    "Baseline: Play your first game to start longitudinal tracking.": "অহানবা বেসলাইন: খোংচৎ ত্রেক তৌনবা অহানবা গেম শানবিয়ু।",
    [CLINICAL_DISCLAIMER]: "AI-না খল্লবা কগনিটিভ রিস্ক অসি ক্লিনিকেল দিমেঞ্চিয়া স্তেজিং (OASIS-2/CDR স্কেল)গী মতুং ইন্না শেম্বনি। অসি দোক্তরগী দাইগ্নোসিস নত্তে।",
    "Level advanced": "লেভেল হেনগৎলে",
    "Level maintained": "লেভেল লেপ্পা",
    "Level lowered": "লেভেল হন্থরে",
    "Consistent accuracy above 80%": "৮০% হেন্না এক্যুরেসি",
    "Steady performance, practicing current level": "লেপ্পা পারফোরমেন্স, হৌজিক্কী লেভেল শানবা",
    "Supportive adjustment to build confidence": "কনফিডেন্স হেনগৎনবা মতেং",
  },
  nag: {
    month: "Month",
    week: "Hafta",
    "Low Risk": "Kom risk",
    "Moderate Risk": "Misa-misi risk",
    "High Risk": "Dangor risk",
    "Improving / Risk Decreasing": "Improve hoi ase / Risk komise",
    Stable: "Steady ase",
    "Declining / Risk Increasing": "Komti hoi ase / Risk bishi hoi ase",
    "significant improvement": "bisi bhal improvement",
    improved: "improve hoise",
    "slight improvement": "olop improvement",
    "slight decline": "olop drop",
    declined: "drop hoise",
    stable: "steady",
    "Normal / Minimal Task Impairment (CDR 0 Analog)": "Normal / Olop deficit (CDR 0 Analog)",
    "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)": "Olop memory risk (MCI Pattern / CDR 0.5 Analog)",
    "Elevated Functional Risk (CDR 1+ Analog)": "Functional risk bishi (CDR 1+ Analog)",
    "Elevated Functional Deficit (CDR 1+ Analog)": "Functional deficit bishi (CDR 1+ Analog)",
    "High task accuracy with stable response patterns across memory and attention domains.": "Memory aru attention te bhal performance aru steady response.",
    "Moderate task performance with intermittent latency or selective memory retention drop.": "Misa-misi performance, keti-keti late response aru memory drop.",
    "Sustained task challenge observed across memory recall and executive processing exercises.": "Memory aru executive processing te sustained challenge dikhise.",
    "Consistent task response patterns observed across memory and attention exercises.": "Memory aru attention exercise te consistent response pattern dikhise.",
    "Baseline: Play your first game to start longitudinal tracking.": "Baseline: Longitudinal tracking start koribole prothom game khelibi.",
    [CLINICAL_DISCLAIMER]: "AI cognitive risk tracking OASIS-2 aru CDR clinical scale hisab banai ase. Eitu functional progress he dikhai, medical diagnosis nohoi.",
    "Level advanced": "Level bishi hoise",
    "Level maintained": "Level steady ase",
    "Level lowered": "Level drop hoise",
    "Consistent accuracy above 80%": "Accuracy 80% pora bishi",
    "Steady performance, practicing current level": "Steady performance, eitu level practice koribi",
    "Supportive adjustment to build confidence": "Confidence banabole supportive adjustment",
  },
};

function translateClinicalRisk(text: string | null | undefined, language: string = "en"): string {
  if (!text) return "";
  if (language === "en") return text;
  const dict = clinicalTermTranslations[language];
  if (!dict) return text;

  if (dict[text]) return dict[text];

  const periodMatch = text.match(/^(Month|Week)\s+(\d+)$/i);
  if (periodMatch) {
    const unit = periodMatch[1].toLowerCase() === "month" ? (dict.month || "Month") : (dict.week || "Week");
    return `${unit} ${periodMatch[2]}`;
  }

  const trendMatch = text.match(/^(Month|Week)\s+(\d+)\s+→\s+(Low Risk|Moderate Risk|High Risk)(?:\s+\(([^)]+)\))?$/i);
  if (trendMatch) {
    const unit = trendMatch[1].toLowerCase() === "month" ? (dict.month || "Month") : (dict.week || "Week");
    const num = trendMatch[2];
    const risk = dict[trendMatch[3]] || trendMatch[3];
    const qualifier = trendMatch[4];
    if (qualifier) {
      const transQualifier = dict[qualifier] || qualifier;
      return `${unit} ${num} → ${risk} (${transQualifier})`;
    }
    return `${unit} ${num} → ${risk}`;
  }

  return text;
}

export interface ConditionTerminology {
  condition: ConditionType;
  conditionName: string;
  badgeIcon: string;
  badgeLabel: string;
  patientRole: string;
  caregiverRole: string;
  doctorRole: string;
  doctorPortal: string;
  doctorCodeLabel: string;
  doctorCodeShareHelp: string;
  doctorAppointments: string;
  careTeam: string;
  connectDoctor: string;
  domainPerformance: string;
  analysisTitle: string;
  regionLabel: string;
  clinicalWorkspace: string;
  clinicalRiskIntro: string;
}

export function getConditionTerminology(condition: ConditionType = "dementia"): ConditionTerminology {
  if (condition === "adhd") {
    return {
      condition: "adhd",
      conditionName: "ADHD",
      badgeIcon: "⚡",
      badgeLabel: "ADHD Pathway",
      patientRole: "ADHD Patient",
      caregiverRole: "ADHD Caregiver",
      doctorRole: "ADHD Specialist",
      doctorPortal: "ADHD Specialist Portal",
      doctorCodeLabel: "Specialist connection code",
      doctorCodeShareHelp: "Share only with a patient’s caregiver",
      doctorAppointments: "Specialist & sessions",
      careTeam: "ADHD Care Team",
      connectDoctor: "Connect with specialist",
      domainPerformance: "Attention & Executive Performance",
      analysisTitle: "ADHD Analysis",
      regionLabel: "ADHD Focus & Executive Space",
      clinicalWorkspace: "ADHD Specialist Workspace",
      clinicalRiskIntro: "AI-driven interval attention, impulse control, and executive function trajectory analysis.",
    };
  }

  if (condition === "amnesia") {
    return {
      condition: "amnesia",
      conditionName: "Amnesia",
      badgeIcon: "🧠",
      badgeLabel: "Amnesia Pathway",
      patientRole: "Amnesia Patient",
      caregiverRole: "Amnesia Caregiver",
      doctorRole: "Amnesia Doctor",
      doctorPortal: "Amnesia Doctor Portal",
      doctorCodeLabel: "Doctor connection code",
      doctorCodeShareHelp: "Share only with a patient’s caregiver",
      doctorAppointments: "Amnesia Doctor & appointments",
      careTeam: "Memory Care Team",
      connectDoctor: "Connect with memory doctor",
      domainPerformance: "Memory & Recall Performance",
      analysisTitle: "Amnesia Analysis",
      regionLabel: "Amnesia Recall Space",
      clinicalWorkspace: "Memory Clinical Workspace",
      clinicalRiskIntro: "AI-driven interval memory retention and recall trajectory analysis.",
    };
  }

  return {
    condition: "dementia",
    conditionName: "Dementia",
    badgeIcon: "🧠",
    badgeLabel: "Dementia Pathway",
    patientRole: "Dementia Patient",
    caregiverRole: "Dementia Caregiver",
    doctorRole: "Doctor",
    doctorPortal: "Doctor Portal",
    doctorCodeLabel: "Doctor connection code",
    doctorCodeShareHelp: "Share only with a patient’s caregiver",
    doctorAppointments: "Doctor & appointments",
    careTeam: "Care team",
    connectDoctor: "Connect a doctor",
    domainPerformance: "Memory Performance",
    analysisTitle: "Dementia Analysis",
    regionLabel: "Dementia Care Space",
    clinicalWorkspace: "Clinical workspace",
    clinicalRiskIntro: "AI-driven interval risk classification grounded in OASIS-2 longitudinal dementia benchmarks and CDR staging analogs.",
  };
}

export default function NeuroviaApp({
  protectedMode = false,
  initialCondition,
  initialRole,
  userName,
  userEmail,
}: {
  protectedMode?: boolean;
  initialCondition?: ConditionType;
  initialRole?: RoleType;
  userName?: string;
  userEmail?: string;
}) {
  const [accessToken, setAccessToken] = useState(""),
    [authReady, setAuthReady] = useState(true);
  const [state, setState] = useState<State>(() =>
    createDefaultState(userName, userEmail, initialRole, initialCondition)
  );
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");
  const loadingRef = useRef(false);
  const inFlightPostsRef = useRef(new Map<string, Promise<Record<string, unknown>>>());
  const [condition, setCondition] = useState<ConditionType>(initialCondition || "dementia");
  const [role, setRole] = useState<"patient" | "caregiver" | "doctor">(
    initialRole === "specialist" || initialRole === "doctor"
      ? "doctor"
      : initialRole === "caregiver"
        ? "caregiver"
        : "patient"
  );
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const emailKey = userEmail || localStorage.getItem("neurovia_user_email") || "current";
      const cached = localStorage.getItem(`neurovia_state_cache_${emailKey}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.profile) {
          setState(parsed);
        }
      }
    } catch {}
  }, [userEmail]);

  useEffect(() => {
    if (userName && userName !== "User") {
      setState((prev) => {
        if (!prev || prev.profile.display_name === "User" || !prev.profile.display_name) {
          return {
            ...prev,
            profile: { ...prev.profile, display_name: userName },
            patient: prev.patient ? { ...prev.patient, display_name: userName } : null,
          };
        }
        return prev;
      });
    }
  }, [userName]);

  useEffect(() => {
    if (initialCondition) setCondition(initialCondition);
    if (initialRole) {
      setRole(
        initialRole === "specialist" || initialRole === "doctor"
          ? "doctor"
          : initialRole === "caregiver"
            ? "caregiver"
            : "patient"
      );
    }
  }, [initialCondition, initialRole]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setSwitcherOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSwitchConditionAndRole = (newCondition: ConditionType, newRole: "patient" | "caregiver" | "doctor" | "specialist") => {
    const mappedRole = newRole === "specialist" ? "doctor" : newRole;
    setCondition(newCondition);
    setRole(mappedRole);
    setSwitcherOpen(false);
    try {
      localStorage.setItem("neurovia_condition", newCondition);
      localStorage.setItem("neurovia_role", newRole);
      const search = new URLSearchParams(window.location.search);
      search.set("condition", newCondition);
      search.set("role", newRole);
      if (mappedRole === "doctor") {
        search.set("portal", "doctor");
      } else {
        search.delete("portal");
      }
      window.history.replaceState(null, "", `${window.location.pathname}?${search.toString()}`);
    } catch {}
  };

  const term = getConditionTerminology(condition);
  const [language, setLanguage] = useState("en"),
    [setup, setSetup] = useState(false),
    [consent, setConsent] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false),
    [linkOpen, setLinkOpen] = useState(false),
    [profileOpen, setProfileOpen] = useState(false),
    [game, setGame] = useState<string | null>(null),
    [toolkitOpen, setToolkitOpen] = useState(false),
    [toolkitTab, setToolkitTab] = useState<CareToolkitTab>("memories");
  const [dashboardView, setDashboardView] = useState<DashboardView>("overview");
  const [pendingReminderIds, setPendingReminderIds] = useState<Set<number>>(() => new Set());
  const [emergencySending, setEmergencySending] = useState(false);
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const t = copy[language] || copy.en;
  useEffect(() => {
    const root = document.documentElement;
    const updateVisibleViewport = () => {
      const view = window.visualViewport;
      const isMobileDevice =
        /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
        navigator.maxTouchPoints > 0 ||
        window.screen.width <= 820 ||
        (view?.width || window.innerWidth) <= 820;
      root.dataset.mobileDevice = isMobileDevice ? "true" : "false";
      root.style.setProperty("--app-vw", `${view?.width || window.innerWidth}px`);
      root.style.setProperty("--app-vh", `${view?.height || window.innerHeight}px`);
      root.style.setProperty("--app-vx", `${view?.offsetLeft || 0}px`);
      root.style.setProperty("--app-vy", `${view?.offsetTop || 0}px`);
    };
    updateVisibleViewport();
    initializeNativeMobileUI();
    window.addEventListener("resize", updateVisibleViewport);
    window.visualViewport?.addEventListener("resize", updateVisibleViewport);
    window.visualViewport?.addEventListener("scroll", updateVisibleViewport);
    return () => {
      window.removeEventListener("resize", updateVisibleViewport);
      window.visualViewport?.removeEventListener("resize", updateVisibleViewport);
      window.visualViewport?.removeEventListener("scroll", updateVisibleViewport);
      delete root.dataset.mobileDevice;
    };
  }, []);
  const load = async (token?: string) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setSyncing(true);
    setError("");
    try {
      let activeToken =
        typeof token === "string" && token ? token : accessToken;
      if (!activeToken) return;
        let r = await fetch(`/api/state?condition=${encodeURIComponent(condition)}`, {
        cache: "no-store",
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (r.status === 401) {
        const { data, error: refreshError } =
          await supabase.auth.refreshSession();
        if (refreshError || !data.session) return;
        activeToken = data.session.access_token;
        setAccessToken(activeToken);
        r = await fetch(`/api/state?condition=${encodeURIComponent(condition)}`, {
          cache: "no-store",
          headers: { Authorization: `Bearer ${activeToken}` },
        });
      }
      if (!r.ok) return;
      const data = await r.json();
      setState(data);
      try {
        const emailKey = data.profile?.email || userEmail || "current";
        localStorage.setItem(`neurovia_state_cache_${emailKey}`, JSON.stringify(data));
      } catch {}
      setLanguage(data.profile.preferred_language || "en");
      const doctorPortal = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("portal") === "doctor";
      const urlRole = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("role") : null;
      const initialEffectiveRole = (urlRole === "doctor" || urlRole === "specialist" || doctorPortal) ? "doctor" : urlRole === "caregiver" ? "caregiver" : (data.profile.role || "patient");
      setRole((currentRole) => (urlRole ? initialEffectiveRole : (!data.profile.consent_accepted && doctorPortal ? "doctor" : (currentRole || data.profile.role))));
      setSetup(!data.profile.consent_accepted);
    } catch (e) {
      console.warn("Background care space sync:", e);
    } finally {
      loadingRef.current = false;
      setLoading(false);
      setSyncing(false);
    }
  };
  useEffect(() => {
    if (!protectedMode) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const session = data?.session;
      if (session) {
        setAccessToken(session.access_token);
        if (protectedMode) load(session.access_token);
      } else if (protectedMode) {
        const storedEmail = typeof window !== "undefined" ? localStorage.getItem("neurovia_user_email") : null;
        if (storedEmail || userEmail) {
          if (protectedMode) load("");
        } else {
          window.location.replace("/auth");
        }
      }
      setAuthReady(true);
    }).catch(() => {
      if (!active) return;
      const storedEmail = typeof window !== "undefined" ? localStorage.getItem("neurovia_user_email") : null;
      if (storedEmail || userEmail) {
        if (protectedMode) load("");
      } else if (protectedMode) {
        window.location.replace("/auth");
      }
      setAuthReady(true);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session) {
        setAccessToken(session.access_token);
      } else if (protectedMode) {
        const storedEmail = typeof window !== "undefined" ? localStorage.getItem("neurovia_user_email") : null;
        if (!storedEmail && !userEmail) {
          window.location.replace("/auth");
        }
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [protectedMode, userEmail]);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  const post = useCallback((body: Record<string, unknown>) => {
    const requestKey = JSON.stringify(body);
    const existingRequest = inFlightPostsRef.current.get(requestKey);
    if (existingRequest) return existingRequest;

    const request = (async () => {
      const r = await fetch("/api/state", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
          Authorization: `Bearer ${accessToken}`,
        },
        body: requestKey,
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Could not save");
      return data as Record<string, unknown>;
    })().finally(() => {
      inFlightPostsRef.current.delete(requestKey);
    });

    inFlightPostsRef.current.set(requestKey, request);
    return request;
  }, [accessToken]);
  const saveSetup = async () => {
    if (!consent) return;
    await post({ action: "profile", role, language, consent: true });
    setSetup(false);
    await load();
  };
  const greeting = useMemo(() => {
    const h = new Date().getHours();
    return h < 12 ? t.goodMorning : h < 18 ? t.goodAfternoon : t.goodEvening;
  }, [t]);
  const date = new Intl.DateTimeFormat(languageLocales[language] || "en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  const speak = () => {
    const pageSpeech = dashboardView === "progress"
      ? `${t.cognitiveProgress}. ${t.progressIntro}`
      : dashboardView === "reminders"
        ? `${t.remindersPlan}. ${t.remindersIntro}`
        : dashboardView === "games"
          ? `${t.adaptiveGames}. ${t.gamesIntro}`
          : `${t.hello}. ${t.subtitle}. ${t.whatDo}. ${t.viewProgress}. ${t.openReminders}. ${t.playGame}.`;
    void getSpeechSynthesizer().speak(`${greeting}. ${pageSpeech}`, {
      locale: languageLocales[language] || "en-IN",
      rate: 0.9,
    });
  };

  if (!protectedMode)
    return <Landing t={t} language={language} setLanguage={setLanguage} />;
  if (!authReady && !state)
    return (
      <div className="loading">
        <div className="pulse-logo">
          <Brain />
        </div>
        <p>Opening Neurovia…</p>
      </div>
    );
  if (loading && !state)
    return (
      <div className="loading">
        <div className="pulse-logo">
          <Brain />
        </div>
        <p>Opening your private care space…</p>
      </div>
    );
  if (error && !state)
    return (
      <div className="loading">
        <ShieldCheck />
        <h1>We couldn’t open Neurovia</h1>
        <p>{error}</p>
        <button className="primary" onClick={() => load()}>
          Try again
        </button>
        <button
          className="text-link"
          onClick={async () => {
            await supabase.auth.signOut();
            window.location.replace("/auth");
          }}
        >
          Sign in again
        </button>
      </div>
    );
  if (!state) return null;
  const activeRole = role || state.profile.role;
  const isCaregiver = activeRole === "caregiver",
    isDoctor = activeRole === "doctor",
    patientName =
      state.patient?.display_name?.split(" ")[0] || (condition === "adhd" ? "Alex" : "your loved one");
  const completed = state.reminders.filter((r) => r.completed).length,
    adherence = state.reminders.length
      ? Math.round((completed / state.reminders.length) * 100)
      : 0;
  const avg = state.sessions.length
    ? Math.round(
        state.sessions.reduce((a, s) => a + s.score, 0) / state.sessions.length,
      )
    : 0;
  const toggleReminder = (id: number) => {
    if (pendingReminderIds.has(id)) return;
    const previous = state;
    setPendingReminderIds((current) => new Set(current).add(id));
    setState({
      ...state,
      reminders: state.reminders.map((reminder) =>
        reminder.id === id
          ? { ...reminder, completed: reminder.completed ? 0 : 1 }
          : reminder,
      ),
    });
    void post({ action: "reminder:toggle", id })
      .catch(() => {
        setState(previous);
        setError("The reminder could not be saved. Please try again.");
      })
      .finally(() => {
        setPendingReminderIds((current) => {
          const next = new Set(current);
          next.delete(id);
          return next;
        });
      });
  };
  const sendEmergency = () => {
    triggerHaptic("heavy");
    setSosModalOpen(true);
  };
  const voicePageSummary = dashboardView === "progress"
    ? `Cognitive progress. Current score ${state.cognitive.score} out of 100. Cognitive level ${state.cognitive.level} of 50. ${state.cognitive.rating || "Performance is being tracked"}. Recent model decisions and progress history are available on this page.`
    : dashboardView === "reminders"
      ? `Reminders. ${state.reminders.filter((item) => !item.completed).length} upcoming and ${completed} completed reminders. You can say add reminder.`
      : dashboardView === "games"
        ? `Cognitive games. ${Object.keys(state.gameLevels || {}).length || 10} activities track adaptive difficulty. ${state.ai?.recommendation?.activity ? `The recommended game is ${state.ai.recommendation.activity}.` : "Choose an available game."}`
        : dashboardView === "care-team"
          ? "Doctor and appointments. Review the connected doctor, upcoming appointments, and available call options."
          : dashboardView === "safety"
            ? `Safety zone. ${state.safetyZone?.enabled ? `The ${state.safetyZone.label} boundary is active.` : "No active safety boundary is configured."}`
            : `Neurovia home. Hello ${state.profile.display_name.split(" ")[0]}. Current cognitive score ${state.cognitive.score} out of 100 and level ${state.cognitive.level} of 50. You can open progress, reminders, games, memories, care team, or safety.`;
  const voiceResultsSummary = `Your current cognitive score is ${state.cognitive.score} out of 100, at level ${state.cognitive.level} of 50. ${state.cognitive.rating ? `Performance is ${state.cognitive.rating}.` : "A baseline is being built."} ${state.cognitive.trend > 0 ? `The recent trend improved by ${state.cognitive.trend} points.` : state.cognitive.trend < 0 ? `The recent trend decreased by ${Math.abs(state.cognitive.trend)} points. A gentler session may help.` : "The recent trend is steady."} This is supportive tracking and not a medical diagnosis.`;
  const goToView = (view: DashboardView, message: string) => () => {
    setDashboardView(view);
    window.setTimeout(() => {
      const heading = document.querySelector("main h1") as HTMLElement | null;
      if (!heading) return;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
    return { message };
  };
  const openToolkit = (tab: CareToolkitTab, message: string) => () => {
    setToolkitTab(tab);
    setToolkitOpen(true);
    return { message };
  };
  const voiceConversation = async (question: string) => {
    const response = await fetch("/api/assistant", {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "content-type": "application/json" },
      body: JSON.stringify({ question, language }),
    });
    const data = await response.json() as { answer?: string; error?: string };
    if (!response.ok || !data.answer) throw new Error(data.error || "Assistant unavailable");
    return { message: data.answer };
  };
  const voiceActions: VoiceActionMap = {
    GO_HOME: goToView("overview", "Opening home."),
    OPEN_DASHBOARD: goToView("overview", "Opening dashboard."),
    GO_BACK: () => {
      if (profileOpen) setProfileOpen(false);
      else if (toolkitOpen) setToolkitOpen(false);
      else if (reminderOpen) setReminderOpen(false);
      else if (game) setGame(null);
      else if (dashboardView !== "overview") setDashboardView("overview");
      else window.history.back();
      return { message: "Going back." };
    },
    OPEN_ANALYSIS: goToView("progress", "Opening cognitive analysis."),
    OPEN_RESULTS: goToView("progress", "Opening your results."),
    SHOW_RESULTS: goToView("progress", "Showing your current results."),
    SHOW_PREVIOUS_RESULTS: goToView("progress", "Showing previous analysis and model decisions."),
    OPEN_PROFILE: () => { setProfileOpen(true); return { message: isDoctor ? "Opening doctor profile." : "Opening patient information." }; },
    OPEN_REMINDERS: goToView("reminders", "Opening reminders."),
    OPEN_GAMES: goToView("games", "Opening cognitive games."),
    OPEN_CARE_TEAM: goToView("care-team", "Opening doctors and appointments."),
    OPEN_SAFETY: goToView("safety", "Opening the safety zone."),
    LOGOUT: async () => { await supabase.auth.signOut(); window.location.replace("/"); return { message: "Signing out." }; },
    ...(isDoctor ? {} : {
      ADD_REMINDER: () => { setReminderOpen(true); return { message: "Opening the add reminder form." }; },
    }),
    ...(!isDoctor && !isCaregiver ? {
      OPEN_MEMORIES: openToolkit("memories", "Opening your photos and memories."),
      OPEN_VOICE_MEMORIES: openToolkit("voice", "Opening your voice recordings."),
      OPEN_FAMILY: openToolkit("family", "Opening your family tree."),
      OPEN_PERSONAL_ASSISTANT: openToolkit("assistant", "Opening your personal assistant."),
      OPEN_MEMORY_PRIVACY: openToolkit("privacy", "Opening memory privacy controls."),
      UPLOAD_FILE: openToolkit("memories", "Opening private memories. Choose a photo to upload."),
      SEND_EMERGENCY: () => { setSosModalOpen(true); return { message: "Opening Emergency SOS screen now." }; },
      START_ANALYSIS: () => { setDashboardView("games"); return { message: "Neurovia updates cognitive analysis after a game. Opening games so you can begin an assessment." }; },
      ...(state.ai?.recommendation?.activity ? {
        START_RECOMMENDED_GAME: () => { setGame(state.ai!.recommendation.activity); return { message: `Starting ${state.ai!.recommendation.activity}.` }; },
      } : {}),
    } : {}),
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-menu">
          <button
            className="menu-button"
            onClick={() => setProfileOpen(true)}
            aria-label={isDoctor ? "Open doctor profile" : "Open patient information"}
            aria-expanded={profileOpen}
          >
            <Menu />
          </button>
          <Brand />
          <div className="condition-switcher-wrap" ref={switcherRef}>
            <button
              type="button"
              onClick={() => setSwitcherOpen(!switcherOpen)}
              className="condition-pill"
              aria-expanded={switcherOpen}
              aria-label="Switch condition and role"
            >
              <span className="condition-pill-icon">{term.badgeIcon}</span>
              <span className="condition-pill-label">
                <strong>{term.badgeLabel}</strong> &bull; {isDoctor ? term.doctorRole : isCaregiver ? term.caregiverRole : term.patientRole}
              </span>
              <ChevronDown className="w-3.5 h-3.5 opacity-60" />
            </button>

            {switcherOpen && (
              <div className="condition-dropdown">
                <div className="condition-dropdown-header">
                  Switch Condition &amp; Role
                </div>

                {/* Dementia */}
                <div className="condition-group">
                  <div className="condition-group-title text-amber-900">
                    <span>🧠</span> Dementia
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSwitchConditionAndRole("dementia", "patient")}
                    className={`condition-group-item ${condition === "dementia" && activeRole === "patient" ? "active" : ""}`}
                  >
                    Dementia Patient
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchConditionAndRole("dementia", "caregiver")}
                    className={`condition-group-item ${condition === "dementia" && activeRole === "caregiver" ? "active" : ""}`}
                  >
                    Dementia Caregiver
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchConditionAndRole("dementia", "doctor")}
                    className={`condition-group-item ${condition === "dementia" && activeRole === "doctor" ? "active" : ""}`}
                  >
                    Doctor Dashboard
                  </button>
                </div>

                {/* Amnesia */}
                <div className="condition-group">
                  <div className="condition-group-title text-emerald-900">
                    <span>🧠</span> Amnesia
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSwitchConditionAndRole("amnesia", "patient")}
                    className={`condition-group-item ${condition === "amnesia" && activeRole === "patient" ? "active" : ""}`}
                  >
                    Amnesia Patient
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchConditionAndRole("amnesia", "caregiver")}
                    className={`condition-group-item ${condition === "amnesia" && activeRole === "caregiver" ? "active" : ""}`}
                  >
                    Amnesia Caregiver
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchConditionAndRole("amnesia", "doctor")}
                    className={`condition-group-item ${condition === "amnesia" && activeRole === "doctor" ? "active" : ""}`}
                  >
                    Amnesia Doctor
                  </button>
                </div>

                {/* ADHD */}
                <div className="condition-group">
                  <div className="condition-group-title text-indigo-900">
                    <span>⚡</span> ADHD
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSwitchConditionAndRole("adhd", "patient")}
                    className={`condition-group-item ${condition === "adhd" && activeRole === "patient" ? "active" : ""}`}
                  >
                    ADHD Patient
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchConditionAndRole("adhd", "caregiver")}
                    className={`condition-group-item ${condition === "adhd" && activeRole === "caregiver" ? "active" : ""}`}
                  >
                    ADHD Caregiver
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchConditionAndRole("adhd", "specialist")}
                    className={`condition-group-item ${condition === "adhd" && activeRole === "doctor" ? "active" : ""}`}
                  >
                    ADHD Specialist
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="top-actions">
          <span className="secure">
            <ShieldCheck /> {t.privacy}
          </span>
          <label className="language">
            <Languages />
            <select
              aria-label="Language"
              value={language}
              onChange={async (e) => {
                const v = e.target.value;
                setLanguage(v);
                await post({
                  action: "profile",
                  role: state.profile.role,
                  language: v,
                  consent: true,
                });
              }}
            >
              {languages.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
          <button className="icon-text" onClick={speak} aria-label="Read a summary of the current page">
            <Volume2 /> <span>{t.listen}</span>
          </button>
          <button
            className="avatar"
            onClick={async () => {
              await supabase.auth.signOut();
              window.location.replace("/");
            }}
            aria-label={t.signout}
          >
            <LogOut />
          </button>
        </div>
      </header>
      <main className={`main-wrap ${dashboardView === "overview" && !isDoctor ? `overview-composition ${isCaregiver ? "caregiver-overview" : "patient-overview"}` : ""}`}>
        {role === "patient" && <CareLinkApprovals links={state.careLinks || []} save={post} reload={() => load()} />}
        {dashboardView !== "overview" && (
          <button className="back-home" onClick={() => setDashboardView("overview")}>
            <ChevronLeft /> {t.backHome}
          </button>
        )}
        <section className={`welcome ${dashboardView !== "overview" ? "compact" : ""}`}>
          <div>
            <p className="eyebrow">
              {isDoctor ? term.clinicalWorkspace : isCaregiver ? t.care : term.regionLabel}
            </p>
            <h1 suppressHydrationWarning>
              {dashboardView === "overview"
                ? `${greeting}, ${state.profile.display_name.split(" ")[0]}.`
                : dashboardView === "progress"
                  ? t.cognitiveProgress
                  : dashboardView === "reminders"
                    ? t.remindersPlan
                    : dashboardView === "care-team"
                      ? term.doctorAppointments
                      : dashboardView === "safety"
                        ? t.safetyZone
                        : dashboardView === "daily-activity"
                          ? (t.dailyActivityTitle || "Daily Activity Monitoring")
                          : t.adaptiveGames}
            </h1>
            <p>
              {dashboardView === "progress"
                ? t.progressIntro
                : dashboardView === "reminders"
                  ? t.remindersIntro
                : dashboardView === "games"
                  ? t.gamesIntro
                  : dashboardView === "care-team"
                    ? t.careTeamIntro
                    : dashboardView === "safety"
                      ? t.safetyIntro
                      : dashboardView === "daily-activity"
                        ? (t.dailyActivityIntro || "Log sleep, medications, and daily routines to detect subtle shifts in well-being.")
                    : isCaregiver
                ? `Here is a calm view of ${patientName}’s week.`
                : condition === "adhd"
                  ? "Here is a calm rhythm to maintain focus and build momentum."
                  : condition === "amnesia"
                    ? "Here is a gentle, structured rhythm to reinforce memories and routines."
                    : t.subtitle}
            </p>
            {dashboardView === "overview" && !isDoctor && (
              <div className="hero-actions">
                <button className="primary" onClick={() => setDashboardView(isCaregiver ? "progress" : "games")}>
                  {isCaregiver ? <BarChart3 /> : <Gamepad2 />}
                  {isCaregiver ? t.viewProgress : t.playGame}
                  <ChevronRight />
                </button>
                <button className="secondary" onClick={() => setDashboardView("reminders")}>
                  <ClipboardCheck /> {t.openReminders}
                </button>
              </div>
            )}
          </div>
          <div className="date-card">
            <CalendarDays />
            <div>
              <b>{t.today}</b>
              <span suppressHydrationWarning>{date}</span>
            </div>
          </div>
        </section>
        {isDoctor ? (
          <DoctorDashboard state={state} t={t} language={language} save={post} reload={() => load()} term={term} condition={condition} />
        ) : isCaregiver ? (
          <Caregiver
            state={state}
            t={t}
            language={language}
            avg={avg}
            adherence={adherence}
            setLinkOpen={setLinkOpen}
            setReminderOpen={setReminderOpen}
            notifications={state.notifications || []}
            view={dashboardView}
            setView={setDashboardView}
            save={post}
            reload={() => load()}
            term={term}
            condition={condition}
          />
        ) : (
          <Patient
            state={state}
            t={t}
            completed={completed}
            setReminderOpen={setReminderOpen}
            setGame={setGame}
            openToolkit={() => setToolkitOpen(true)}
            toggle={toggleReminder}
            pendingReminderIds={pendingReminderIds}
            sendEmergency={sendEmergency}
            emergencySending={emergencySending}
            view={dashboardView}
            setView={setDashboardView}
            language={language}
            save={post}
            reload={() => load()}
            term={term}
            condition={condition}
          />
        )}
      </main>
      <footer>
        <span>Neurovia</span>
        <p>{t.supportiveFooter}</p>
        <span>{t.privateDesign}</span>
      </footer>
      <Setup
        open={setup}
        t={t}
        role={role}
        setRole={setRole}
        language={language}
        setLanguage={setLanguage}
        consent={consent}
        setConsent={setConsent}
        save={saveSetup}
        term={term}
        condition={condition}
      />
      {isDoctor ? <DoctorProfileSheet
        open={profileOpen}
        setOpen={setProfileOpen}
        profile={state.doctorProfile || null}
        displayName={state.profile.display_name}
        save={async (details) => { await post({ action: "doctor-profile:update", ...details }); await load(); }}
      /> : <PatientProfileSheet
        open={profileOpen}
        setOpen={setProfileOpen}
        patientName={state.patient?.display_name || state.profile.display_name}
        role={state.profile.role as "patient" | "caregiver"}
        preferredLanguage={state.patient?.preferred_language || state.profile.preferred_language}
        consentAccepted={Boolean(state.patient?.consent_accepted ?? state.profile.consent_accepted)}
        details={state.patientDetails}
        token={accessToken}
        connected={Boolean(state.patient)}
        save={async (details) => {
          await post({ action: "patient-details:update", details });
          await load();
        }}
        reload={() => load()}
      />}
      <SosEmergencyModal
        open={sosModalOpen}
        setOpen={setSosModalOpen}
        patientName={state.profile.display_name}
        fallbackPhone={state.patientDetails?.emergency_contact_phone || state.patientDetails?.caregiver_phone || ""}
        fallbackName={state.patientDetails?.caregiver_name || "Caretaker"}
        onSosDispatched={() => {
          void load();
        }}
        post={post}
      />
      <ReminderDialog
        open={reminderOpen}
        setOpen={setReminderOpen}
        save={async (form) => {
          await post({ action: "reminder:add", ...form });
          setReminderOpen(false);
          await load();
        }}
      />
      <LinkDialog
        open={linkOpen}
        setOpen={setLinkOpen}
        save={async (code) => {
          await post({ action: "link", code });
          setLinkOpen(false);
          await load();
        }}
      />
      <GameDialog
        name={game}
        level={game ? state.gameLevels?.[game]?.level || 1 : 1}
        language={language}
        t={t}
        condition={condition}
        close={() => setGame(null)}
            save={async (score, duration, rawMetrics, shouldClose = true) => {
          const activity = game;
          if (!activity) return;
          const previousProgress = state.gameLevels?.[activity];
          const playedLevel = rawMetrics?.level || previousProgress?.level || 1;
          const adaptive = predictDifficulty({
            currentScore: score,
            currentLevel: playedLevel,
            durationSeconds: duration,
            plays: previousProgress?.plays || 0,
            history: state.sessions
              .filter((session) => session.activity === activity)
              .slice(0, 10)
              .map((session) => ({
                score: session.score,
                level: session.level,
                durationSeconds: session.duration_seconds,
              })),
          });
          const optimisticLevel = adaptive.nextLevel;

          setState((current) =>
            current
              ? {
                  ...current,
                  gameLevels: {
                    ...current.gameLevels,
                    [activity]: {
                      level: optimisticLevel,
                      bestScore: Math.max(previousProgress?.bestScore || 0, score),
                      plays: (previousProgress?.plays || 0) + 1,
                    },
                  },
                  aiDecisions: [
                    {
                      id: -Date.now(),
                      activity,
                      score,
                      playedLevel,
                      nextLevel: adaptive.nextLevel,
                      delta: adaptive.delta,
                      confidence: adaptive.confidence,
                      label: adaptive.label,
                      title:
                        adaptive.delta < 0
                          ? "Difficulty reduced"
                          : adaptive.delta === 0
                            ? "Level kept steady"
                            : adaptive.delta === 1
                              ? "Next level unlocked"
                              : "Two-level challenge unlocked",
                      reason: adaptive.reason,
                      completedAt: new Date().toISOString(),
                      model: adaptive.model,
                    },
                    ...(current.aiDecisions || []),
                  ].slice(0, 12),
                }
              : current,
          );
          if (shouldClose) {
            setGame(null);
          }

          void post({
            action: "session:add",
            activity,
            score,
            duration,
            ...(rawMetrics ? { rawMetrics } : {}),
          })
            .then((result) => {
              setState((current) => {
                if (!current) return current;
                const progress = current.gameLevels?.[activity];
                return {
                  ...current,
                  gameLevels: {
                    ...current.gameLevels,
                    [activity]: {
                      level: Number(result.nextLevel) || optimisticLevel,
                      bestScore: Math.max(progress?.bestScore || 0, score),
                      plays: progress?.plays || (previousProgress?.plays || 0) + 1,
                    },
                  },
                };
              });
              void load();
            })
            .catch(() => {
              setState((current) => {
                if (!current) return current;
                const gameLevels = { ...current.gameLevels };
                if (previousProgress) gameLevels[activity] = previousProgress;
                else delete gameLevels[activity];
                return { ...current, gameLevels };
              });
              setError("Your score could not be saved. Please try again.");
            });
          }}
        family={state.family || []}
        memories={state.memories || []}
        accessToken={accessToken}
      />
      <CareToolkit
        open={toolkitOpen}
        setOpen={setToolkitOpen}
        token={accessToken}
        cognitive={state.cognitive}
        language={language}
        requestedTab={toolkitTab}
        setRequestedTab={setToolkitTab}
      />
      <VoiceAssistant
        context={{
          view: dashboardView,
          role: state.profile.role,
          language,
          locale: languageLocales[language] || "en-IN",
          pageSummary: voicePageSummary,
          resultsSummary: voiceResultsSummary,
          actions: voiceActions,
          converse: voiceConversation,
          onLanguageChange: async (next) => {
            setLanguage(next);
            await post({ action: "profile", role: state.profile.role, language: next, consent: true });
          },
        }}
      />
    </div>
  );
}

function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Brain />
      </span>
      <span>
        <b>Neurovia</b>
        <small>Cognitive care, together</small>
      </span>
    </div>
  );
}
function Landing({
  t,
  language,
  setLanguage,
}: {
  t: Record<string, string>;
  language: string;
  setLanguage: (v: string) => void;
}) {
  return (
    <main className="landing">
      <nav>
        <Brand />
        <label className="language">
          <Languages />
          <select
            aria-label="Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {languages.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
      </nav>
      <section className="landing-grid">
        <div className="hero-copy">
          <span className="privacy-pill">
            <ShieldCheck /> {t.secureFamily}
          </span>
          <h1>{t.landingTitle}</h1>
          <p>{t.landingSubtitle}</p>
          <a className="primary sign-in" href="/auth">
            {t.signin}
            <ChevronRight />
          </a>
          <a className="doctor-entry" href="/auth?portal=doctor"><Stethoscope /> Doctor portal</a>
          <div className="trust">
            <span>
              <Check />
              {t.encrypted}
            </span>
            <span>
              <Check />
              {t.controlAccess}
            </span>
          </div>
        </div>
        <div className="hero-orbit">
          <div className="orbit one">
            <HeartHandshake />
          </div>
          <div className="orbit two">
            <Bell />
          </div>
          <div className="brain-card">
            <div className="glow">
              <Brain />
            </div>
            <b>{t.calmPath}</b>
            <span>{t.builtFor}</span>
          </div>
        </div>
      </section>
      <footer>
        <span>Neurovia</span>
        <p>{t.footerDisclaimer}</p>
        <span>{t.northeast}</span>
      </footer>
    </main>
  );
}
function Patient({
  state,
  t,
  completed,
  setReminderOpen,
  setGame,
  openToolkit,
  toggle,
  pendingReminderIds,
  sendEmergency,
  emergencySending,
  view,
  setView,
  language,
  save,
  reload,
  term,
  condition = "dementia",
}: {
  state: State;
  t: Record<string, string>;
  completed: number;
  setReminderOpen: (v: boolean) => void;
  setGame: (v: string) => void;
  openToolkit: () => void;
  toggle: (id: number) => void;
  pendingReminderIds: Set<number>;
  sendEmergency: () => void;
  emergencySending: boolean;
  view: DashboardView;
  setView: (view: DashboardView) => void;
  language: string;
  save: (body: Record<string, unknown>) => Promise<Record<string, unknown>>;
  reload: () => Promise<void>;
  term?: ConditionTerminology;
  condition?: ConditionType;
}) {
  const [reminderView, setReminderView] = useState<"upcoming" | "completed">("upcoming");
  const [showAllCompleted, setShowAllCompleted] = useState(false);
  const upcomingReminders = state.reminders.filter((r) => !r.completed);
  const completedReminders = state.reminders
    .filter((r) => r.completed)
    .sort((a, b) => new Date(b.due_at).getTime() - new Date(a.due_at).getTime());
  const reminderList = (items: Reminder[], emptyText: string, canAdd = false) =>
    items.length ? (
      items.map((r) => (
        <button
          key={r.id}
          className={`reminder ${r.completed ? "complete" : ""} ${pendingReminderIds.has(r.id) ? "is-pending" : ""}`}
          disabled={pendingReminderIds.has(r.id)}
          aria-busy={pendingReminderIds.has(r.id)}
          onClick={() => toggle(r.id)}
        >
          <span className="check-ring">
            {r.completed ? <Check /> : <Clock3 />}
          </span>
          <span>
            <time>
              {new Intl.DateTimeFormat(undefined, {
                hour: "numeric",
                minute: "2-digit",
              }).format(new Date(r.due_at))}
            </time>
            <b>{r.title}</b>
            <small>{r.completed ? t.done : r.note || t.tapComplete}</small>
          </span>
        </button>
      ))
    ) : (
      <div className="empty reminder-empty">
        {canAdd ? <Bell /> : <Check />}
        <p>{emptyText}</p>
        {canAdd && <button onClick={() => setReminderOpen(true)}>{t.add}</button>}
      </div>
    );
  return (
    <>
      {view === "overview" && (
        <>
          <section className="cognitive-banner">
            <div className="score-orb">
              {condition === "adhd" ? <Zap /> : <Brain />}
              <strong>{state.cognitive.score || "—"}</strong>
            </div>
            <div>
              <p className="eyebrow">
                {term?.domainPerformance ||
                  (condition === "adhd"
                    ? "Focus & Attention Index"
                    : condition === "amnesia"
                    ? "Autobiographical Recall"
                    : t.memoryPerformance)}
              </p>
              <h2>
                {state.cognitive.rating || t.buildingBaseline} · {t.cognitiveLevel}{" "}
                {state.cognitive.level} of 50
              </h2>
              <p>
                {state.cognitive.score
                  ? `${t.averageScore} ${state.cognitive.score}/100. ${state.cognitive.trend >= 0 ? t.steadyImproving : t.lighterSession}`
                  : t.startBaseline}
              </p>
            </div>
            <button
              className="primary big-action"
              onClick={condition === "adhd" ? () => setView("games") : openToolkit}
            >
              {condition === "adhd" ? <Zap /> : <Images />}{" "}
              {condition === "adhd" ? "Focus Sprints" : t.memoriesFamily}
            </button>
            <button
              className="emergency-button"
              disabled={emergencySending}
              aria-busy={emergencySending}
              onClick={sendEmergency}
            >
              🚨 {emergencySending ? "Sending alert…" : t.emergency}
            </button>
          </section>
          <nav className="care-signal-strip" aria-label="Care space highlights">
            <button onClick={() => setView("reminders")}>
              <span>01 · {t.today}</span>
              <strong>{upcomingReminders.length} {t.upcoming}</strong>
            </button>
            <button onClick={() => setView("games")}>
              <span>02 · {t.aiPick}</span>
              <strong>{state.ai?.recommendation.activity ? activityText(state.ai.recommendation.activity, language).name : t.chooseActivities}</strong>
            </button>
            <button onClick={() => setView("care-team")}>
              <span>03 · {term?.careTeam || t.careTeam}</span>
              <strong>{state.doctorLink?.display_name || term?.connectDoctor || t.connectDoctor}</strong>
            </button>
          </nav>
          <section className="home-launches" aria-labelledby="home-launches-title">
            <div className="home-launches-head">
              <div><p className="eyebrow">{t.careSpace}</p><h2 id="home-launches-title">{t.whatDo}</h2></div>
              <p>{t.chooseArea}</p>
            </div>
            <div className="launch-grid">
              <button className="launch-card progress" data-index="01" onClick={() => setView("progress")}>
                <span className="launch-icon"><BarChart3 /></span>
                <span><small>{t.insights}</small><b>{t.viewProgress}</b><em>{state.cognitive.score || "—"}/100 {t.recentAverage}</em></span>
                <ChevronRight />
              </button>
              <button className="launch-card reminders" data-index="02" onClick={() => setView("reminders")}>
                <span className="launch-icon"><ClipboardCheck /></span>
                <span><small>{t.today}</small><b>{t.openReminders}</b><em>{upcomingReminders.length} {t.upcoming} · {completedReminders.length} {t.completedTab}</em></span>
                <ChevronRight />
              </button>
              <button className="launch-card games" data-index="03" onClick={() => setView("games")}>
                <span className="launch-icon"><Gamepad2 /></span>
                <span><small>{condition === "adhd" ? "Focus Garden" : t.brainGarden}</small><b>{t.playGame}</b><em>{state.ai?.recommendation.activity ? activityText(state.ai.recommendation.activity, language).name : t.chooseActivities}</em></span>
                <ChevronRight />
              </button>
              <button className="launch-card care-team" data-index="04" onClick={() => setView("care-team")}>
                <span className="launch-icon"><Stethoscope /></span>
                <span><small>{term?.careTeam || t.careTeam}</small><b>{term?.doctorAppointments || t.doctorAppointments}</b><em>{state.doctorLink?.display_name || term?.connectDoctor || t.connectDoctor}</em></span>
                <ChevronRight />
              </button>
              <button className="launch-card safety" data-index="05" onClick={() => setView("safety")}>
                <span className="launch-icon"><MapPin /></span>
                <span><small>{t.safety}</small><b>{t.mySafetyZone}</b><em>{state.safetyZone?.enabled ? (state.safetyZone.patient_consent_at ? t.sharingActive : t.consentNeeded) : t.notActive}</em></span>
                <ChevronRight />
              </button>
              <button className="launch-card sos-card" data-index="06" onClick={sendEmergency}>
                <span className="launch-icon">🚨</span>
                <span><small>1-Click SOS</small><b>{t.emergency}</b><em>Direct WhatsApp alert to caretaker with live GPS</em></span>
                <ChevronRight />
              </button>
            </div>
          </section>
          {condition === "adhd" && (
            <div className="condition-workspace" style={{ gridColumn: "1 / -1", width: "100%" }}>
              <AdhdPatientDashboard
                showBanner={false}
                patientName={state.profile?.display_name || "Alex"}
                onLaunchGame={(gameName) => setGame(gameName)}
              />
            </div>
          )}
          {condition === "amnesia" && (
            <div className="condition-workspace" style={{ gridColumn: "1 / -1", width: "100%" }}>
              <AmnesiaPatientDashboard
                showBanner={false}
                patientName={state.profile?.display_name || "Patient"}
                onLaunchGame={(gameName) => setGame(gameName)}
              />
            </div>
          )}
        </>
      )}
      {view === "progress" && <>
      {condition === "amnesia" ? (
        <AmnesiaAnalysisCard
          sessions={state.sessions}
          patientName={state.patient?.display_name || state.profile?.display_name}
          onPlay={(gameName) => setGame(gameName)}
        />
      ) : condition === "adhd" ? (
        <AdhdAnalysisCard
          sessions={state.sessions}
          patientName={state.patient?.display_name || state.profile?.display_name}
          onPlay={(gameName) => setGame(gameName)}
        />
      ) : (
        <ClinicalRiskDashboard
          report={state.clinicalRisk}
          weeklyReport={state.clinicalRiskWeekly}
          language={language}
          t={t}
        />
      )}
      <DomainRadarChart
        analysis={state.cognitiveAnalysis}
        baseline={state.baseline}
        sessions={state.sessions}
        patientName={state.patient?.display_name?.split(" ")[0]}
        language={language}
        t={t}
        condition={condition}
      />
      <CognitiveHeatmapCalendar
        sessions={state.sessions}
        patientName={state.patient?.display_name?.split(" ")[0]}
        language={language}
        t={t}
      />
      <CognitiveDashboard
        history={state.cognitiveHistory || []}
        recommendation={state.ai?.recommendation}
        onPlay={(activity) => setGame(activity)}
        language={language}
        t={t}
      />
      <ModelDecisionTimeline decisions={state.aiDecisions || []} language={language} t={t} />
      </>}
      {view === "reminders" && <>
      <section className="section-head">
        <div>
          <p className="eyebrow">{t.today}</p>
          <h2>{t.reminders}</h2>
        </div>
        <button className="secondary" onClick={() => setReminderOpen(true)}>
          <Plus />
          {t.add}
        </button>
      </section>
      <div className="patient-grid">
        <div className="reminder-panel">
          <div className="reminder-switch" role="tablist" aria-label="Reminder lists">
              <button role="tab" aria-selected={reminderView === "upcoming"} className={reminderView === "upcoming" ? "active" : ""} onClick={() => setReminderView("upcoming")}>
                {t.upcoming || "Upcoming"} <span>{upcomingReminders.length}</span>
              </button>
              <button role="tab" aria-selected={reminderView === "completed"} className={reminderView === "completed" ? "active" : ""} onClick={() => setReminderView("completed")}>
                {t.completedTab || "Completed"} <span>{completedReminders.length}</span>
              </button>
          </div>
          <div className="reminder-content" role="tabpanel">
            {reminderView === "upcoming" ? (
              reminderList(upcomingReminders, t.noUpcoming || "No upcoming reminders", true)
            ) : (
              <>
                <div className="completed-summary"><Check /><div><b>{completedReminders.length} {t.tasksCompleted}</b><span>{t.recentFirst}</span></div></div>
                <div className="completed-reminder-list">
                  {reminderList(showAllCompleted ? completedReminders : completedReminders.slice(0, 4), t.noCompleted || "No completed reminders yet")}
                </div>
                {completedReminders.length > 4 && <button className="completed-toggle" onClick={() => setShowAllCompleted((value) => !value)}>{showAllCompleted ? t.showFewer : `${t.viewAll} ${completedReminders.length}`}</button>}
              </>
            )}
          </div>
          <div className="goal">
            <span>{completed} of {state.reminders.length} {t.done}</span>
            <Progress
              value={state.reminders.length ? (completed / state.reminders.length) * 100 : 0}
              aria-label="Reminder completion"
            />
          </div>
        </div>
        <aside className="code-card">
          <ShieldCheck />
          <p>{t.share}</p>
          <strong>{state.profile.patient_code}</strong>
          <small>{t.shareCaregiverOnly || "Share only with a caregiver you trust."}</small>
        </aside>
      </div>
      </>}
      {view === "games" && <>
      <section className="section-head garden">
        <div>
          <p className="eyebrow">
            <Sparkles /> {t.activities}
          </p>
          <h2>{t.adaptiveGames}</h2>
        </div>
        <span className="adaptive-note">
          <BarChart3 /> {t.adaptiveLevels}
        </span>
      </section>
      <div className="activity-grid">
        {getActivitiesForCondition(condition).map((a) => {
          const progress = state.gameLevels?.[a.name] || state.gameLevels?.[(a as any).id];
          const gameLevel = progress?.level || 1;
          const recommended = state.ai?.recommendation.activity === a.name || state.ai?.recommendation.activity === (a as any).id;
          const translated = activityText(a.name, language);
          return <article className={`activity-card ${a.tone} ${recommended ? "recommended-game" : ""}`} key={a.name}>
            <span className="activity-icon">{a.icon}</span>
            <div>
              {recommended && <span className="ai-pick"><Sparkles /> {t.aiPick}</span>}
              <h3>{translated.name}</h3>
              <p>{translated.desc}</p>
              <span className="level">
                {t.level} {gameLevel}/50 · {t.best} {progress?.bestScore || 0}/100
              </span>
            </div>
            <button
              aria-label={`${t.play} ${a.name}`}
              onClick={() => setGame(a.name)}
            >
              {t.play}
              <ChevronRight />
            </button>
            <Progress
              value={progress?.bestScore || 0}
              aria-label={`${a.name} best score`}
            />
          </article>;
        })}
      </div>
      </>}
      {view === "care-team" && <CareTeamPanel state={state} role="patient" t={t} save={save} reload={reload} language={language} term={term} condition={condition} />}
      {view === "safety" && <SafetyZonePanel state={state} role="patient" t={t} save={save} reload={reload} />}
    </>
  );
}
function Caregiver({
  state,
  t,
  avg,
  adherence,
  setLinkOpen,
  setReminderOpen,
  notifications,
  view,
  setView,
  save,
  reload,
  language = "en",
  term,
  condition = "dementia",
}: {
  state: State;
  t: Record<string, string>;
  avg: number;
  adherence: number;
  setLinkOpen: (v: boolean) => void;
  setReminderOpen: (v: boolean) => void;
  notifications: { id: number; kind: string; message: string; created_at: string; read_at: string | null }[];
  view: DashboardView;
  setView: (view: DashboardView) => void;
  save: (body: Record<string, unknown>) => Promise<Record<string, unknown>>;
  reload: () => Promise<void>;
  language?: string;
  term?: ConditionTerminology;
  condition?: ConditionType;
}) {
  if (!state.patient)
    return (
      <div className="connect-empty">
        <div className="link-visual">
          <Link2 />
        </div>
        <h2>{t.connect}</h2>
        <p>
          Ask the patient for their private Neurovia code. You can disconnect at
          any time.
        </p>
        <button className="primary" onClick={() => setLinkOpen(true)}>
          <Link2 />
          {t.connect}
        </button>
      </div>
    );
  const week = state.sessions.filter(
    (s) => Date.now() - new Date(s.completed_at).getTime() < 604800000,
  );
  return (
    <>
      {view === "overview" && (
        <>
          {notifications.length > 0 && <section className="alert-feed"><h2>{t.careNotifications || "Care notifications"}</h2>{notifications.map((n) => <div className="alert-item" key={n.id}><b>{n.kind === "emergency" ? (t.emergencyAlert ? `🚨 ${t.emergencyAlert}` : "🚨 Emergency alert") : n.kind}</b><span>{n.message}</span><small>{new Date(n.created_at).toLocaleString()}</small></div>)}</section>}
          <div className="stat-grid">
            <article>
              <span>
                <Activity /> {t.sessions}
              </span>
              <strong>{week.length}</strong>
              <small>{state.patient.display_name}</small>
            </article>
            <article>
              <span>
                {condition === "adhd" ? <Zap /> : <Brain />} {condition === "adhd" ? "Focus" : t.comfort}
              </span>
              <strong>
                {avg || "—"}
                {avg ? "%" : ""}
              </strong>
              <Progress value={avg} aria-label={condition === "adhd" ? "Average focus" : "Average comfort"} />
            </article>
            <article>
              <span>
                <Check /> {t.adherence}
              </span>
              <strong>{adherence}%</strong>
              <Progress value={adherence} aria-label="Reminder adherence" />
            </article>
          </div>
          <section className="home-launches caregiver-launches" aria-labelledby="caregiver-launches-title">
            <div className="home-launches-head"><div><p className="eyebrow">{t.careOverview || "Care overview"}</p><h2 id="caregiver-launches-title">{t.caregiverChooseArea || t.chooseArea || "Choose an area to review"}</h2></div><p>{t.caregiverFocusView || "Open one focused view at a time."}</p></div>
            <div className="launch-grid">
              <button className="launch-card progress" data-index="01" onClick={() => setView("progress")}><span className="launch-icon"><BarChart3 /></span><span><small>{t.patientInsights || "Patient insights"}</small><b>{t.reviewProgress || "Review progress"}</b><em>{avg || "—"}/100 {t.recentAverage}</em></span><ChevronRight /></button>
              <button className="launch-card reminders" data-index="02" onClick={() => setView("reminders")}><span className="launch-icon"><ClipboardCheck /></span><span><small>{t.carePlan || "Care plan"}</small><b>{t.reviewReminders || "Review reminders"}</b><em>{state.reminders.filter((item) => !item.completed).length} {t.upcomingTasks || "upcoming tasks"}</em></span><ChevronRight /></button>
              <button className="launch-card daily-activity" data-index="03" onClick={() => setView("daily-activity")}><span className="launch-icon"><CalendarDays /></span><span><small>{t.dailyTracking || "Daily Monitoring"}</small><b>{t.logDailyActivity || "Daily Activity Log"}</b><em>{state.dailyActivities?.length ? `${state.dailyActivities.length} logs recorded` : (t.noLogsYet || "Log today's routine")}</em></span><ChevronRight /></button>
              <button className="launch-card care-team" data-index="04" onClick={() => setView("care-team")}><span className="launch-icon"><Stethoscope /></span><span><small>{t.careTeam}</small><b>{t.selectDoctor}</b><em>{state.doctorLink?.display_name || t.noDoctor}</em></span><ChevronRight /></button>
              <button className="launch-card safety" data-index="05" onClick={() => setView("safety")}><span className="launch-icon"><MapPin /></span><span><small>{t.safety}</small><b>{t.setSafetyZone}</b><em>{state.safetyZone?.enabled ? t.boundaryActive : t.notConfigured}</em></span><ChevronRight /></button>
              <button className="launch-card burnout" data-index="06" onClick={() => setView("burnout")}><span className="launch-icon">❤️</span><span><small>Wellbeing</small><b>Caregiver Check-in</b><em>{state.burnoutAssessments?.length ? `${state.burnoutAssessments[0].risk_level.toUpperCase()} strain` : "Evaluate burnout (2 mins)"}</em></span><ChevronRight /></button>
            </div>
            <div className="mt-8">
              <NotificationPreferences
                preferences={(state.profile as any).notification_preferences}
                onSave={async (prefs) => {
                  await save({ action: "notification-preferences:save", preferences: prefs });
                  await reload();
                }}
                patientName={state.patient?.display_name?.split(" ")[0]}
                language={language}
                t={t}
              />
            </div>
          </section>
          {condition === "adhd" && (
            <div className="condition-workspace" style={{ gridColumn: "1 / -1", width: "100%" }}>
              <AdhdCaregiverDashboard
                showBanner={false}
                patientName={state.patient?.display_name || "Alex"}
                caregiverName={state.profile?.display_name || "Caregiver"}
                onOpenAppointments={() => setView("care-team")}
              />
            </div>
          )}
          {condition === "amnesia" && (
            <div className="condition-workspace" style={{ gridColumn: "1 / -1", width: "100%" }}>
              <AmnesiaCaregiverDashboard
                showBanner={false}
                patientName={state.patient?.display_name || "Patient"}
                caregiverName={state.profile?.display_name || "Caregiver"}
                onOpenAppointments={() => setView("care-team")}
              />
            </div>
          )}
        </>
      )}
      {view === "progress" && <>
      <div className="flex justify-between items-center my-3">
        <WeeklyReportButton
          reportParams={{
            patientName: state.patient?.display_name || "Patient",
            patientEmail: state.patient?.display_name,
            caregiverName: state.profile.display_name,
            doctorName: state.doctorLink?.display_name,
            sessions: state.sessions,
            dailyActivities: state.dailyActivities,
            cognitiveAnalysis: state.cognitiveAnalysis,
            baseline: state.baseline,
            burnout: state.burnoutAssessments?.[0],
          }}
          label="Download Weekly Clinical PDF"
          variant="primary"
        />
      </div>
      {condition === "amnesia" ? (
        <AmnesiaAnalysisCard
          sessions={state.sessions}
          patientName={state.patient?.display_name || state.profile?.display_name}
        />
      ) : condition === "adhd" ? (
        <AdhdAnalysisCard
          sessions={state.sessions}
          patientName={state.patient?.display_name || state.profile?.display_name}
        />
      ) : (
        <CognitiveAnalysisDashboard
          title={term?.analysisTitle}
          analysis={state.cognitiveAnalysis}
          analysisHistory={state.analysisHistory}
          patientName={state.patient?.display_name?.split(" ")[0]}
          gameSessions={state.sessions}
          activityLogs={state.dailyActivities}
          language={language}
          t={t}
        />
      )}
      <DomainRadarChart
        analysis={state.cognitiveAnalysis}
        baseline={state.baseline}
        sessions={state.sessions}
        patientName={state.patient?.display_name?.split(" ")[0]}
        language={language}
        t={t}
        condition={condition}
      />
      <CognitiveHeatmapCalendar
        sessions={state.sessions}
        patientName={state.patient?.display_name?.split(" ")[0]}
        language={language}
        t={t}
      />
      <SpeechInsightsCard
        analyses={state.speechAnalyses}
        patientName={state.patient?.display_name?.split(" ")[0]}
        language={language}
        t={t}
      />
      <ClinicalRiskDashboard
        report={state.clinicalRisk}
        weeklyReport={state.clinicalRiskWeekly}
        patientName={state.patient?.display_name?.split(" ")[0]}
        language={language}
        t={t}
      />
      <CognitiveDashboard
        history={state.cognitiveHistory || []}
        recommendation={state.ai?.recommendation}
        patientName={state.patient ? state.patient.display_name.split(" ")[0] : undefined}
        language={language}
        t={t}
      />
      <ModelDecisionTimeline
        decisions={state.aiDecisions || []}
        patientName={state.patient.display_name.split(" ")[0]}
        language={language}
        t={t}
      />
      </>}
      {view === "reminders" && <>
      <section className="section-head">
        <div>
          <p className="eyebrow">{t.carePlan || "Care plan"}</p>
          <h2>{t.reminders}</h2>
        </div>
        <button className="secondary" onClick={() => setReminderOpen(true)}>
          <Plus />
          {t.add}
        </button>
      </section>
      <div className="care-grid">
        <div className="timeline">
          {state.reminders.length ? (
            state.reminders.map((r) => (
              <div className="timeline-row" key={r.id}>
                <span className={r.completed ? "dot done" : "dot"} />
                <div>
                  <b>{r.title}</b>
                  <small>{new Date(r.due_at).toLocaleString()}</small>
                </div>
                <span>{r.completed ? t.done : (t.pending || "Pending")}</span>
              </div>
            ))
          ) : (
            <p>{t.empty}</p>
          )}
        </div>
        <div className="timeline">
          <h3>{t.timeline}</h3>
          {state.sessions.length ? (
            state.sessions.slice(0, 5).map((s) => (
              <div className="timeline-row" key={s.id}>
                <span className="score">{s.score}</span>
                <div>
                  <b>{s.activity}</b>
                  <small>{new Date(s.completed_at).toLocaleDateString()}</small>
                </div>
                <span>{t.level || "Level"} {s.level}</span>
              </div>
            ))
          ) : (
            <p>{t.noCompletedActivities || "No completed activities yet."}</p>
          )}
        </div>
      </div>
      </>}
      {view === "care-team" && <CareTeamPanel state={state} role="caregiver" t={t} save={save} reload={reload} language={language} term={term} condition={condition} />}
      {view === "safety" && <SafetyZonePanel state={state} role="caregiver" t={t} save={save} reload={reload} />}
      {view === "daily-activity" && (
        <DailyActivitySection
          logs={state.dailyActivities || []}
          saveActivity={async (record: Partial<import("@/lib/services/activityService").DailyActivityLog>) => {
            await save({ action: "daily-activity:save", ...record });
            await reload();
          }}
          patientName={state.patient?.display_name?.split(" ")[0]}
          language={language}
          t={t}
        />
      )}
      {view === "burnout" && (
        <CaregiverBurnoutAssessment
          assessments={state.burnoutAssessments}
          onSave={async (totalScore, riskLevel, responses) => {
            await save({
              action: "burnout:save",
              totalScore,
              riskLevel,
              responses,
            });
            await reload();
          }}
          patientName={state.patient?.display_name?.split(" ")[0]}
          language={language}
          t={t}
        />
      )}
    </>
  );
}

function DoctorDashboard({
  state,
  t,
  save,
  reload,
  language = "en",
  term,
  condition = "dementia",
}: {
  state: State;
  t: Record<string, string>;
  save: (body: Record<string, unknown>) => Promise<Record<string, unknown>>;
  reload: () => Promise<void>;
  language?: string;
  term?: ConditionTerminology;
  condition?: ConditionType;
}) {
  const profile = state.doctorProfile;
  return <>
    {condition === "amnesia" ? (
      <AmnesiaDoctorDashboard
        doctorName={state.profile?.display_name || "Doctor"}
      />
    ) : condition === "adhd" ? (
      <AdhdSpecialistDashboard />
    ) : (
      <>
        <section className="doctor-hero">
          <div className="doctor-mark"><Stethoscope /></div>
          <div>
            <p className="eyebrow">{term?.clinicalWorkspace || t.clinicalWorkspace || "Clinical workspace"}</p>
            <h2>{profile?.specialty || t.completeDoctorProfile || "Complete your doctor profile"}</h2>
            <p>{profile?.clinic_name || t.doctorProfileHelp || "Add your registration and practice details before connecting patients."}</p>
          </div>
          {profile?.doctor_code && <div className="doctor-code"><small>{term?.doctorCodeLabel || t.doctorCodeLabel || "Doctor connection code"}</small><strong>{profile.doctor_code}</strong><span>{term?.doctorCodeShareHelp || t.doctorCodeShareHelp || "Share only with a patient’s caregiver"}</span></div>}
        </section>
        <section className="verification-note"><ShieldCheck /><div><b>{profile?.verification_status === "verified" ? (t.identityVerified || "Identity verified") : (t.verificationPending || "Verification pending")}</b><p>Registration and HPR details must be verified before this profile should be treated as a verified medical professional.</p></div></section>
      </>
    )}
    <CareTeamPanel state={state} role="doctor" t={t} save={save} reload={reload} language={language} term={term} condition={condition} />
  </>;
}

function appointmentCallUrl(item: Appointment) {
  const voiceConfig = item.mode === "voice" ? "#config.startWithVideoMuted=true" : "";
  return `https://meet.jit.si/${encodeURIComponent(item.meeting_room)}${voiceConfig}`;
}

function CareTeamPanel({
  state,
  role,
  t,
  save,
  reload,
  language = "en",
  term,
  condition = "dementia",
}: {
  state: State;
  role: "patient" | "caregiver" | "doctor";
  t: Record<string, string>;
  save: (body: Record<string, unknown>) => Promise<Record<string, unknown>>;
  reload: () => Promise<void>;
  language?: string;
  term?: ConditionTerminology;
  condition?: ConditionType;
}) {
  const [doctorCode, setDoctorCode] = useState("");
  const [doctorSearch, setDoctorSearch] = useState("");
  const [patientEmail, setPatientEmail] = useState(state.doctorPatients?.[0]?.patient_email || "");
  const [patientData, setPatientData] = useState<{ clinicalRisk?: ClinicalRiskReport; clinicalRiskWeekly?: ClinicalRiskReport } | null>(null);
  const [startsAt, setStartsAt] = useState("");
  const [mode, setMode] = useState("video");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (role !== "doctor" || !patientEmail) {
      setPatientData(null);
      return;
    }
    let cancel = false;
    fetch(`/api/state?patientEmail=${encodeURIComponent(patientEmail)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancel && d) {
          setPatientData({
            clinicalRisk: d.clinicalRisk,
            clinicalRiskWeekly: d.clinicalRiskWeekly,
          });
        }
      })
      .catch(() => {});
    return () => {
      cancel = true;
    };
  }, [role, patientEmail]);
  const matchingDoctors = (state.doctorDirectory || []).filter((item) => `${item.display_name} ${item.specialty} ${item.city} ${item.state}`.toLowerCase().includes(doctorSearch.toLowerCase()));
  const canSchedule = role === "doctor" ? Boolean(patientEmail) : role === "caregiver" && Boolean(state.doctorLink);
  const submitAppointment = async () => {
    if (!startsAt || !canSchedule) return;
    setBusy(true); setNotice("");
    try {
      await save({ action: "appointment:add", patientEmail, doctorEmail: state.doctorLink?.doctor_email, startsAt: new Date(startsAt).toISOString(), durationMinutes: 30, mode, reason });
      setStartsAt(""); setReason(""); setNotice(t.appointmentScheduled); await reload();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not schedule appointment"); }
    finally { setBusy(false); }
  };
  return <div className="care-team-layout">
    {role === "caregiver" && <section className="care-card doctor-connect-card">
      <div className="care-card-title"><UserRoundSearch /><div><p className="eyebrow">{condition === "adhd" ? "Specialist Selection" : t.doctorSelection}</p><h2>{state.doctorLink ? (condition === "adhd" ? "Connected ADHD specialist" : t.connectedDoctor) : (condition === "adhd" ? "Connect an ADHD specialist" : t.connectADoctor)}</h2></div></div>
      {state.doctorLink ? <DoctorSummary doctor={state.doctorLink} name={state.doctorLink.display_name} t={t} /> : <>
        <p>{condition === "adhd" ? "Search for registered ADHD specialists in your area, or connect directly using their specialist code." : t.doctorSearchHelp}</p>
        <input className="doctor-search" value={doctorSearch} onChange={(event) => setDoctorSearch(event.target.value)} placeholder={condition === "adhd" ? "Search ADHD specialists…" : t.searchDoctors} aria-label={condition === "adhd" ? "Search ADHD specialists" : t.searchDoctors} />
        <div className="doctor-directory">{matchingDoctors.slice(0, 8).map((item) => <article key={item.doctor_email}><DoctorSummary doctor={item} name={item.display_name} t={t} /><button className="secondary" disabled={busy} aria-busy={busy} onClick={async () => { if (busy) return; setBusy(true); setNotice(""); try { await save({ action: "doctor:connect", code: item.doctor_code }); setNotice(`${condition === "adhd" ? "Connected specialist" : t.connectedDoctor}: Dr. ${item.display_name}.`); await reload(); } catch (error) { setNotice(error instanceof Error ? error.message : "Could not connect doctor"); } finally { setBusy(false); } }}>{busy ? "Connecting…" : (condition === "adhd" ? "Select specialist" : t.selectDoctor)}</button></article>)}</div>
        <p className="or-divider"><span>{condition === "adhd" ? "Or enter specialist code" : t.orPrivateCode}</span></p>
        <div className="inline-form"><input value={doctorCode} disabled={busy} onChange={(event) => setDoctorCode(event.target.value.toUpperCase())} placeholder="DR-XXXXXX" aria-label={t.orPrivateCode} /><button className="primary" disabled={!doctorCode || busy} aria-busy={busy} onClick={async () => { if (busy) return; setBusy(true); setNotice(""); try { const result = await save({ action: "doctor:connect", code: doctorCode }); setNotice(`${condition === "adhd" ? "Connected specialist" : t.connectedDoctor}: ${String(result.doctorName || (condition === "adhd" ? "specialist" : "doctor"))}.`); await reload(); } catch (error) { setNotice(error instanceof Error ? error.message : "Could not connect doctor"); } finally { setBusy(false); } }}>{busy ? "Connecting…" : t.connect}</button></div>
      </>}
    </section>}
    {role === "patient" && <section className="care-card">
      <div className="care-card-title"><Stethoscope /><div><p className="eyebrow">{term?.careTeam || t.myCareTeam}</p><h2>{state.doctorLink?.display_name || (condition === "adhd" ? "No specialist connected" : t.noDoctor)}</h2></div></div>
      {state.doctorLink ? <DoctorSummary doctor={state.doctorLink} name={state.doctorLink.display_name} t={t} /> : <p>{condition === "adhd" ? "Your caregiver can connect with an ADHD specialist using a private specialist code." : t.caregiverConnectHelp}</p>}
    </section>}
    {role === "doctor" && <section className="care-card">
      <div className="care-card-title"><Users /><div><p className="eyebrow">{condition === "adhd" ? "ADHD Patient Group" : "Patient group"}</p><h2>{state.doctorPatients?.length || 0} connected patients</h2></div></div>
      <div className="patient-roster">{state.doctorPatients?.length ? state.doctorPatients.map((patient) => <button key={patient.patient_email} className={patientEmail === patient.patient_email ? "active" : ""} onClick={() => setPatientEmail(patient.patient_email)}><CircleUserRound /><span><b>{patient.display_name}</b><small>{patient.patient_code}</small></span><ChevronRight /></button>) : <p>No patients are connected yet. Share your {condition === "adhd" ? "specialist connection" : "doctor"} code with a caregiver.</p>}</div>
    </section>}
    {(role === "doctor" || role === "caregiver") && <section className="care-card appointment-form-card">
      <div className="care-card-title"><CalendarDays /><div><p className="eyebrow">{t.scheduling}</p><h2>{t.newAppointment}</h2></div></div>
      {!canSchedule ? <p>{t.connectBeforeScheduling}</p> : <div className="appointment-form">
        <label><span>{t.dateTime}</span><input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} /></label>
        <label><span>{t.consultationType}</span><select value={mode} onChange={(event) => setMode(event.target.value)}><option value="video">{t.videoCall}</option><option value="voice">{t.voiceCall}</option><option value="in-person">{t.inPerson}</option></select></label>
        <label className="wide"><span>{t.reasonBrief}</span><input value={reason} onChange={(event) => setReason(event.target.value)} placeholder={t.reasonPlaceholder} /></label>
        <button className="primary wide" disabled={busy || !startsAt} aria-busy={busy} onClick={submitAppointment}>{busy ? t.schedulingNow : t.scheduleAppointment}</button>
      </div>}
    </section>}
    <section className="care-card appointments-card">
      <div className="care-card-title"><Video /><div><p className="eyebrow">{t.consultations}</p><h2>{t.appointments}</h2></div></div>
      <div className="appointment-list">{state.appointments?.length ? state.appointments.map((item) => <article key={item.id} className="appointment-row">
        <div className={`appointment-mode ${item.mode}`} >{item.mode === "voice" ? <Phone /> : item.mode === "video" ? <Video /> : <MapPin />}</div>
        <div><b>{item.patient_name || item.doctor_name || state.doctorLink?.display_name || t.careAppointment}</b><time>{new Date(item.starts_at).toLocaleString()}</time><small>{item.reason || `${item.duration_minutes} ${t.appointmentMinute} · ${item.mode === "voice" ? t.voiceCall : item.mode === "video" ? t.videoCall : t.inPerson}`}</small></div>
        <span className={`status-chip ${item.status}`}>{item.status === "scheduled" ? t.statusScheduled : item.status === "completed" ? t.statusCompleted : item.status === "cancelled" ? t.statusCancelled : item.status}</span>
        {item.status === "scheduled" && item.mode !== "in-person" && <a className="call-button" href={appointmentCallUrl(item)} target="_blank" rel="noreferrer">{t.join} {item.mode === "voice" ? t.voiceCall : t.videoCall}<ChevronRight /></a>}
      </article>) : <div className="empty compact"><CalendarDays /><p>{t.noAppointments}</p></div>}</div>
      <p className="call-privacy"><ShieldCheck /> Calls open in Jitsi Meet. Do not put patient names or medical details in meeting-room titles. A production clinical service should use a self-hosted or audited telehealth deployment.</p>
    </section>
    {role === "doctor" && patientEmail && (
      <section className="care-card doctor-clinical-review-card wide-card">
        <div className="care-card-title">
          <Brain />
          <div>
            <p className="eyebrow">{t.clinicalRiskReview || "Clinical Risk Review"}</p>
            <h2>{state.doctorPatients?.find((p) => p.patient_email === patientEmail)?.display_name || "Patient"}{t.patientTrajectorySuffix || "’s Trajectory"}</h2>
          </div>
        </div>
        <ClinicalRiskDashboard
          report={patientData?.clinicalRisk || state.clinicalRisk}
          weeklyReport={patientData?.clinicalRiskWeekly || state.clinicalRiskWeekly}
          patientName={state.doctorPatients?.find((p) => p.patient_email === patientEmail)?.display_name}
          language={language}
          t={t}
        />
      </section>
    )}
    {notice && <p className="care-notice" role="status">{notice}</p>}
  </div>;
}

function DoctorSummary({ doctor, name, t }: { doctor: DoctorProfile; name: string; t: Record<string, string> }) {
  return <div className="doctor-summary"><div className="doctor-avatar"><Stethoscope /></div><div><h3>Dr. {name}</h3><p>{doctor.specialty}</p><span>{[doctor.clinic_name, doctor.city, doctor.state].filter(Boolean).join(" · ")}</span><small className={doctor.verification_status === "verified" ? "verified" : "pending"}><ShieldCheck /> {doctor.verification_status === "verified" ? t.verifiedRegistration : t.verificationPending}</small></div></div>;
}

function SafetyZonePanel({ state, role, t, save, reload }: { state: State; role: "patient" | "caregiver"; t: Record<string, string>; save: (body: Record<string, unknown>) => Promise<Record<string, unknown>>; reload: () => Promise<void> }) {
  const zoneButtonCopy = ({
    "Save safety zone": { saved: "Safety zone saved", changes: "Save changes" },
    "सुरक्षा क्षेत्र सहेजें": { saved: "सुरक्षा क्षेत्र सहेजा गया", changes: "बदलाव सहेजें" },
    "সুৰক্ষা অঞ্চল সাঁচক": { saved: "সুৰক্ষা অঞ্চল সাঁচি থোৱা হৈছে", changes: "পৰিবৰ্তন সাঁচক" },
    "নিরাপত্তা অঞ্চল সেভ করুন": { saved: "নিরাপত্তা অঞ্চল সেভ হয়েছে", changes: "পরিবর্তন সেভ করুন" },
    "সেফ্তি জোন সেভ তৌবা": { saved: "সেফ্তি জোন সেভ তৌরে", changes: "অহোংবা সেভ তৌবা" },
    "Safety zone save koribi": { saved: "Safety zone save hoise", changes: "Changes save koribi" },
  } as Record<string, { saved: string; changes: string }>)[t.saveSafetyZone] || { saved: "Safety zone saved", changes: "Save changes" };
  const defaultLat = Number(state.safetyZone?.center_lat ?? state.lastLocation?.latitude ?? 22.9734);
  const defaultLng = Number(state.safetyZone?.center_lng ?? state.lastLocation?.longitude ?? 78.6569);
  const [latitude, setLatitude] = useState(defaultLat), [longitude, setLongitude] = useState(defaultLng);
  const [radius, setRadius] = useState(Number(state.safetyZone?.radius_meters || 300));
  const [label, setLabel] = useState(state.safetyZone?.label === "Home safety zone" ? t.homeSafetyZone : state.safetyZone?.label || t.homeSafetyZone);
  const [tracking, setTracking] = useState(false), [status, setStatus] = useState("");
  const [permissionState, setPermissionState] = useState<PermissionState | "unknown">("unknown");
  const [addressQuery, setAddressQuery] = useState(""), [addressResults, setAddressResults] = useState<Array<{ display_name: string; lat: string; lon: string }>>([]);
  const [searchingAddress, setSearchingAddress] = useState(false), [confirmDistantCentre, setConfirmDistantCentre] = useState(false);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [zoneSaved, setZoneSaved] = useState(Boolean(state.safetyZone));
  const [inside, setInside] = useState<boolean | null>(state.lastLocation ? Boolean(state.lastLocation.inside_zone) : null);
  const mapHost = useRef<HTMLDivElement | null>(null);
  const watchId = useRef<number | null>(null);
  const saveRef = useRef(save);
  const pendingActionRef = useRef<string | null>(null);
  const beginAction = (key: string) => {
    if (pendingActionRef.current) return false;
    pendingActionRef.current = key;
    setPendingAction(key);
    return true;
  };
  const finishAction = () => {
    pendingActionRef.current = null;
    setPendingAction(null);
  };
  useEffect(() => {
    const defaultLabels = Object.values(careStatusCopy).map((values) => values.homeSafetyZone);
    if (!state.safetyZone?.label || state.safetyZone.label === "Home safety zone" || defaultLabels.includes(label)) setLabel(t.homeSafetyZone);
  }, [t.homeSafetyZone, state.safetyZone?.label]);
  useEffect(() => { saveRef.current = save; }, [save]);
  const patientDistance = useMemo(() => {
    if (!state.lastLocation) return null;
    const radians = (value: number) => (value * Math.PI) / 180;
    const dLat = radians(state.lastLocation.latitude - latitude), dLng = radians(state.lastLocation.longitude - longitude);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(latitude)) * Math.cos(radians(state.lastLocation.latitude)) * Math.sin(dLng / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }, [latitude, longitude, state.lastLocation]);
  const distantCentre = role === "caregiver" && patientDistance != null && patientDistance > Math.max(500, radius * 2);
  const startTracking = useCallback((automatic = false) => {
    if (!navigator.geolocation) { setStatus("Location is not available on this device."); return; }
    if (watchId.current != null) return;
    setTracking(true);
    setStatus(automatic ? "Automatic location sharing is active." : "Checking location permission…");
    watchId.current = navigator.geolocation.watchPosition(async (position) => {
      setPermissionState("granted");
      try {
        const result = await saveRef.current({ action: "location:update", latitude: position.coords.latitude, longitude: position.coords.longitude, accuracyMeters: position.coords.accuracy });
        setInside(Boolean(result.inside));
        const geofenceStatus = String(result.geofenceStatus || "");
        if (geofenceStatus === "checking") setStatus(`Checking another GPS reading before any alert (${Number(result.samplesRemaining) || 0} remaining).`);
        else if (geofenceStatus === "low_accuracy") setStatus(`GPS accuracy is low (±${Number(result.accuracyMeters) || 0} m). No caregiver alert was sent.`);
        else setStatus(result.inside ? `Inside the safety zone · accuracy ±${Number(result.accuracyMeters) || 0} m` : "Confirmed outside the safety zone — caregiver alerted");
      } catch (error) { setStatus(error instanceof Error ? error.message : "Location could not be shared"); }
    }, (error) => {
      watchId.current = null;
      setTracking(false);
      if (error.code === error.PERMISSION_DENIED) { setPermissionState("denied"); setStatus("Location is blocked. Allow it in the browser's site settings, then try again."); }
      else setStatus(error.message);
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 25000 });
  }, []);
  useEffect(() => {
    if (role !== "caregiver") return;
    const timer = window.setInterval(() => { void reload(); }, 15000);
    return () => window.clearInterval(timer);
  }, [role, reload]);
  useEffect(() => {
    if (!mapHost.current) return;
    let disposed = false;
    let map: import("leaflet").Map | null = null;
    void import("leaflet").then((L) => {
      if (disposed || !mapHost.current) return;
      map = L.map(mapHost.current, { zoomControl: true, attributionControl: true }).setView([latitude, longitude], 15);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap contributors", maxZoom: 19 }).addTo(map);
      const boundary = L.circle([latitude, longitude], { radius, color: "#6558f5", fillColor: "#bdb6ff", fillOpacity: 0.16, weight: 3 }).addTo(map);
      const pin = L.marker([latitude, longitude], { draggable: role === "caregiver", icon: L.divIcon({ className: "zone-centre-marker", html: "<span></span>", iconSize: [34, 42], iconAnchor: [17, 40] }) }).bindTooltip(role === "caregiver" ? "Drag to move the boundary centre" : "Safety-zone centre").addTo(map);
      if (role === "caregiver") pin.on("dragend", () => { const point = pin.getLatLng(); setLatitude(point.lat); setLongitude(point.lng); setZoneSaved(false); setConfirmDistantCentre(false); });
      if (state.lastLocation) L.circleMarker([state.lastLocation.latitude, state.lastLocation.longitude], { radius: 8, color: "#fff", weight: 3, fillColor: inside === false ? "#b91c1c" : "#1d4ed8", fillOpacity: 1 }).bindTooltip("Patient's latest location").addTo(map);
      if (role === "caregiver") map.on("click", (event: import("leaflet").LeafletMouseEvent) => { setLatitude(event.latlng.lat); setLongitude(event.latlng.lng); setZoneSaved(false); setConfirmDistantCentre(false); });
      setTimeout(() => { map?.invalidateSize(); map?.fitBounds(boundary.getBounds(), { padding: [24, 24], maxZoom: 17 }); }, 80);
    });
    return () => { disposed = true; map?.remove(); };
  }, [latitude, longitude, radius, role, state.lastLocation?.recorded_at, inside]);
  useEffect(() => () => { if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current); }, []);
  useEffect(() => {
    if (role !== "patient" || !state.safetyZone?.enabled || !state.safetyZone.patient_consent_at) return;
    let active = true;
    const resume = async () => {
      try {
        if (navigator.permissions?.query) {
          const permission = await navigator.permissions.query({ name: "geolocation" });
          if (!active) return;
          setPermissionState(permission.state);
          if (permission.state === "granted") startTracking(true);
          else if (permission.state === "prompt") setStatus("Consent is saved. Tap Enable location once so the browser can remember permission.");
          else setStatus("Location is blocked in this browser's site settings.");
        } else startTracking(true);
      } catch { startTracking(true); }
    };
    void resume();
    return () => { active = false; };
  }, [role, startTracking, state.safetyZone?.enabled, state.safetyZone?.patient_consent_at]);
  const locate = () => {
    if (!navigator.geolocation) { setStatus("Location is not available on this device."); return; }
    if (!beginAction("locate")) return;
    setStatus("Finding this device…");
    navigator.geolocation.getCurrentPosition((position) => { setLatitude(position.coords.latitude); setLongitude(position.coords.longitude); setZoneSaved(false); setStatus("Map centred on the current device location."); finishAction(); }, (error) => { setStatus(error.message); finishAction(); }, { enableHighAccuracy: true, timeout: 20000 });
  };
  const stopTracking = () => { if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current); watchId.current = null; setTracking(false); setStatus("Live tracking paused on this device. Consent remains saved."); void reload(); };
  const searchAddress = async () => {
    if (addressQuery.trim().length < 3) { setStatus("Enter at least 3 characters to search for a place."); return; }
    setSearchingAddress(true); setAddressResults([]); setStatus("");
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=5&q=${encodeURIComponent(addressQuery.trim())}`, { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("Place search is temporarily unavailable");
      setAddressResults((await response.json()) as Array<{ display_name: string; lat: string; lon: string }>);
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not search that place"); }
    finally { setSearchingAddress(false); }
  };
  const grantConsent = () => {
    if (!navigator.geolocation) { setStatus("Location is not available on this device."); return; }
    if (!beginAction("grant-consent")) return;
    setStatus("Your browser will ask for location permission once…");
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        await save({ action: "safety-zone:consent", consent: true });
        await save({ action: "location:update", latitude: position.coords.latitude, longitude: position.coords.longitude, accuracyMeters: position.coords.accuracy });
        setPermissionState("granted");
        await reload();
        startTracking(false);
      } catch (error) { setStatus(error instanceof Error ? error.message : "Could not enable location sharing"); }
      finally { finishAction(); }
    }, (error) => { if (error.code === error.PERMISSION_DENIED) setPermissionState("denied"); setStatus(error.code === error.PERMISSION_DENIED ? "Location was blocked. Open the browser's site settings and choose Allow." : error.message); finishAction(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 25000 });
  };
  return <div className="safety-layout">
    <section className="safety-map-card"><div className="safety-map-head"><div><p className="eyebrow">{t.safetyBoundary}</p><h2>{state.safetyZone?.label === "Home safety zone" ? t.homeSafetyZone : state.safetyZone?.label || t.familiarSafeArea}</h2></div><span className={`live-pill ${tracking ? "on" : ""}`}><span />{tracking ? t.live : t.notTracking}</span></div><div ref={mapHost} className="safety-map" aria-label={t.safetyMap} /></section>
    <section className="safety-control-card">
      {role === "caregiver" ? <>
        <h2>{t.setSafeBoundary}</h2><p className="setup-intro">{t.setupIntro}</p>
        <div className="boundary-step"><span className="step-number">1</span><div><b>{t.findCentre}</b><small>{t.findCentreHelp}</small></div></div>
        <div className="place-search"><div><input value={addressQuery} onChange={(event) => setAddressQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void searchAddress(); }} placeholder={t.searchHome} aria-label={t.searchHome} /><button className="secondary" onClick={() => void searchAddress()} disabled={searchingAddress}>{searchingAddress ? t.searching : t.search}</button></div>{addressResults.length > 0 && <div className="place-results">{addressResults.map((place) => <button key={`${place.lat}-${place.lon}`} onClick={() => { setLatitude(Number(place.lat)); setLongitude(Number(place.lon)); setZoneSaved(false); setAddressQuery(place.display_name); setAddressResults([]); setConfirmDistantCentre(false); }}><MapPin /><span>{place.display_name}</span></button>)}</div>}</div>
        <div className="centre-actions">{state.lastLocation && <button className="secondary" disabled={Boolean(pendingAction)} onClick={() => { setLatitude(state.lastLocation!.latitude); setLongitude(state.lastLocation!.longitude); setZoneSaved(false); setConfirmDistantCentre(false); setStatus(t.usePatientLocation); }}><MapPin /> {t.usePatientLocation}</button>}<button className="secondary" disabled={Boolean(pendingAction)} aria-busy={pendingAction === "locate"} onClick={locate}><Navigation /> {pendingAction === "locate" ? "Finding location…" : t.useMyLocation}</button></div>
        <div className="map-help">{t.mapHelp}</div>
        <div className="boundary-step"><span className="step-number">2</span><div><b>{t.chooseAreaSize}</b><small>{t.circleUpdates}</small></div></div>
        <label><span>{t.zoneName}</span><input value={label} onChange={(event) => { setLabel(event.target.value); setZoneSaved(false); }} /></label>
        <div className="radius-presets">{[100, 250, 500, 1000].map((metres) => <button key={metres} className={radius === metres ? "active" : ""} onClick={() => { setRadius(metres); setZoneSaved(false); }}>{metres >= 1000 ? `${metres / 1000} km` : `${metres} m`}</button>)}</div>
        <label><span>{t.customRadius}: {radius} {t.metres}</span><input type="range" min="100" max="3000" step="50" value={radius} onChange={(event) => { setRadius(Number(event.target.value)); setZoneSaved(false); }} /></label>
        <div className="boundary-step"><span className="step-number">3</span><div><b>{t.checkSave}</b><small>{t.consentRemains}</small></div></div>
        {distantCentre && <label className="centre-warning"><input type="checkbox" checked={confirmDistantCentre} onChange={(event) => setConfirmDistantCentre(event.target.checked)} /><span><b>Check the centre</b>The chosen centre is about {Math.round(patientDistance || 0)} m from the patient's latest location. Tick only if this is intentional.</span></label>}
        <button className={`primary zone-save-button ${zoneSaved ? "saved" : ""}`} disabled={zoneSaved || Boolean(pendingAction) || (distantCentre && !confirmDistantCentre)} aria-busy={pendingAction === "save-zone"} onClick={async () => { if (!beginAction("save-zone")) return; setStatus(""); try { await save({ action: "safety-zone:update", latitude, longitude, radiusMeters: radius, label, enabled: true }); setZoneSaved(true); setConfirmDistantCentre(false); await reload(); } catch (error) { setZoneSaved(false); setStatus(error instanceof Error ? error.message : "Could not save zone"); } finally { finishAction(); } }}>{pendingAction === "save-zone" ? "Saving zone…" : zoneSaved ? `✓ ${zoneButtonCopy.saved}` : state.safetyZone ? zoneButtonCopy.changes : t.saveSafetyZone}</button>
      </> : <>
        <h2>{t.locationSharing}</h2><p>{t.caregiverSetBoundary}</p>
        {!state.safetyZone ? <p className="privacy-warning">{t.noZone}</p> : !state.safetyZone.patient_consent_at ? <><div className="one-time-consent"><ShieldCheck /><div><b>{t.allowOnce}</b><p>{t.futureTracking}</p></div></div><button className="primary" disabled={Boolean(pendingAction)} aria-busy={pendingAction === "grant-consent"} onClick={grantConsent}>{pendingAction === "grant-consent" ? "Enabling location…" : t.allowLocation}</button></> : <>
          <div className={`zone-status ${inside === false ? "outside" : inside === true ? "inside" : ""}`}><MapPin /><div><b>{inside === false ? t.outsideBoundary : inside === true ? t.insideBoundary : t.waitingLocation}</b><span>{status || t.startTracking}</span></div></div>
          {permissionState === "denied" && <div className="permission-help"><b>{t.locationBlocked}</b><span>{t.locationHelp}</span></div>}
          <button className={tracking ? "danger-button" : "primary"} onClick={tracking ? stopTracking : () => startTracking(false)}>{tracking ? t.pauseDevice : permissionState === "prompt" || permissionState === "unknown" ? t.enableTracking : t.resumeTracking}</button>
          <button className="text-link" disabled={Boolean(pendingAction)} aria-busy={pendingAction === "withdraw-consent"} onClick={async () => { if (!beginAction("withdraw-consent")) return; stopTracking(); try { await save({ action: "safety-zone:consent", consent: false }); await reload(); } catch (error) { setStatus(error instanceof Error ? error.message : "Could not withdraw consent"); } finally { finishAction(); } }}>{pendingAction === "withdraw-consent" ? "Updating…" : t.withdrawConsent}</button>
        </>}
      </>}
      {role === "caregiver" && state.safetyAlerts?.length ? <div className="safety-alert-list"><h3>{t.boundaryAlerts}</h3>{state.safetyAlerts.map((alert) => <article key={alert.id} className={alert.acknowledged_at ? "acknowledged" : ""}><Bell /><div><b>{alert.acknowledged_at ? t.reviewed : t.needsAttention}</b><p>{alert.message}</p><small>{new Date(alert.created_at).toLocaleString()}</small><a href={`https://www.google.com/maps?q=${alert.latitude},${alert.longitude}`} target="_blank" rel="noreferrer">{t.openMaps}</a></div>{!alert.acknowledged_at && <button disabled={Boolean(pendingAction)} aria-busy={pendingAction === `alert-${alert.id}`} onClick={async () => { if (!beginAction(`alert-${alert.id}`)) return; try { await save({ action: "safety-alert:ack", id: alert.id }); await reload(); } catch (error) { setStatus(error instanceof Error ? error.message : "Could not update alert"); } finally { finishAction(); } }}>{pendingAction === `alert-${alert.id}` ? "Updating…" : t.markReviewed}</button>}</article>)}</div> : null}
      {status && <p className="care-notice" role="status">{status}</p>}
      <div className="privacy-warning"><ShieldCheck /><p><b>{t.trackingHow}</b><br />{t.trackingExplanation}</p></div>
    </section>
  </div>;
}

function DoctorProfileSheet({ open, setOpen, profile, displayName, save }: { open: boolean; setOpen: (value: boolean) => void; profile: DoctorProfile | null; displayName: string; save: (details: Record<string, unknown>) => Promise<void> }) {
  const [draft, setDraft] = useState({ registrationNumber: "", hprId: "", specialty: "General medicine", clinicName: "", city: "", state: "", phone: "", bio: "" });
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  useEffect(() => { if (open && profile) setDraft({ registrationNumber: profile.registration_number, hprId: profile.hpr_id, specialty: profile.specialty, clinicName: profile.clinic_name, city: profile.city, state: profile.state, phone: profile.phone, bio: profile.bio }); }, [open, profile]);
  const update = (key: keyof typeof draft, value: string) => setDraft((current) => ({ ...current, [key]: value }));
  return <Sheet open={open} onOpenChange={setOpen}><SheetContent side="right" className="profile-sheet doctor-profile-sheet"><SheetHeader><span className="profile-kicker"><Stethoscope /> Doctor profile</span><SheetTitle>Dr. {displayName}</SheetTitle><SheetDescription>Professional details shown to connected caregivers and patients.</SheetDescription></SheetHeader><div className="profile-sheet-scroll"><form className="doctor-profile-form" onSubmit={async (event) => { event.preventDefault(); setBusy(true); setError(""); try { await save(draft); setOpen(false); } catch (err) { setError(err instanceof Error ? err.message : "Could not save profile"); } finally { setBusy(false); } }}>
    <div className="verification-note"><ShieldCheck /><div><b>{profile?.verification_status === "verified" ? "Verified doctor" : "Verification pending"}</b><p>Enter the same details used in India’s Healthcare Professionals Registry. Neurovia does not automatically verify credentials yet.</p></div></div>
    <div className="profile-field-grid"><InfoField label="Medical registration number"><input required value={draft.registrationNumber} onChange={(e) => update("registrationNumber", e.target.value)} /></InfoField><InfoField label="ABDM HPR ID (recommended)"><input value={draft.hprId} onChange={(e) => update("hprId", e.target.value)} /></InfoField><InfoField label="Specialty"><input value={draft.specialty} onChange={(e) => update("specialty", e.target.value)} /></InfoField><InfoField label="Clinic / hospital"><input value={draft.clinicName} onChange={(e) => update("clinicName", e.target.value)} /></InfoField><InfoField label="City"><input value={draft.city} onChange={(e) => update("city", e.target.value)} /></InfoField><InfoField label="State"><input value={draft.state} onChange={(e) => update("state", e.target.value)} /></InfoField><InfoField label="Professional phone"><input value={draft.phone} onChange={(e) => update("phone", e.target.value)} /></InfoField><InfoTextarea label="About your practice" value={draft.bio} onChange={(value) => update("bio", value)} /></div>
    {profile?.doctor_code && <div className="doctor-code"><small>Your private connection code</small><strong>{profile.doctor_code}</strong></div>}{error && <p className="auth-error">{error}</p>}<button className="primary" disabled={busy} aria-busy={busy}>{busy ? "Saving…" : "Save doctor profile"}</button>
  </form></div></SheetContent></Sheet>;
}
function ClinicalRiskDashboard({
  report,
  weeklyReport,
  patientName,
  language = "en",
  t = copy[language] || copy.en,
}: {
  report?: ClinicalRiskReport;
  weeklyReport?: ClinicalRiskReport;
  patientName?: string;
  language?: string;
  t?: Record<string, string>;
}) {
  const [interval, setInterval] = useState<"monthly" | "weekly">("monthly");
  const [activePeriodIndex, setActivePeriodIndex] = useState<number | null>(null);

  const activeReport = interval === "weekly" ? (weeklyReport || report) : report;
  const timeline = activeReport?.timeline || [];
  const selectedPeriod =
    activePeriodIndex !== null && timeline[activePeriodIndex]
      ? timeline[activePeriodIndex]
      : timeline.at(-1);

  const formatPeriodDate = (p: ClinicalRiskPeriod) => {
    if (!p.startDate) return p.dateLabel;
    try {
      const d = new Date(`${p.startDate}T12:00:00`);
      if (isNaN(d.getTime())) return p.dateLabel;
      return new Intl.DateTimeFormat(languageLocales[language] || "en-IN", {
        month: "short",
        year: "numeric",
      }).format(d);
    } catch {
      return p.dateLabel;
    }
  };

  if (!activeReport || timeline.length === 0) {
    return (
      <section className="clinical-risk-dashboard" aria-labelledby="clinical-risk-title">
        <div className="clinical-risk-head">
          <div>
            <p className="eyebrow"><ShieldCheck /> {t.clinicallyInformedStaging || "Clinically Informed AI Staging"}</p>
            <h2 id="clinical-risk-title">
              {patientName ? `${patientName}${t.patientProgressionSuffix || "’s Cognitive-Risk Progression"}` : (t.cognitiveRiskProgression || "Cognitive-Risk Progression Tracking")}
            </h2>
            <p>{t.clinicalRiskEmptyIntro || "Longitudinal cognitive risk tracking based on clinical dementia staging benchmarks (OASIS-2 cohort & CDR scale analogs)."}</p>
          </div>
        </div>
        <div className="clinical-empty-card">
          <Brain />
          <div>
            <h3>{t.baselineProgressTitle || "Baseline assessment in progress"}</h3>
            <p>{t.baselineProgressDesc || "Play cognitive games to begin weekly and monthly longitudinal risk tracking. The AI model will compare performance periods to identify improving, stable, or declining trajectories."}</p>
          </div>
        </div>
        <div className="clinical-disclaimer-box" role="note">
          <ShieldCheck />
          <p>
            <strong>{t.clinicalSafetyNotice || "Clinical Safety Notice:"}</strong> {translateClinicalRisk(activeReport?.clinicalDisclaimer || CLINICAL_DISCLAIMER, language)}
          </p>
        </div>
      </section>
    );
  }

  const currentLevel = activeReport.currentLevel;
  const currentTrend = activeReport.currentTrend;
  const isImproving = currentTrend === "Improving / Risk Decreasing";
  const isDeclining = currentTrend === "Declining / Risk Increasing";

  const TrendIcon = isImproving ? TrendingDown : isDeclining ? TrendingUp : Minus;

  const levelColorClass =
    currentLevel === "Low Risk"
      ? "risk-low"
      : currentLevel === "Moderate Risk"
      ? "risk-moderate"
      : "risk-high";

  const trendColorClass =
    isImproving
      ? "trend-improving"
      : isDeclining
      ? "trend-declining"
      : "trend-stable";

  const chartData = timeline.map((p, idx) => ({
    period: translateClinicalRisk(p.period, language),
    dateLabel: formatPeriodDate(p),
    riskScore: p.riskScore,
    averageScore: p.averageScore,
    memoryScore: p.memoryScore,
    attentionScore: p.attentionScore,
    riskLevel: translateClinicalRisk(p.riskLevel, language),
    trend: p.trend,
    trendDescription: translateClinicalRisk(p.trendDescription, language),
    clinicalStage: translateClinicalRisk(p.clinicalStage, language),
    sessionCount: p.sessionCount,
    idx,
  }));

  return (
    <section className="clinical-risk-dashboard" aria-labelledby="clinical-risk-title">
      <div className="clinical-risk-head">
        <div>
          <p className="eyebrow"><ShieldCheck /> {t.clinicallyInformedStaging || "Clinically Informed AI Staging"}</p>
          <h2 id="clinical-risk-title">
            {patientName
              ? `${patientName}${t.patientProgressionSuffix || "’s Cognitive-Risk Progression"}`
              : (t.cognitiveRiskProgression || "Cognitive-Risk Progression Tracking")}
          </h2>
          <p>
            {t.clinicalRiskIntro || "AI-driven interval risk classification grounded in OASIS-2 longitudinal dementia benchmarks and CDR staging analogs."}
          </p>
        </div>
        <div className="interval-toggle-group" role="group" aria-label="Risk tracking interval">
          <button
            type="button"
            className={interval === "monthly" ? "active" : ""}
            onClick={() => {
              setInterval("monthly");
              setActivePeriodIndex(null);
            }}
            aria-pressed={interval === "monthly"}
          >
            {t.monthlyTimeline || "Monthly timeline"}
          </button>
          <button
            type="button"
            className={interval === "weekly" ? "active" : ""}
            onClick={() => {
              setInterval("weekly");
              setActivePeriodIndex(null);
            }}
            aria-pressed={interval === "weekly"}
          >
            {t.weeklyTimeline || "Weekly timeline"}
          </button>
        </div>
      </div>

      {/* Hero Status Banner */}
      <div className={`clinical-risk-hero ${levelColorClass}`}>
        <div className="hero-primary">
          <div className="hero-badges">
            <span className={`risk-tier-badge ${levelColorClass}`}>
              <ShieldCheck /> {translateClinicalRisk(currentLevel, language)}
            </span>
            <span className={`trend-status-badge ${trendColorClass}`}>
              <TrendIcon /> {translateClinicalRisk(currentTrend, language)}
            </span>
          </div>
          <h3 className="hero-trajectory">
            {translateClinicalRisk(selectedPeriod?.trendDescription || activeReport.currentDescription, language)}
          </h3>
          <p className="hero-stage-subtitle">
            {translateClinicalRisk(selectedPeriod?.clinicalStage || (currentLevel === "Low Risk"
              ? "Normal / Minimal Task Impairment (CDR 0 Analog)"
              : currentLevel === "Moderate Risk"
              ? "Mild Cognitive Risk (MCI Pattern / CDR 0.5 Analog)"
              : "Elevated Functional Deficit (CDR 1+ Analog)"), language)}
          </p>
          <p className="hero-rationale">
            {translateClinicalRisk(selectedPeriod?.clinicalRationale || "Consistent task response patterns observed across memory and attention exercises.", language)}
          </p>
        </div>

        <div className="hero-metrics-grid">
          <div className="metric-cell">
            <span className="metric-label">{t.aiRiskScore || "AI Risk Score"}</span>
            <div className="metric-value-row">
              <span className="metric-big-value">{selectedPeriod ? selectedPeriod.riskScore : activeReport.currentRiskScore}</span>
              <span className="metric-scale">/100</span>
            </div>
            <div className="risk-meter-bar">
              <div
                className={`risk-meter-fill ${levelColorClass}`}
                style={{ width: `${Math.min(100, Math.max(8, selectedPeriod ? selectedPeriod.riskScore : activeReport.currentRiskScore))}%` }}
              />
            </div>
            <span className="metric-hint">{t.lowerRiskScoreHint || "Lower score = lower cognitive risk"}</span>
          </div>

          <div className="metric-cell">
            <span className="metric-label">{t.memoryRetention || "Memory Retention"}</span>
            <div className="metric-value-row">
              <span className="metric-big-value">{activeReport.memoryIndex}</span>
              <span className="metric-scale">%</span>
            </div>
            <div className="risk-meter-bar">
              <div
                className="risk-meter-fill blue"
                style={{ width: `${Math.min(100, Math.max(8, activeReport.memoryIndex))}%` }}
              />
            </div>
            <span className="metric-hint">{t.recallRecognitionHint || "Recall & recognition tasks"}</span>
          </div>

          <div className="metric-cell">
            <span className="metric-label">{t.attentionExecutive || "Attention & Executive"}</span>
            <div className="metric-value-row">
              <span className="metric-big-value">{activeReport.attentionIndex}</span>
              <span className="metric-scale">%</span>
            </div>
            <div className="risk-meter-bar">
              <div
                className="risk-meter-fill amber"
                style={{ width: `${Math.min(100, Math.max(8, activeReport.attentionIndex))}%` }}
              />
            </div>
            <span className="metric-hint">{t.speedVisualHint || "Speed & visual sequencing"}</span>
          </div>

          <div className="metric-cell">
            <span className="metric-label">{t.performanceStability || "Performance Stability"}</span>
            <div className="metric-value-row">
              <span className="metric-big-value">{activeReport.stabilityIndex}</span>
              <span className="metric-scale">%</span>
            </div>
            <div className="risk-meter-bar">
              <div
                className="risk-meter-fill purple"
                style={{ width: `${Math.min(100, Math.max(8, activeReport.stabilityIndex))}%` }}
              />
            </div>
            <span className="metric-hint">{t.lowFatigueHint || "Low fatigue variance"}</span>
          </div>
        </div>
      </div>

      {/* Trajectory Milestones Timeline */}
      <div className="clinical-timeline-section">
        <div className="section-title-line">
          <div>
            <h3>{t.periodMilestonesTitle || "Period-by-Period Risk Milestones"}</h3>
            <p>{t.periodMilestonesDesc || "Chronological cognitive-risk classifications. Click any milestone to inspect clinical details."}</p>
          </div>
          {activeReport.overallRiskDelta !== 0 && (
            <span className={`delta-summary-chip ${activeReport.overallRiskDelta < 0 ? "positive" : "negative"}`}>
              {activeReport.overallRiskDelta < 0
                ? `${Math.abs(activeReport.overallRiskDelta)} ${t.riskReductionSinceBaseline || "pt risk reduction since baseline"}`
                : `+${activeReport.overallRiskDelta} ${t.riskIncreaseSinceBaseline || "pt risk increase since baseline"}`}
            </span>
          )}
        </div>

        <div className="timeline-cards-strip" role="list" aria-label="Cognitive-risk milestones">
          {timeline.map((period, idx) => {
            const isSelected = selectedPeriod?.period === period.period;
            const periodLevelClass =
              period.riskLevel === "Low Risk"
                ? "risk-low"
                : period.riskLevel === "Moderate Risk"
                ? "risk-moderate"
                : "risk-high";
            const periodTrendClass =
              period.trend === "Improving / Risk Decreasing"
                ? "trend-improving"
                : period.trend === "Declining / Risk Increasing"
                ? "trend-declining"
                : "trend-stable";
            const PeriodTrendIcon =
              period.trend === "Improving / Risk Decreasing"
                ? TrendingDown
                : period.trend === "Declining / Risk Increasing"
                ? TrendingUp
                : Minus;

            return (
              <article
                key={period.period}
                role="listitem"
                className={`timeline-card ${periodLevelClass} ${isSelected ? "selected" : ""}`}
                onClick={() => setActivePeriodIndex(idx)}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    setActivePeriodIndex(idx);
                  }
                }}
              >
                <div className="card-top-header">
                  <span className="period-step-number">0{idx + 1}</span>
                  <span className="period-date-badge">{formatPeriodDate(period)}</span>
                </div>

                <div className="card-period-title">
                  <h4>{translateClinicalRisk(period.period, language)}</h4>
                  <span className={`mini-tier-badge ${periodLevelClass}`}>{translateClinicalRisk(period.riskLevel, language)}</span>
                </div>

                <div className={`card-trajectory-statement ${periodTrendClass}`}>
                  <PeriodTrendIcon />
                  <strong>{translateClinicalRisk(period.trendDescription, language)}</strong>
                </div>

                <div className="card-stats-row">
                  <div>
                    <small>{t.taskScore || "Task score"}</small>
                    <b>{period.averageScore}%</b>
                  </div>
                  <div>
                    <small>{t.riskScore || "Risk score"}</small>
                    <b>{period.riskScore}</b>
                  </div>
                  <div>
                    <small>{t.sessions || "Sessions"}</small>
                    <b>{period.sessionCount}</b>
                  </div>
                </div>

                <p className="card-rationale">{translateClinicalRisk(period.clinicalRationale, language)}</p>
              </article>
            );
          })}
        </div>

        {timeline.length === 1 && (
          <div className="timeline-continuation-note">
            <Sparkles />
            <div>
              <b>{t.initialBaselineRecorded || "Initial baseline recorded"} ({translateClinicalRisk(timeline[0].period, language)})</b>
              <p>{t.initialBaselineNote || "As you continue engaging in daily and weekly exercises, Neurovia will track multi-period comparisons (e.g. Month 1 → High Risk, Month 2 → High Risk (slight improvement), Month 3 → Moderate Risk (improved), Month 4 → Low Risk (significant improvement))."}</p>
            </div>
          </div>
        )}
      </div>

      {/* Trajectory Graph */}
      <div className="clinical-chart-panel">
        <div className="chart-panel-header">
          <div>
            <h3>{t.longitudinalTimelineTitle || "Longitudinal Risk & Accuracy Timeline"}</h3>
            <p>{t.longitudinalTimelineDesc || "Risk Score (inverted gauge, lower is safer) compared to task performance over time."}</p>
          </div>
          <div className="chart-legend-custom">
            <span className="legend-item risk"><span className="legend-color risk" /> {t.riskScoreLegend || "Risk Score (0-100)"}</span>
            <span className="legend-item score"><span className="legend-color score" /> {t.taskAccuracyLegend || "Task Accuracy (0-100)"}</span>
            <span className="legend-item low-zone"><span className="legend-color low" /> {t.lowRiskZoneLegend || "Low Risk (≤28)"}</span>
          </div>
        </div>

        <div className="trend-chart-box">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData} margin={{ top: 16, right: 24, left: -14, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#dbe8e5" />
              <XAxis dataKey="period" tickLine={false} axisLine={false} />
              <YAxis domain={[0, 100]} tickLine={false} axisLine={false} />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload;
                  return (
                    <div className="clinical-tooltip-box">
                      <p className="tooltip-period"><strong>{d.period}</strong> · {d.dateLabel}</p>
                      <p className="tooltip-trajectory"><strong>{d.trendDescription}</strong></p>
                      <div className="tooltip-metrics">
                        <span>{t.riskScore || "Risk Score"}: <b>{d.riskScore}/100</b></span>
                        <span>{t.taskAccuracy || "Task Accuracy"}: <b>{d.averageScore}%</b></span>
                        {d.memoryScore !== null && <span>{t.memory || "Memory"}: <b>{d.memoryScore}%</b></span>}
                        {d.attentionScore !== null && <span>{t.attention || "Attention"}: <b>{d.attentionScore}%</b></span>}
                      </div>
                      <p className="tooltip-stage"><small>{d.clinicalStage}</small></p>
                    </div>
                  );
                }}
              />
              <ReferenceLine
                y={28}
                stroke="#10b981"
                strokeDasharray="4 4"
                label={{ value: t.lowRiskThreshold || "Low Risk Threshold", position: "insideTopRight", fill: "#059669", fontSize: 11 }}
              />
              <ReferenceLine
                y={58}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{ value: t.moderateMciThreshold || "Moderate / MCI Threshold", position: "insideTopRight", fill: "#d97706", fontSize: 11 }}
              />
              <Line
                type="monotone"
                dataKey="riskScore"
                stroke="#5c52e8"
                strokeWidth={3}
                dot={{ r: 5, fill: "#5c52e8" }}
                activeDot={{ r: 7 }}
                name={t.riskScore || "Risk Score"}
              />
              <Line
                type="monotone"
                dataKey="averageScore"
                stroke="#10b981"
                strokeWidth={2.5}
                strokeDasharray="6 3"
                dot={{ r: 4, fill: "#10b981" }}
                activeDot={{ r: 6 }}
                name={t.taskAccuracy || "Task Accuracy"}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Clinical Evidence & Staging Rationale */}
      <div className="clinical-evidence-card">
        <div className="evidence-header">
          <Brain />
          <div>
            <h4>{t.clinicalFrameworkTitle || "Clinical Staging Framework (OASIS-2 & CDR Scale Analogs)"}</h4>
            <p>{t.clinicalFrameworkDesc || "How Neurovia translates longitudinal task interactions into clinical risk estimates:"}</p>
          </div>
        </div>
        <div className="evidence-points-grid">
          <div className="evidence-point">
            <b>{t.cdr0Title || "CDR 0 Analog (Score 80–100)"}</b>
            <p>{t.cdr0Desc || "Normal task engagement with high recall and executive stability. Minimal risk pattern."}</p>
          </div>
          <div className="evidence-point">
            <b>{t.cdr05Title || "CDR 0.5 MCI Pattern (Score 58–79)"}</b>
            <p>{t.cdr05Desc || "Mild Cognitive Impairment analog showing subtle memory delays or response latency."}</p>
          </div>
          <div className="evidence-point">
            <b>{t.cdr1Title || "CDR 1+ Deficit Analog (Score < 58)"}</b>
            <p>{t.cdr1Desc || "Elevated functional challenge across dual domains, requiring closer caregiver support."}</p>
          </div>
        </div>
      </div>

      {/* Mandatory Non-Diagnostic Clinical Safety Disclaimer */}
      <div className="clinical-disclaimer-box" role="note">
        <ShieldCheck />
        <p>
          <strong>{t.clinicalSafetyNotice || "Clinical Framing & Safety Notice:"}</strong>{" "}
          {translateClinicalRisk(activeReport.clinicalDisclaimer || CLINICAL_DISCLAIMER, language)}
        </p>
      </div>
    </section>
  );
}

function CognitiveDashboard({
  history,
  recommendation,
  onPlay,
  patientName,
  language = "en",
  t = copy[language] || copy.en,
}: {
  history: CognitivePoint[];
  recommendation?: GameRecommendation;
  onPlay?: (activity: string) => void;
  patientName?: string;
  language?: string;
  t?: Record<string, string>;
}) {
  const [range, setRange] = useState<"7" | "30" | "all">("30");
  const chartData = history.map((point) => ({
    ...point,
    label: new Intl.DateTimeFormat(languageLocales[language] || "en-IN", {
      day: "numeric",
      month: "short",
    }).format(new Date(`${point.date}T12:00:00`)),
  }));
  const latestDay = chartData.at(-1)?.date;
  const visibleData = range === "all" || !latestDay
    ? chartData
    : chartData.filter((point) => {
        const cutoff = new Date(`${latestDay}T12:00:00`);
        cutoff.setDate(cutoff.getDate() - (Number(range) - 1));
        return new Date(`${point.date}T12:00:00`) >= cutoff;
      });
  const first = visibleData[0]?.movingAverage || 0;
  const last = visibleData.at(-1)?.movingAverage || 0;
  const change = last - first;
  const metricChange = (key: "memoryScore" | "attentionScore" | "score") => {
    const values = visibleData.map((point) => point[key]).filter((value): value is number => value !== null);
    return values.length ? { first: values[0], last: values.at(-1)! } : null;
  };
  const memory = metricChange("memoryScore");
  const attention = metricChange("attentionScore");
  const overall = metricChange("score");
  const totalSessions = visibleData.reduce((sum, point) => sum + point.sessions, 0);
  const formatChange = (metric: { first: number; last: number } | null) =>
    metric ? `${metric.first} → ${metric.last} (${metric.last - metric.first >= 0 ? "+" : ""}${metric.last - metric.first})` : (t.moreGamesNeeded || "More games needed");
  return (
    <section className="ai-dashboard" aria-labelledby="ai-dashboard-title">
      <div className="ai-dashboard-head">
        <div>
          <p className="eyebrow"><BarChart3 /> {t.cognitiveAiTitle || "Cognitive AI"}</p>
          <h2 id="ai-dashboard-title">{patientName ? `${patientName}${t.patientLongitudinalProgressSuffix || "’s longitudinal progress"}` : (t.yourLongitudinalProgress || "Your longitudinal progress")}</h2>
          <p>{t.cognitiveAiSubtitle || "Game performance over time. Supportive tracking only—not a diagnosis."}</p>
        </div>
        <div className="chart-head-actions">
          <span className={`trend-chip ${change < 0 ? "down" : ""}`}>
            {visibleData.length < 2 ? (t.buildingBaselineShort || "Building baseline") : `${change >= 0 ? "+" : ""}${change} ${t.pointTrend || "point trend"}`}
          </span>
          <div className="range-switch" aria-label="Chart time range">
            {(["7", "30", "all"] as const).map((value) => (
              <button key={value} type="button" className={range === value ? "active" : ""} onClick={() => setRange(value)} aria-pressed={range === value}>
                {value === "all" ? (t.allTime || "All") : `${value} ${t.days || "days"}`}
              </button>
            ))}
          </div>
        </div>
      </div>
      {visibleData.length > 0 && (
        <div className="chart-milestones" aria-label="Progress period">
          <span><b>{t.baselineLabel || "Baseline"}</b><small>{visibleData[0].label}</small></span>
          <span><b>{t.latestCheckIn || "Latest check-in"}</b><small>{visibleData.at(-1)!.label}</small></span>
        </div>
      )}
      <div className="trend-chart" role="img" aria-label="Longitudinal game performance chart">
          {visibleData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={visibleData} margin={{ top: 16, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#dbe8e5" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis domain={[0, 100]} tickLine={false} axisLine={false} />
                <Tooltip formatter={(value, name) => [value, name === "memoryScore" ? (t.memoryGames || "Memory games") : name === "attentionScore" ? (t.attentionGames || "Attention games") : name === "score" ? (t.overallScore || "Overall score") : (t.sevenDayTrend || "7-day trend")]} />
                <Line connectNulls type="monotone" dataKey="memoryScore" stroke="#2f76d2" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                <Line connectNulls type="monotone" dataKey="attentionScore" stroke="#d9822b" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="score" stroke="#6558f5" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="movingAverage" stroke="#7651b5" strokeWidth={3} strokeDasharray="8 5" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty"><Brain /><b>{t.chartStartsFirst || "Your chart starts after the first completed game."}</b></div>
          )}
      </div>
      <div className="chart-legend" aria-label="Chart legend">
        <span className="memory">{t.memoryGames || "Memory games"}</span><span className="attention">{t.attentionGames || "Attention games"}</span><span className="overall">{t.overallScore || "Overall score"}</span><span className="average">{t.sevenDayTrend || "7-day trend"}</span>
      </div>
      <div className="progress-summary">
        <article><Brain /><div><b>{t.memoryLabel || "Memory"}</b><span>{formatChange(memory)}</span></div></article>
        <article><Activity /><div><b>{t.attentionLabel || "Attention"}</b><span>{formatChange(attention)}</span></div></article>
        <article><TrendingUp /><div><b>{t.overallLabel || "Overall"}</b><span>{formatChange(overall)}</span></div></article>
        <article><BarChart3 /><div><b>{t.sessions || "Sessions"}</b><span>{totalSessions} {t.sessionsCompleted || "completed"}</span></div></article>
      </div>
      {recommendation && (
        <div className="ai-dashboard-grid recommendation-row">
          <aside className="recommendation-card">
            <span><Sparkles /> {t.recommendedNext || "Recommended next"}</span>
            <h3>{recommendation.activity ? activityText(recommendation.activity, language).name : ""}</h3>
            <p>{translateClinicalRisk(recommendation.reason, language)}</p>
            <small>{recommendation.algorithm} · {recommendation.confidence}% {t.confidence || "confidence"}</small>
            {onPlay && <button className="primary" onClick={() => onPlay(recommendation.activity)}>{t.playRecommendedGame || "Play recommended game"} <ChevronRight /></button>}
          </aside>
          <div className="chart-explainer"><b>{t.howToReadThis || "How to read this"}</b><p>{t.chartExplainerText || "Higher lines mean stronger scores in completed games. Compare the colored lines to see which type of practice is changing."}</p></div>
        </div>
      )}
    </section>
  );
}

function ModelDecisionTimeline({
  decisions,
  patientName,
  language = "en",
  t = copy[language] || copy.en,
}: {
  decisions: ModelDecision[];
  patientName?: string;
  language?: string;
  t?: Record<string, string>;
}) {
  return (
    <section className="decision-panel" aria-labelledby="decision-panel-title">
      <div className="decision-heading">
        <div>
          <p className="eyebrow"><Brain /> {t.aiDecisionHistory || "AI decision history"}</p>
          <h2 id="decision-panel-title">
            {patientName ? `${patientName}${t.patientProgressChangesSuffix || "’s progress changes"}` : (t.whatChangedTitle || "What changed after each game")}
          </h2>
          <p>{t.whatChangedSubtitle || "See the score, level adjustment and reason used by the adaptive model."}</p>
        </div>
        <span className="model-badge">Random Forest</span>
      </div>
      {decisions.length ? (
        <div className="decision-list">
          {decisions.slice(0, 8).map((decision) => {
            const Icon = decision.delta < 0 ? TrendingDown : decision.delta === 0 ? Minus : TrendingUp;
            return (
              <article className={`decision-row ${decision.label}`} key={`${decision.id}-${decision.completedAt}`}>
                <span className="decision-icon"><Icon /></span>
                <div className="decision-main">
                  <div className="decision-title-line">
                    <div>
                      <h3>{activityText(decision.activity, language).name}</h3>
                      <time>{decision.completedAt && !isNaN(new Date(decision.completedAt).getTime()) ? new Date(decision.completedAt).toLocaleString(languageLocales[language] || "en-IN") : (t.recently || "Recently")}</time>
                    </div>
                    <span className={`decision-status ${decision.label}`}>{translateClinicalRisk(decision.title, language)}</span>
                  </div>
                  <div className="decision-metrics">
                    <span><small>{t.gameScore || "Game score"}</small><b>{decision.score}/100</b></span>
                    <span><small>{t.levelChange || "Level change"}</small><b>{decision.playedLevel} → {decision.nextLevel}</b></span>
                    <span><small>{t.modelConfidence || "Model confidence"}</small><b>{decision.confidence}%</b></span>
                  </div>
                  <p><strong>{t.whyReason || "Why:"}</strong> {translateClinicalRisk(decision.reason, language)}</p>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="decision-empty">
          <Brain />
          <div><b>{t.noDecisionsYet || "No AI decisions yet"}</b><p>{t.completeGamePrompt || "Complete a game to see why Neurovia keeps, raises or lowers its level."}</p></div>
        </div>
      )}
    </section>
  );
}
async function processImageFile(file: File): Promise<File> {
  if (typeof window === "undefined") return file;
  // Preserve gif under 4 MB
  if (file.type === "image/gif" && file.size <= 4 * 1024 * 1024) {
    return file;
  }

  const nameLower = file.name.toLowerCase();
  const isHeicOrHeif =
    nameLower.endsWith(".heic") ||
    nameLower.endsWith(".heif") ||
    (file.type || "").includes("heic") ||
    (file.type || "").includes("heif");

  let imageBitmap: ImageBitmap | HTMLImageElement | null = null;

  if (typeof createImageBitmap === "function") {
    try {
      imageBitmap = await createImageBitmap(file);
    } catch {
      // Fall back to HTMLImageElement
    }
  }

  if (!imageBitmap) {
    try {
      imageBitmap = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => {
          URL.revokeObjectURL(url);
          resolve(img);
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error("decode-failed"));
        };
        img.src = url;
      });
    } catch {
      if (isHeicOrHeif) {
        throw new Error(
          "Apple HEIC photos (.heic) cannot be converted directly by this browser. Please upload as JPEG, PNG, or WebP. (Tip: On iPhone, open the photo, tap Share > Save to Files as JPEG, or set Camera to 'Most Compatible')."
        );
      }
      throw new Error("Could not decode this image. Please select a valid JPEG, PNG, or WebP photo.");
    }
  }

  const maxDim = 2048;
  let width = imageBitmap.width;
  let height = imageBitmap.height;

  if (width > maxDim || height > maxDim) {
    if (width > height) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    if (file.size <= 4 * 1024 * 1024) return file;
    throw new Error("Image exceeds 4 MB. Please choose a smaller photo.");
  }

  ctx.drawImage(imageBitmap, 0, 0, width, height);

  const outputType =
    file.type === "image/png" && file.size < 2 * 1024 * 1024 ? "image/png" : "image/jpeg";
  const quality = 0.88;

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, outputType, quality);
  });

  if (!blob) {
    if (file.size <= 4 * 1024 * 1024) return file;
    throw new Error("Could not optimize photo. Please choose a photo under 4 MB.");
  }

  const newExt = outputType === "image/png" ? ".png" : ".jpg";
  const baseName = file.name.replace(/\.[^/.]+$/, "") || "photo";
  return new File([blob], `${baseName}${newExt}`, { type: outputType });
}

type PatientDetailsForm = PatientDetails & { preferred_language: string };

function PatientProfileSheet({
  open,
  setOpen,
  patientName,
  role,
  preferredLanguage,
  consentAccepted,
  details,
  token,
  connected,
  save,
  reload,
}: {
  open: boolean;
  setOpen: (value: boolean) => void;
  patientName: string;
  role: "patient" | "caregiver";
  preferredLanguage: string;
  consentAccepted: boolean;
  details: PatientDetails;
  token: string;
  connected: boolean;
  save: (details: PatientDetailsForm) => Promise<void>;
  reload: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<PatientDetailsForm>({
    ...details,
    preferred_language: preferredLanguage,
    callmebot_api_key: details.callmebot_api_key || (details.caregiver_notes?.match(/\[CALLMEBOT_KEY:(.*?)\]/)?.[1] ?? ""),
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const age = ageFromDate(draft.date_of_birth);

  useEffect(() => {
    if (open) {
      setDraft({
        ...details,
        preferred_language: preferredLanguage,
        callmebot_api_key: details.callmebot_api_key || (details.caregiver_notes?.match(/\[CALLMEBOT_KEY:(.*?)\]/)?.[1] ?? ""),
      });
      setMessage("");
    }
  }, [details, open, preferredLanguage]);

  useEffect(() => {
    let disposed = false;
    let objectUrl = "";
    if (!open || !details.profile_photo_key) {
      setPhotoUrl("");
      return;
    }
    fetch("/api/media?profile=1", { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => (response.ok ? response.blob() : null))
      .then((blob) => {
        if (!blob) return;
        objectUrl = URL.createObjectURL(blob);
        if (disposed) URL.revokeObjectURL(objectUrl);
        else setPhotoUrl(objectUrl);
      })
      .catch(() => setPhotoUrl(""));
    return () => {
      disposed = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [details.profile_photo_key, open, token]);

  const update = (key: keyof PatientDetailsForm, value: string | number | null) =>
    setDraft((current) => ({ ...current, [key]: value }));
  const photoPending = useRef(false);
  const uploadPhoto = async (file: File) => {
    if (photoPending.current) return;
    photoPending.current = true;
    setBusy(true);
    setMessage("");
    try {
      const optimized = await processImageFile(file);
      const form = new FormData();
      form.append("kind", "profile");
      form.append("file", optimized);
      const response = await fetch("/api/media", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": crypto.randomUUID() },
        body: form,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not upload photo");
      setMessage("Profile photo updated.");
      await reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not upload photo");
    } finally {
      photoPending.current = false;
      setBusy(false);
    }
  };
  const removePhoto = async () => {
    if (!window.confirm("Remove this profile photo?")) return;
    if (photoPending.current) return;
    photoPending.current = true;
    setBusy(true);
    try {
      const response = await fetch("/api/media?profile=1", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": crypto.randomUUID() },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not remove photo");
      setPhotoUrl("");
      setMessage("Profile photo removed.");
      await reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove photo");
    } finally {
      photoPending.current = false;
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="profile-sheet">
        <SheetHeader className="profile-sheet-header">
          <span className="profile-kicker"><ShieldCheck /> Private patient profile</span>
          <SheetTitle>Patient information</SheetTitle>
          <SheetDescription>
            {role === "caregiver"
              ? "Update the linked patient’s care details. Their name stays locked."
              : "Keep important care details together. Your name stays locked."}
          </SheetDescription>
        </SheetHeader>
        {!connected ? (
          <div className="profile-not-connected">
            <Link2 />
            <h3>Connect a patient first</h3>
            <p>Use the patient’s private Neurovia code, then return here to manage their information.</p>
          </div>
        ) : (
          <form
            className="profile-form"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              setMessage("");
              try {
                await save(draft);
                setMessage("Patient information saved securely.");
              } catch (error) {
                setMessage(error instanceof Error ? error.message : "Could not save patient information");
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="profile-sheet-scroll">
              <div className="profile-identity">
                <div className="profile-photo">
                  {photoUrl ? <img src={photoUrl} alt={`${patientName} profile`} /> : <CircleUserRound />}
                </div>
                <div>
                  <b>{patientName}</b>
                  <span>{role === "caregiver" ? "Linked patient" : "Patient account"}</span>
                  <div className="photo-actions">
                    <label className="photo-button">
                      <Camera /> {photoUrl ? "Change photo" : "Add photo"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif"
                        disabled={busy}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) void uploadPhoto(file);
                          event.currentTarget.value = "";
                        }}
                      />
                    </label>
                    {photoUrl && <button type="button" className="photo-remove" disabled={busy} onClick={removePhoto}>Remove</button>}
                  </div>
                </div>
              </div>
              <Tabs defaultValue="profile" className="profile-tabs">
                <TabsList aria-label="Patient information sections">
                  <TabsTrigger value="profile">My profile</TabsTrigger>
                  <TabsTrigger value="health">Health & visits</TabsTrigger>
                  <TabsTrigger value="care">Care & emergency</TabsTrigger>
                  <TabsTrigger value="preferences">Preferences & privacy</TabsTrigger>
                </TabsList>
                <TabsContent value="profile" className="profile-tab-content">
                  <div className="profile-section-intro"><CircleUserRound /><div><h3>Personal details</h3><p>Basic information used throughout the care space.</p></div></div>
                  <div className="profile-field-grid">
                    <InfoField label="Patient name" hint="Set when the account was created and cannot be changed">
                      <input value={patientName} readOnly aria-readonly="true" />
                    </InfoField>
                    <div className="info-field">
                      <span>Date of birth</span>
                      <DateOfBirthPicker
                        value={draft.date_of_birth}
                        disabled={Boolean(details.date_of_birth)}
                        onChange={(value) => update("date_of_birth", value)}
                      />
                      <small>
                        {details.date_of_birth
                          ? `${age === null ? "Age unavailable" : `${age} years old`} · saved permanently`
                          : "Choose the day, month and year · can be entered once"}
                      </small>
                    </div>
                    <InfoField label="Gender" hint={details.gender ? "Saved permanently" : "Can be selected once"}><select value={draft.gender} disabled={Boolean(details.gender)} onChange={(e) => update("gender", e.target.value)}><option value="">Select</option><option>Male</option><option>Female</option><option>Non-binary</option><option>Prefer not to say</option></select></InfoField>
                    <InfoField label="Blood group" hint={details.blood_group ? "Saved permanently" : "Can be selected once"}><select value={draft.blood_group} disabled={Boolean(details.blood_group)} onChange={(e) => update("blood_group", e.target.value)}><option value="">Select</option>{["A+","A-","B+","B-","AB+","AB-","O+","O-","Unknown"].map((group) => <option key={group}>{group}</option>)}</select></InfoField>
                    <InfoField label="Height (cm)" hint={details.height_cm !== null ? "Saved permanently" : "Can be entered once"}><input type="number" inputMode="numeric" min="50" max="250" value={draft.height_cm ?? ""} disabled={details.height_cm !== null} onChange={(e) => update("height_cm", e.target.value ? Number(e.target.value) : null)} /></InfoField>
                    <InfoField label="Weight (kg)"><input type="number" inputMode="numeric" min="10" max="350" value={draft.weight_kg ?? ""} onChange={(e) => update("weight_kg", e.target.value ? Number(e.target.value) : null)} /></InfoField>
                    <InfoField label="Preferred language"><select value={draft.preferred_language} onChange={(e) => update("preferred_language", e.target.value)}>{languages.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></InfoField>
                  </div>
                  <InfoTextarea label="Home address" value={draft.home_address} onChange={(value) => update("home_address", value)} />
                </TabsContent>
                <TabsContent value="health" className="profile-tab-content">
                  <div className="profile-section-intro"><Activity /><div><h3>Health and appointments</h3><p>Care information—not a diagnosis or replacement for medical records.</p></div></div>
                  <div className="profile-field-grid">
                    <InfoField label="Doctor’s name"><input value={draft.doctor_name} onChange={(e) => update("doctor_name", e.target.value)} placeholder="Dr. name" /></InfoField>
                    <InfoField label="Doctor’s phone"><input type="tel" inputMode="tel" value={draft.doctor_phone} onChange={(e) => update("doctor_phone", e.target.value)} placeholder="Phone number" /></InfoField>
                    <InfoField label="Hospital or clinic"><input value={draft.clinic_name} onChange={(e) => update("clinic_name", e.target.value)} /></InfoField>
                    <InfoField label="Last appointment"><input type="datetime-local" value={draft.last_appointment} onChange={(e) => update("last_appointment", e.target.value)} /></InfoField>
                    <InfoField label="Upcoming appointment"><input type="datetime-local" value={draft.next_appointment} onChange={(e) => update("next_appointment", e.target.value)} /></InfoField>
                  </div>
                  <InfoTextarea label="Medicines and timings" value={draft.medications} onChange={(value) => update("medications", value)} placeholder="Medicine, dose and time" />
                  <InfoTextarea label="Allergies" value={draft.allergies} onChange={(value) => update("allergies", value)} placeholder="Food or medicine allergies" />
                  <InfoTextarea label="Important medical conditions" value={draft.medical_conditions} onChange={(value) => update("medical_conditions", value)} />
                  <InfoTextarea label="Hearing, eyesight or mobility support" value={draft.accessibility_needs} onChange={(value) => update("accessibility_needs", value)} />
                </TabsContent>
                <TabsContent value="care" className="profile-tab-content">
                  <div className="profile-section-intro"><HeartHandshake /><div><h3>Caregiver and emergency</h3><p>People and instructions to use when help is needed.</p></div></div>
                  <div className="profile-field-grid">
                    <InfoField label="Primary caretaker"><input value={draft.caregiver_name} onChange={(e) => update("caregiver_name", e.target.value)} /></InfoField>
                    <InfoField label="Caretaker WhatsApp phone" hint="Include country code without + (e.g. 919876543210)"><input type="tel" inputMode="tel" value={draft.caregiver_phone} onChange={(e) => update("caregiver_phone", e.target.value)} placeholder="e.g. 919876543210" /></InfoField>
                    <InfoField label="CallMeBot WhatsApp API Key" hint="For 1-click silent background WhatsApp SOS"><input value={draft.callmebot_api_key || ""} onChange={(e) => update("callmebot_api_key", e.target.value)} placeholder="e.g. 123456" /></InfoField>
                    <InfoField label="Secondary emergency phone"><input type="tel" inputMode="tel" value={draft.emergency_contact_phone} onChange={(e) => update("emergency_contact_phone", e.target.value)} /></InfoField>
                  </div>
                  <div className="callmebot-setup-callout">
                    <Sparkles />
                    <div>
                      <b>Emergency WhatsApp Alerts:</b>
                      <p>
                        Enter your caretaker WhatsApp phone number above. When the patient taps <b>🚨 SOS</b>, Neurovia automatically provides an instant 1-tap WhatsApp alert with live Google Maps GPS coordinates directly to your phone.
                        <br />
                        <i>(Optional) If you use an automated gateway key from <a href="https://www.callmebot.com/blog/free-api-whatsapp-messages/" target="_blank" rel="noreferrer">CallMeBot.com ↗</a>, enter it above for silent background dispatch.</i>
                      </p>
                    </div>
                  </div>
                  <InfoTextarea label="Emergency instructions" value={draft.emergency_instructions} onChange={(value) => update("emergency_instructions", value)} placeholder="Who to call first and what the caregiver should know" />
                  {(draft.caregiver_phone || draft.emergency_contact_phone) && (
                    <div className="quick-call-row">
                      {draft.caregiver_phone && <a href={`tel:${draft.caregiver_phone}`}><Phone /> Call caretaker</a>}
                      {draft.emergency_contact_phone && <a href={`tel:${draft.emergency_contact_phone}`}><Phone /> Call emergency contact</a>}
                    </div>
                  )}
                </TabsContent>
                <TabsContent value="preferences" className="profile-tab-content">
                  <div className="profile-section-intro"><Sparkles /><div><h3>Personal-care preferences</h3><p>These details help caregivers and the personal assistant respond more personally.</p></div></div>
                  <div className="profile-field-grid">
                    <InfoField label="Favourite activities"><input value={draft.favorite_activities} onChange={(e) => update("favorite_activities", e.target.value)} /></InfoField>
                    <InfoField label="Favourite food"><input value={draft.favorite_food} onChange={(e) => update("favorite_food", e.target.value)} /></InfoField>
                    <InfoField label="Favourite music"><input value={draft.favorite_music} onChange={(e) => update("favorite_music", e.target.value)} /></InfoField>
                  </div>
                  <InfoTextarea label="Normal daily routine" value={draft.daily_routine} onChange={(value) => update("daily_routine", value)} />
                  <InfoTextarea label="What makes the patient comfortable" value={draft.comfort_notes} onChange={(value) => update("comfort_notes", value)} />
                  <InfoTextarea label="Things that may cause confusion or distress" value={draft.distress_triggers} onChange={(value) => update("distress_triggers", value)} />
                  <InfoTextarea label="How to help me" value={draft.help_instructions} onChange={(value) => update("help_instructions", value)} />
                  <InfoTextarea label="Caregiver notes" value={draft.caregiver_notes} onChange={(value) => update("caregiver_notes", value)} />
                  <div className="profile-privacy-card">
                    <ShieldCheck />
                    <div>
                      <h3>Privacy and account</h3>
                      <p>Only this patient and their connected caregiver can open these details.</p>
                      <span className={consentAccepted ? "consent-ok" : "consent-needed"}>{consentAccepted ? "Supportive-care consent recorded" : "Consent needs attention"}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const exportableDetails = Object.fromEntries(
                          Object.entries(draft).filter(([key]) => !["profile_photo_key", "updated_by"].includes(key)),
                        );
                        const exportData = { patient_name: patientName, exported_at: new Date().toISOString(), ...exportableDetails };
                        const url = URL.createObjectURL(new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" }));
                        const anchor = document.createElement("a");
                        anchor.href = url;
                        anchor.download = "neurovia-patient-information.json";
                        anchor.click();
                        setTimeout(() => URL.revokeObjectURL(url), 1000);
                      }}
                    >Download my data</button>
                  </div>
                </TabsContent>
              </Tabs>
              {details.updated_at && <p className="profile-updated">Last updated {new Date(details.updated_at).toLocaleString()}</p>}
            </div>
            <div className="profile-savebar">
              <span aria-live="polite">{message}</span>
              <button className="primary" type="submit" disabled={busy} aria-busy={busy}>{busy ? "Saving…" : "Save patient information"}</button>
            </div>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}

function SosEmergencyModal({
  open,
  setOpen,
  patientName,
  onSosDispatched,
  post,
  fallbackPhone,
  fallbackName,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  patientName: string;
  onSosDispatched?: () => void;
  post: (data: Record<string, unknown>) => Promise<any>;
  fallbackPhone?: string;
  fallbackName?: string;
}) {
  const [countdown, setCountdown] = useState<number>(3);
  const [status, setStatus] = useState<"countdown" | "sending" | "sent" | "error">("countdown");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [result, setResult] = useState<{
    silentDispatched?: boolean;
    sentSilently?: boolean;
    status?: string;
    error?: string;
    recipientName?: string;
    recipientPhone?: string;
    targetPhone?: string;
    whatsappUrl?: string;
    whatsappDirectUrl?: string;
    phoneUrl?: string;
    phoneDialerUrl?: string;
    mapsUrl?: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    if (!open) return;
    setStatus("countdown");
    setCountdown(3);
    setResult(null);
    setErrorMsg("");

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => {
          // Geolocation unavailable or denied
        },
        { timeout: 3500, enableHighAccuracy: true }
      );
    }
  }, [open]);

  useEffect(() => {
    if (!open || status !== "countdown") return;
    if (countdown <= 0) {
      void triggerDispatch();
      return;
    }
    const timer = setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [open, status, countdown]);

  const triggerDispatch = async () => {
    setStatus("sending");
    try {
      const resp = (await post({
        action: "sos:trigger",
        coords: coords || undefined,
        message: `${patientName} triggered an Emergency SOS alert in Neurovia.`,
      })) as {
        silentDispatched?: boolean;
        sentSilently?: boolean;
        status?: string;
        error?: string;
        recipientName?: string;
        recipientPhone?: string;
        targetPhone?: string;
        whatsappUrl?: string;
        whatsappDirectUrl?: string;
        phoneUrl?: string;
        phoneDialerUrl?: string;
        mapsUrl?: string;
      };

      setResult(resp);
      setStatus("sent");
      if (onSosDispatched) onSosDispatched();
    } catch (err: unknown) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Failed to trigger emergency alert");
    }
  };

  const handleCancel = () => {
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val && status === "sending") return;
        setOpen(val);
      }}
    >
      <DialogContent className="sos-modal-content" aria-describedby="sos-modal-desc">
        <DialogHeader>
          <div className="sos-header-badge">
            <span className="sos-badge-icon">🚨</span>
            <div>
              <DialogTitle className="sos-title">Emergency SOS Alert</DialogTitle>
              <DialogDescription id="sos-modal-desc" className="sos-description">
                Notifying your connected caretaker immediately
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {status === "countdown" && (
          <div className="sos-countdown-view">
            <div className="sos-countdown-circle">
              <span className="sos-countdown-number">{countdown}</span>
              <span className="sos-countdown-label">seconds</span>
            </div>
            <p className="sos-status-text">
              Emergency alert sending automatically in <b>{countdown}s</b>.
            </p>
            {coords && (
              <p className="sos-coords-pill">
                <MapPin className="sos-mini-icon" /> Live GPS: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
              </p>
            )}
            <div className="sos-button-group">
              <button
                type="button"
                className="sos-send-now-btn"
                onClick={() => void triggerDispatch()}
              >
                🚨 Send Alert Now
              </button>
              <button
                type="button"
                className="sos-cancel-btn"
                onClick={handleCancel}
              >
                Cancel Alert
              </button>
            </div>
          </div>
        )}

        {status === "sending" && (
          <div className="sos-sending-view">
            <div className="sos-pulse-ring" />
            <p className="sos-status-text">
              Contacting caretaker & logging emergency safety alert…
            </p>
            <p className="sos-sub-text">Please keep this window open.</p>
          </div>
        )}

        {status === "sent" && result && (() => {
          const isSilent = Boolean(result.silentDispatched || result.sentSilently);
          const waUrl = result.whatsappUrl || result.whatsappDirectUrl;
          const phoneUrl = result.phoneUrl || result.phoneDialerUrl;
          const phoneNum = result.recipientPhone || result.targetPhone;
          const caretakerName = result.recipientName || "Caretaker";

          return (
            <div className="sos-sent-view">
              {isSilent ? (
                <div className="sos-success-card">
                  <div className="sos-success-icon">✅</div>
                  <h3>Emergency Alert Sent Silently!</h3>
                  <p>
                    A direct emergency alert was dispatched to{" "}
                    <b>{caretakerName}</b>{" "}
                    {phoneNum ? `(${phoneNum})` : ""}.
                  </p>
                </div>
              ) : (
                <div className="sos-warning-card">
                  <div className="sos-warning-icon">⚠️</div>
                  <h3>Emergency Alert Status</h3>
                  <p>
                    {result.error
                      ? result.error
                      : `Alert recorded for ${caretakerName}. Use quick action below if urgent:`}
                  </p>
                  <p className="sos-sub-text">
                    Tap below to contact your caretaker immediately:
                  </p>
                </div>
              )}

              {result.mapsUrl && (
                <a
                  href={result.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sos-map-pill"
                >
                  <MapPin className="sos-mini-icon" /> View Live Location on Google Maps ↗
                </a>
              )}

              <div className="sos-action-buttons">
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`sos-action-btn ${isSilent ? "wa-btn" : "wa-primary-btn"}`}
                  >
                    <MessageCircle className="sos-mini-icon" />{" "}
                    {isSilent ? "Open WhatsApp Chat" : "🟢 Send WhatsApp Message (1-Click)"}
                  </a>
                )}
                {phoneUrl && (
                  <a
                    href={phoneUrl}
                    className="sos-action-btn phone-btn"
                  >
                    <Phone className="sos-mini-icon" /> Call Caretaker ({phoneNum || ""})
                  </a>
                )}
              </div>

              {!isSilent && (
                <div className="sos-tip-box">
                  💡 <b>Emergency Contact:</b> Tap the green WhatsApp button above to send the pre-filled emergency alert with live GPS coordinates, or tap Call Caretaker to speak immediately.
                </div>
              )}

              <button
                type="button"
                className="sos-close-btn"
                onClick={() => setOpen(false)}
              >
                Close
              </button>
            </div>
          );
        })()}

        {status === "error" && (() => {
          const isNetworkError =
            errorMsg.toLowerCase().includes("load failed") ||
            errorMsg.toLowerCase().includes("failed to fetch") ||
            errorMsg.toLowerCase().includes("network");
          const phone = (fallbackPhone || "").replace(/[^0-9]/g, "");
          const waUrl = phone ? `https://wa.me/${phone}?text=${encodeURIComponent(`EMERGENCY: ${patientName} needs immediate assistance!`)}` : "";
          const telUrl = phone ? `tel:+${phone}` : "";

          return (
            <div className="sos-error-view">
              <div className="sos-warning-card">
                <div className="sos-warning-icon">⚠️</div>
                <h3>Emergency Alert Note</h3>
                <p>
                  {isNetworkError
                    ? "Network connection was interrupted during dispatch. Your automated SMS alert may have already been dispatched. You can tap Call or WhatsApp below to reach your caretaker immediately."
                    : errorMsg}
                </p>
                {isNetworkError && (
                  <small style={{ display: "block", marginTop: "6px", color: "var(--color-fg-muted, #64748b)" }}>
                    Diagnostic: {errorMsg}
                  </small>
                )}
              </div>

              {phone && (
                <div className="sos-action-buttons" style={{ marginTop: "12px", marginBottom: "12px" }}>
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sos-action-btn wa-primary-btn"
                    >
                      <MessageCircle className="sos-mini-icon" /> 🟢 Send WhatsApp Message (1-Click)
                    </a>
                  )}
                  {telUrl && (
                    <a href={telUrl} className="sos-action-btn phone-btn">
                      <Phone className="sos-mini-icon" /> Call Caretaker ({fallbackName ? `${fallbackName}: ` : ""}{phone})
                    </a>
                  )}
                </div>
              )}

              <div className="sos-action-buttons">
                <button
                  type="button"
                  className="sos-send-now-btn"
                  onClick={() => void triggerDispatch()}
                >
                  Try Again
                </button>
                <button
                  type="button"
                  className="sos-close-btn"
                  onClick={() => setOpen(false)}
                >
                  Close
                </button>
              </div>
            </div>
          );
        })()}
      </DialogContent>
    </Dialog>
  );
}

function InfoField({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="info-field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

function DateOfBirthPicker({ value, disabled, onChange }: { value: string; disabled: boolean; onChange: (value: string) => void }) {
  const parsed = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const [year, setYear] = useState(parsed?.[1] ?? "");
  const [month, setMonth] = useState(parsed ? String(Number(parsed[2])) : "");
  const [day, setDay] = useState(parsed ? String(Number(parsed[3])) : "");
  const today = useMemo(() => new Date(), []);
  const years = useMemo(
    () => Array.from({ length: today.getFullYear() - 1899 }, (_, index) => today.getFullYear() - index),
    [today],
  );
  const months = useMemo(
    () => Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat("en-IN", { month: "long" }).format(new Date(2000, index, 1))),
    [],
  );

  useEffect(() => {
    const next = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    setYear(next?.[1] ?? "");
    setMonth(next ? String(Number(next[2])) : "");
    setDay(next ? String(Number(next[3])) : "");
  }, [value]);

  const lastSelectableDay = (nextYear: string, nextMonth: string) => {
    if (!nextYear || !nextMonth) return 31;
    const monthLength = new Date(Number(nextYear), Number(nextMonth), 0).getDate();
    const isCurrentMonth = Number(nextYear) === today.getFullYear() && Number(nextMonth) === today.getMonth() + 1;
    return isCurrentMonth ? Math.min(monthLength, today.getDate()) : monthLength;
  };

  const commit = (nextYear: string, nextMonth: string, nextDay: string) => {
    if (!nextYear || !nextMonth || !nextDay) return;
    const safeDay = Math.min(Number(nextDay), lastSelectableDay(nextYear, nextMonth));
    if (safeDay !== Number(nextDay)) setDay(String(safeDay));
    onChange(`${nextYear}-${nextMonth.padStart(2, "0")}-${String(safeDay).padStart(2, "0")}`);
  };

  const changeYear = (nextYear: string) => {
    let nextMonth = month;
    let nextDay = day;
    if (Number(nextYear) === today.getFullYear() && Number(nextMonth) > today.getMonth() + 1) {
      nextMonth = "";
      nextDay = "";
      setMonth("");
      setDay("");
    } else if (nextDay) {
      nextDay = String(Math.min(Number(nextDay), lastSelectableDay(nextYear, nextMonth)));
      setDay(nextDay);
    }
    setYear(nextYear);
    commit(nextYear, nextMonth, nextDay);
  };

  const changeMonth = (nextMonth: string) => {
    let nextDay = day;
    if (nextDay) {
      nextDay = String(Math.min(Number(nextDay), lastSelectableDay(year, nextMonth)));
      setDay(nextDay);
    }
    setMonth(nextMonth);
    commit(year, nextMonth, nextDay);
  };

  const dayCount = lastSelectableDay(year, month);
  const formattedDate = year && month && day
    ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" }).format(new Date(Number(year), Number(month) - 1, Number(day)))
    : "";

  return (
    <div className="dob-control">
      <div className="dob-picker" role="group" aria-label="Date of birth">
        <div className="dob-part">
          <span aria-hidden="true">Day</span>
          <select aria-label="Birth day" value={day} disabled={disabled || !month || !year} onChange={(event) => { setDay(event.target.value); commit(year, month, event.target.value); }}>
            <option value="">Day</option>
            {Array.from({ length: dayCount }, (_, index) => index + 1).map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        <div className="dob-part">
          <span aria-hidden="true">Month</span>
          <select aria-label="Birth month" value={month} disabled={disabled || !year} onChange={(event) => changeMonth(event.target.value)}>
            <option value="">Month</option>
            {months.map((name, index) => (
              <option key={name} value={index + 1} disabled={Number(year) === today.getFullYear() && index > today.getMonth()}>{name}</option>
            ))}
          </select>
        </div>
        <div className="dob-part">
          <span aria-hidden="true">Year</span>
          <select aria-label="Birth year" value={year} disabled={disabled} onChange={(event) => changeYear(event.target.value)}>
            <option value="">Year</option>
            {years.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
      </div>
      {formattedDate && <output className="dob-preview" aria-live="polite">Selected: {formattedDate}</output>}
    </div>
  );
}

function InfoTextarea({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  return <label className="info-field info-textarea"><span>{label}</span><textarea rows={3} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} /></label>;
}

function ageFromDate(value: string) {
  if (!value) return null;
  const birth = new Date(`${value}T00:00:00`);
  if (Number.isNaN(birth.getTime()) || birth > new Date()) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (today.getMonth() < birth.getMonth() || (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age -= 1;
  return age;
}

function Setup({
  open,
  t,
  role,
  setRole,
  language,
  setLanguage,
  consent,
  setConsent,
  save,
  term,
  condition = "dementia",
}: {
  open: boolean;
  t: Record<string, string>;
  role: "patient" | "caregiver" | "doctor";
  setRole: (v: "patient" | "caregiver" | "doctor") => void;
  language: string;
  setLanguage: (v: string) => void;
  consent: boolean;
  setConsent: (v: boolean) => void;
  save: () => Promise<void>;
  term?: ConditionTerminology;
  condition?: ConditionType;
}) {
  const [saving, setSaving] = useState(false);
  const continueSetup = async () => {
    if (saving || !consent) return;
    setSaving(true);
    try { await save(); } finally { setSaving(false); }
  };
  return (
    <Dialog open={open}>
      <DialogContent showCloseButton={false} className="setup-dialog">
        <DialogHeader>
          <span className="dialog-icon">
            <HeartHandshake />
          </span>
          <DialogTitle>{t.role}</DialogTitle>
          <DialogDescription>
            Choose your role. This controls what you can see and change.
          </DialogDescription>
        </DialogHeader>
        <div className="role-grid">
          <button
            className={role === "patient" ? "selected" : ""}
            onClick={() => setRole("patient")}
          >
            <CircleUserRound />
            <b>{term?.patientRole || t.patient}</b>
            <small>Activities, reminders and your private code</small>
          </button>
          <button
            className={role === "caregiver" ? "selected" : ""}
            onClick={() => setRole("caregiver")}
          >
            <HeartHandshake />
            <b>{term?.caregiverRole || t.caregiver}</b>
            <small>Connect and support a patient</small>
          </button>
          <button
            className={role === "doctor" ? "selected" : ""}
            onClick={() => setRole("doctor")}
          >
            <Stethoscope />
            <b>{condition === "adhd" ? "I am an ADHD specialist" : "I am a doctor"}</b>
            <small>Manage patients, appointments and consultations</small>
          </button>
        </div>
        <label className="field">
          <span>Preferred language</span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            {languages.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <label className="consent">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          <span>{t.consent}</span>
        </label>
        <button className="primary" disabled={!consent || saving} aria-busy={saving} onClick={() => void continueSetup()}>
          {saving ? "Saving…" : t.continue}
          <ChevronRight />
        </button>
      </DialogContent>
    </Dialog>
  );
}
function ReminderDialog({
  open,
  setOpen,
  save,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  save: (f: Record<string, string>) => Promise<void>;
}) {
  const [title, setTitle] = useState(""),
    [dueAt, setDueAt] = useState(""),
    [note, setNote] = useState(""),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a gentle reminder</DialogTitle>
          <DialogDescription>
            The patient and connected caregiver will both see it.
          </DialogDescription>
        </DialogHeader>
        <label className="field">
          <span>Reminder</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Morning medicine"
            maxLength={100}
          />
        </label>
        <label className="field">
          <span>Date and time</span>
          <input
            type="datetime-local"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
          />
        </label>
        <label className="field">
          <span>Helpful note</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="After breakfast"
            maxLength={240}
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button
          className="primary"
          disabled={!title || !dueAt || saving}
          aria-busy={saving}
          onClick={async () => {
            if (saving) return;
            setSaving(true);
            setError("");
            try {
              await save({
                title,
                dueAt: new Date(dueAt).toISOString(),
                note,
                type: "general",
              });
              setTitle("");
              setDueAt("");
              setNote("");
            } catch (e) {
              setError(e instanceof Error ? e.message : "Could not save");
            } finally {
              setSaving(false);
            }
          }}
        >
          {saving ? "Creating reminder…" : "Save reminder"}
        </button>
      </DialogContent>
    </Dialog>
  );
}
function LinkDialog({
  open,
  setOpen,
  save,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  save: (c: string) => Promise<void>;
}) {
  const [code, setCode] = useState(""),
    [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connect a patient</DialogTitle>
          <DialogDescription>
            Enter the private code shown in the patient’s Neurovia account. The patient must approve your request before you can access their records.
          </DialogDescription>
        </DialogHeader>
        <label className="field">
          <span>Patient code</span>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="NV-ABC123"
          />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button
          className="primary"
          disabled={code.length < 5 || saving}
          aria-busy={saving}
          onClick={async () => {
            if (saving) return;
            setSaving(true);
            setError("");
            try {
              await save(code);
            } catch (e) {
              setError(e instanceof Error ? e.message : "Code not found");
            } finally {
              setSaving(false);
            }
          }}
        >
          {saving ? "Sending request…" : "Request access"}
        </button>
      </DialogContent>
    </Dialog>
  );
}
function CareToolkit({
  open,
  setOpen,
  token,
  cognitive,
  language,
  requestedTab,
  setRequestedTab,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  token: string;
  cognitive: Cognitive;
  language: string;
  requestedTab: CareToolkitTab;
  setRequestedTab: (tab: CareToolkitTab) => void;
}) {
  const t = copy[language] || copy.en;
  const tab = requestedTab;
  const [memories, setMemories] = useState<MemoryItem[]>([]),
    [family, setFamily] = useState<FamilyMember[]>([]),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [photoSuccess, setPhotoSuccess] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [title, setTitle] = useState(""),
    [description, setDescription] = useState(""),
    [happenedOn, setHappenedOn] = useState(""),
    [familyMember, setFamilyMember] = useState(""),
    [file, setFile] = useState<File | null>(null),
    [question, setQuestion] = useState(""),
    [answer, setAnswer] = useState("");
  const [personName, setPersonName] = useState(""),
    [relationship, setRelationship] = useState(""),
    [notes, setNotes] = useState("");
  const recorder = useRef<MediaRecorder | null>(null),
    chunks = useRef<Blob[]>([]);
  const [recording, setRecording] = useState(false);
  const [listening, setListening] = useState(false);
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [assistantMode, setAssistantMode] = useState<"private" | "online">("private");
  const recognition = useRef<SpeechRecognizer | null>(null);
  const busyRef = useRef(false);
  const headers = { Authorization: `Bearer ${token}` };
  const load = async (freshToken?: string) => {
    let activeToken = freshToken || token;
    try {
      if (!freshToken) {
        const { data } = await supabase.auth.getSession();
        if (data?.session?.access_token) activeToken = data.session.access_token;
      }
    } catch {}
    const r = await fetch("/api/media", {
      headers: { Authorization: `Bearer ${activeToken}` },
      cache: "no-store",
    });
    if (r.ok) {
      const d = await r.json().catch(() => ({}));
      setMemories(d.memories || []);
      setFamily(d.family || []);
    }
  };
  useEffect(() => {
    if (open) void load();
    return () => { void recognition.current?.destroy(); };
  }, [open]);
  const upload = async (selected = file, kind: "photo" | "voice" = "photo") => {
    if (!selected || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setPhotoError("");
    setPhotoSuccess(false);
    setMessage("");
    try {
      let fileToUpload = selected;
      if (kind === "photo") {
        setOptimizing(true);
        try {
          fileToUpload = await processImageFile(selected);
        } finally {
          setOptimizing(false);
        }
      }
      let activeToken = token;
      try {
        const { data } = await supabase.auth.getSession();
        if (data?.session?.access_token) activeToken = data.session.access_token;
      } catch {}

      const form = new FormData();
      form.set("file", fileToUpload);
      form.set("kind", kind);
      form.set("title", (title || selected.name.replace(/\.[^/.]+$/, "")).slice(0, 100));
      form.set("description", description);
      form.set("happenedOn", happenedOn);
      form.set("familyMember", familyMember);

      let r = await fetch("/api/media", {
        method: "POST",
        headers: { Authorization: `Bearer ${activeToken}`, "Idempotency-Key": crypto.randomUUID() },
        body: form,
      });

      if (r.status === 401) {
        try {
          const { data, error: refreshError } = await supabase.auth.refreshSession();
          if (!refreshError && data?.session?.access_token) {
            activeToken = data.session.access_token;
            r = await fetch("/api/media", {
              method: "POST",
              headers: { Authorization: `Bearer ${activeToken}`, "Idempotency-Key": crypto.randomUUID() },
              body: form,
            });
          }
        } catch {}
      }

      const d = await r.json().catch(() => ({ error: r.statusText || t.couldNotSave }));
      if (!r.ok) throw new Error(d.error || t.couldNotSave);

      setMessage(t.savedPrivately);
      setPhotoSuccess(true);
      await load(activeToken);
    } catch (error) {
      const msg = error instanceof Error ? error.message : t.couldNotSave;
      setPhotoError(msg);
      setMessage(msg);
    } finally {
      setOptimizing(false);
      busyRef.current = false;
      setBusy(false);
    }
  };
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunks.current = [];
      mr.ondataavailable = (e) => chunks.current.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks.current, {
          type: mr.mimeType || "audio/webm",
        });
        await upload(
          new File([blob], `voice-${Date.now()}.webm`, { type: blob.type }),
          "voice",
        );
      };
      recorder.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      setMessage(t.micNeeded);
    }
  };
  const stopRecording = () => {
    recorder.current?.stop();
    setRecording(false);
  };
  const localAnswer = (rawQuestion: string) => {
    const isHindi = language === "hi";
    const q = rawQuestion.toLowerCase();
    const urgent = [
      "suicide", "kill myself", "hurt myself", "self harm", "end my life",
      "आत्महत्या", "खुद को मार", "मर जाना", "जीना नहीं",
    ].some((phrase) => q.includes(phrase));
    if (urgent) {
      return isHindi
        ? "मुझे बहुत दुख है कि आप ऐसा महसूस कर रहे हैं। कृपया अभी अकेले न रहें। किसी भरोसेमंद परिवारजन या देखभालकर्ता को तुरंत बुलाएँ और यदि तत्काल खतरा हो तो स्थानीय आपातकालीन सेवा से संपर्क करें।"
        : "I’m really sorry you’re feeling this way. Please do not stay alone. Call a trusted family member or caregiver now, and contact local emergency services if you may be in immediate danger.";
    }
    const people = family
        .map(
          (f) =>
            `${f.name} is your ${f.relationship}${f.notes ? `, ${f.notes}` : ""}`,
        )
        .join(". "),
      matching = memories
        .filter((m) =>
          `${m.title} ${m.description} ${m.family_member}`
            .toLowerCase()
            .split(" ")
            .some((w) => w.length > 3 && q.includes(w)),
        )
        .slice(0, 3);
    return matching.length
        ? `${isHindi ? "मुझे ये निजी यादें मिलीं" : "I found these personal memories"}: ${matching.map((m) => m.title).join(", ")}. ${matching
            .map((m) => m.description)
            .filter(Boolean)
            .join(" ")}`
        : people
          ? isHindi
            ? `आपकी निजी पारिवारिक जानकारी के अनुसार: ${people}। आप किसी नाम, उत्सव, स्थान या वर्ष के बारे में पूछ सकते हैं।`
            : `From your private family information: ${people}. You can ask me about a name, celebration, place, or year.`
          : isHindi
            ? "मैं आपकी बात सुन रहा हूँ। मेरे पास अभी पर्याप्त निजी जानकारी नहीं है। परिवार का सदस्य, फोटो का विवरण या आवाज़ की याद जोड़ें, ताकि मैं अधिक व्यक्तिगत उत्तर दे सकूँ।"
            : "I’m listening. I don’t have enough personal information yet. Add a family member, photo caption, or voice memory so I can answer more personally.";
  };
  const speakAnswer = (text: string) => {
    const locale = ({ hi: "hi-IN", as: "as-IN", bn: "bn-IN", mni: "mni-IN" } as Record<string, string>)[language] || "en-IN";
    void getSpeechSynthesizer().speak(text, { locale, rate: 0.92 });
  };
  const ask = async (spokenQuestion = question) => {
    const clean = spokenQuestion.trim();
    if (!clean) return;
    setAssistantBusy(true);
    let nextAnswer = "";
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { ...headers, "content-type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ question: clean, language }),
      });
      const data = await response.json();
      if (response.ok && data.answer) {
        nextAnswer = data.answer;
        setAssistantMode(data.mode === "online" ? "online" : "private");
      } else {
        nextAnswer = localAnswer(clean);
        setAssistantMode("private");
      }
    } catch {
      nextAnswer = localAnswer(clean);
      setAssistantMode("private");
    } finally {
      setAnswer(nextAnswer);
      setAssistantBusy(false);
      speakAnswer(nextAnswer);
    }
  };
  const toggleListening = async () => {
    if (listening) {
      await recognition.current?.stop();
      setListening(false);
      return;
    }
    const locale = ({ hi: "hi-IN", as: "as-IN", bn: "bn-IN", mni: "mni-IN" } as Record<string, string>)[language] || "en-IN";
    try {
      await recognition.current?.destroy();
      const instance = await createSpeechRecognizer("browser", locale);
      instance.onTranscript(({ text: transcript, final }) => {
        if (!final) return;
      setQuestion(transcript);
      setListening(false);
      if (transcript) void ask(transcript);
      });
      instance.onError((error) => { setListening(false); setMessage(error.message); });
      instance.onStatus((nextStatus) => { if (nextStatus.startsWith("Stopped")) setListening(false); });
      recognition.current = instance;
      setMessage("");
      setListening(true);
      await instance.start();
    } catch {
      setListening(false);
      setMessage(t.voiceCouldNotStart);
    }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="toolkit-dialog">
        <DialogHeader>
          <DialogTitle>{t.lifeStory}</DialogTitle>
          <DialogDescription>{t.lifeStoryIntro}</DialogDescription>
        </DialogHeader>
        <div className="tool-tabs" role="tablist">
          {(
            [
              ["memories", Images, t.photos],
              ["voice", Mic, t.voice],
              ["family", Users, t.family],
              ["assistant", MessageCircle, t.myAI],
              ["privacy", LockKeyhole, t.privacyTab],
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              aria-label={`${label} tab`}
              className={tab === id ? "active" : ""}
              onClick={() => setRequestedTab(id)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </div>
        {tab === "memories" && (
          <div className="tool-panel">
            <div className="upload-card">
              <Upload />
              <h3>{t.addMoment}</h3>
              <p>{t.momentHelp}</p>
              <label className="field">
                <span>{t.photo}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif"
                  onChange={async (e) => {
                    const selected = e.target.files?.[0] || null;
                    setPhotoError("");
                    setPhotoSuccess(false);
                    if (!selected) {
                      setFile(null);
                      return;
                    }
                    const nameLower = selected.name.toLowerCase();
                    const isHeic = nameLower.endsWith(".heic") || nameLower.endsWith(".heif") || (selected.type || "").includes("heic") || (selected.type || "").includes("heif");
                    if (isHeic) {
                      try {
                        setOptimizing(true);
                        const processed = await processImageFile(selected);
                        setFile(processed);
                        if (!title) setTitle(selected.name.replace(/\.[^/.]+$/, ""));
                      } catch (err) {
                        setFile(null);
                        setPhotoError(err instanceof Error ? err.message : "Apple HEIC photos (.heic) are not supported by this browser. Please upload as JPEG, PNG, or WebP.");
                      } finally {
                        setOptimizing(false);
                      }
                    } else {
                      setFile(selected);
                      if (!title) setTitle(selected.name.replace(/\.[^/.]+$/, ""));
                    }
                  }}
                />
              </label>
              <p className="photo-format-hint">
                Supported formats: <strong>JPEG, PNG, WebP, GIF</strong> (max 4 MB). iPhone photos are auto-optimized when possible.
              </p>
              <label className="field">
                <span>{t.memoryTitle}</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.memoryTitlePlaceholder}
                />
              </label>
              <div className="two-fields">
                <label className="field">
                  <span>{t.dateYear}</span>
                  <input
                    type="date"
                    value={happenedOn}
                    onChange={(e) => setHappenedOn(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>{t.whoHere}</span>
                  <input
                    value={familyMember}
                    onChange={(e) => setFamilyMember(e.target.value)}
                    placeholder={t.whoHerePlaceholder}
                  />
                </label>
              </div>
              <label className="field">
                <span>{t.whatHappened}</span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.storyPlaceholder}
                />
              </label>
              {photoError && (
                <div className="form-alert error" role="alert">
                  <span>⚠️</span>
                  <span>{photoError}</span>
                </div>
              )}
              {photoSuccess && (
                <div className="form-alert success" role="status">
                  <span>✓</span>
                  <span>{t.savedPrivately}</span>
                </div>
              )}
              <button
                className="primary big-action"
                disabled={!file || busy || optimizing}
                aria-busy={busy || optimizing}
                onClick={() => upload()}
              >
                {optimizing ? "Optimizing photo…" : busy ? t.saving : t.savePhoto}
              </button>
            </div>
            <MemoryList
              items={memories.filter((m) => m.kind === "photo")}
              token={token}
              t={t}
            />
          </div>
        )}
        {tab === "voice" && (
          <div className="tool-panel">
            <div className="upload-card">
              <Mic />
              <h3>{t.recordVoice}</h3>
              <p>{t.recordVoiceHelp}</p>
              <label className="field">
                <span>{t.recordingTitle}</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.recordingPlaceholder}
                />
              </label>
              <label className="field">
                <span>{t.helpfulContext}</span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.contextPlaceholder}
                />
              </label>
              <button
                className={`primary big-action ${recording ? "recording" : ""}`}
                disabled={busy}
                aria-busy={busy}
                onClick={recording ? stopRecording : startRecording}
              >
                {busy ? t.saving : recording ? t.stopSave : t.startRecording}
              </button>
              <label className="secondary upload-file">
                <Upload /> {t.chooseAudio}
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) upload(f, "voice");
                  }}
                />
              </label>
            </div>
            <MemoryList
              items={memories.filter((m) => m.kind === "voice")}
              token={token}
              t={t}
            />
          </div>
        )}
        {tab === "family" && (
          <div className="tool-panel">
            <div className="upload-card">
              <Users />
              <h3>{t.addFamilyTree}</h3>
              <label className="field">
                <span>{t.name}</span>
                <input
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder="Maya"
                />
              </label>
              <label className="field">
                <span>{t.relationship}</span>
                <input
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  placeholder="Daughter"
                />
              </label>
              <label className="field">
                <span>{t.helpfulDetails}</span>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.detailsPlaceholder}
                />
              </label>
              <button
                className="primary big-action"
                disabled={!personName || !relationship || busy}
                aria-busy={busy}
                onClick={async () => {
                  if (busyRef.current) return;
                  busyRef.current = true;
                  setBusy(true);
                  setMessage("");
                  try {
                    const response = await fetch("/api/media", {
                      method: "POST",
                      headers: { ...headers, "content-type": "application/json", "Idempotency-Key": crypto.randomUUID() },
                      body: JSON.stringify({ action: "family:add", name: personName, relationship, notes }),
                    });
                    const result = await response.json();
                    if (!response.ok) throw new Error(result.error || t.couldNotSave);
                    setPersonName("");
                    setRelationship("");
                    setNotes("");
                    setMessage(t.savedPrivately);
                    await load();
                  } catch (error) {
                    setMessage(error instanceof Error ? error.message : t.couldNotSave);
                  } finally {
                    busyRef.current = false;
                    setBusy(false);
                  }
                }}
              >
                {busy ? t.saving : t.addFamily}
              </button>
            </div>
            <div className="family-tree">
              {family.length ? (
                family.map((f) => (
                  <article key={f.id}>
                    <span>
                      <CircleUserRound />
                    </span>
                    <div>
                      <b>{f.name}</b>
                      <small>{f.relationship}</small>
                      <p>{f.notes}</p>
                    </div>
                  </article>
                ))
              ) : (
                <div className="empty">
                  <Users />
                  <p>{t.familyEmpty}</p>
                </div>
              )}
            </div>
          </div>
        )}
        {tab === "assistant" && (
          <div className="assistant-panel">
            <div className="ai-status">
              <span>
                {assistantMode === "online" ? <Wifi /> : <ShieldCheck />}
                {assistantMode === "online" ? t.onlineAI : t.privateAssistant}
              </span>
              <small>
                {assistantMode === "online"
                  ? t.onlineHelp
                  : t.privateHelp}
              </small>
            </div>
            <button
              type="button"
              className={`voice-orb ${listening ? "is-listening" : ""}`}
              onClick={() => void toggleListening()}
              aria-label={listening ? t.stopListening : t.talkTo}
            >
              <Mic />
            </button>
            <h3>{listening ? t.listeningNow : t.talkTo}</h3>
            <p>{t.assistantHelp}</p>
            <label className="field">
              <span>{t.yourQuestion}</span>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t.questionPlaceholder}
              />
            </label>
            <button
              className="primary big-action"
              disabled={!question.trim() || assistantBusy}
              onClick={() => void ask()}
            >
              {assistantBusy ? t.thinking : t.askNeurovia}
            </button>
            {answer && (
              <div className="ai-answer" aria-live="polite">
                <Sparkles />
                <div>
                  <p>{answer}</p>
                  <button type="button" className="speak-answer" onClick={() => speakAnswer(answer)}>
                    <Volume2 /> {t.listenAgain}
                  </button>
                </div>
              </div>
            )}
            <div className="cognitive-mini">
              <BarChart3 />
              <div>
                <b>{t.cognitiveScore}: {cognitive.score || t.buildingBaselineShort}</b>
                <small>
                  {t.adaptiveTracking.replace("{level}", String(cognitive.level))}
                </small>
              </div>
            </div>
          </div>
        )}
        {tab === "privacy" && (
          <div className="privacy-panel">
            <ShieldCheck />
            <h3>{t.privacyControls}</h3>
            <ul>
              <li>{t.privacyOne}</li>
              <li>{t.privacyTwo}</li>
              <li>{t.privacyThree}</li>
              <li>{t.privacyFour}</li>
            </ul>
            <label className="face-consent">
              <input type="checkbox" />
              <span>
                <b>{t.allowFace}</b>
                <small>{t.allowFaceHelp}</small>
              </span>
            </label>
            <label className="secondary upload-file">
              <Camera /> {t.addFace}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif"
                capture="user"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setTitle("Consented face profile");
                    setDescription("Face recognition enrollment image");
                    upload(f, "photo");
                  }
                }}
              />
            </label>
            <p className="privacy-note">
              <UserRoundSearch /> {t.faceNote}
            </p>
          </div>
        )}
        {message && <p className="save-message">{message}</p>}
      </DialogContent>
    </Dialog>
  );
}
function MemoryList({ items, token, t }: { items: MemoryItem[]; token: string; t: Record<string, string> }) {
  const [pendingId, setPendingId] = useState<number | null>(null);
  const pendingRef = useRef<number | null>(null);
  const [mediaError,setMediaError]=useState("");
  const replaceItem=async(id:number,file:File,kind:string)=>{
    if(pendingRef.current!==null)return;
    pendingRef.current=id;setPendingId(id);setMediaError("");
    try {
      const fileToUpload = kind === "photo" ? await processImageFile(file) : file;
      const form=new FormData();form.set("id",String(id));form.set("kind",kind);form.set("file",fileToUpload);
      const response=await fetch("/api/media",{method:"POST",headers:{Authorization:`Bearer ${token}`,"Idempotency-Key":crypto.randomUUID()},body:form});
      const result=await response.json();if(!response.ok)throw new Error(result.error||"Could not replace file");
      window.location.reload();
    } catch(error){setMediaError(error instanceof Error?error.message:"Could not replace file");}
    finally{pendingRef.current=null;setPendingId(null);}
  };
  const openItem = async (id: number) => {
    if (pendingRef.current !== null) return;
    pendingRef.current = id;
    setPendingId(id);
    try {
      const r = await fetch(`/api/media?id=${id}`, {
        headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": crypto.randomUUID() },
      });
      if (r.ok) {
        const url = URL.createObjectURL(await r.blob());
        window.open(url, "_blank", "noopener,noreferrer");
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
    } catch(error) { setMediaError(error instanceof Error?error.message:"Could not open or delete file"); } finally {
      pendingRef.current = null;
      setPendingId(null);
    }
  };
  const deleteItem = async (id: number) => {
    if (!window.confirm(t.deleteConfirm)) return;
    if (pendingRef.current !== null) return;
    pendingRef.current = id;
    setPendingId(id);
    try {
      const response = await fetch(`/api/media?id=${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}`, "Idempotency-Key": crypto.randomUUID() } });
      if (!response.ok) throw new Error(t.couldNotSave);
      window.location.reload();
    } catch(error) { setMediaError(error instanceof Error?error.message:"Could not open or delete file"); } finally {
      pendingRef.current = null;
      setPendingId(null);
    }
  };
  return (
    <div className="memory-list">
      {mediaError&&<p role="alert">{mediaError}</p>}
      {items.length ? (
        items.map((m) => (
          <div className="memory-row" key={m.id}><button disabled={pendingId !== null} aria-busy={pendingId === m.id} onClick={() => void openItem(m.id)}>
            <span>{m.kind === "photo" ? <Images /> : <Mic />}</span>
            <div>
              <b>{m.title}</b>
              <small>
                {m.happened_on || new Date(m.created_at).toLocaleDateString()}
                {m.family_member ? ` · ${m.family_member}` : ""}
              </small>
              <p>{m.description || t.tapOpen}</p>
            </div>
          </button><label className="replace-memory">Replace file (up to 4 MB)<input type="file" disabled={pendingId!==null} accept={m.kind==="photo"?"image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif":"audio/*,.mp3,.wav,.ogg,.webm,.m4a"} aria-label={`Replace ${m.title}`} onChange={e=>{const file=e.target.files?.[0];if(file)void replaceItem(m.id,file,m.kind);e.target.value="";}} /></label><button className="delete-memory" disabled={pendingId !== null} aria-busy={pendingId === m.id} onClick={() => void deleteItem(m.id)} aria-label={`${t.deleteMemory} ${m.title}`}>{pendingId === m.id ? "Working…" : t.deleteMemory}</button></div>
        ))
      ) : (
        <div className="empty">
          <Images />
          <p>{t.noMemories}</p>
        </div>
      )}
    </div>
  );
}
type GameRound = { target: string; options: string[]; instruction: string };
function shuffled<T>(items: T[], seed = Math.random() * 1_000_000) {
  const result = [...items];
  let value = Math.max(1, Math.floor(seed));
  for (let index = result.length - 1; index > 0; index--) {
    value = (value * 9301 + 49297) % 233280;
    const swapIndex = Math.floor((value / 233280) * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}
function placeCorrectOption(options: string[], target: string, seed: number, round: number) {
  const result = shuffled(options, seed);
  const targetIndex = result.indexOf(target);
  if (targetIndex < 0 || result.length < 2) return result;
  // Use one shuffled position order for the session, so the correct answer
  // moves through different slots instead of repeatedly landing in slot 3.
  const positions = shuffled(
    Array.from({ length: result.length }, (_, index) => index),
    seed + 7919,
  );
  const desired = positions[round % positions.length];
  [result[targetIndex], result[desired]] = [result[desired], result[targetIndex]];
  return result;
}
const scrambleBanks = [
  "HOME TREE BOOK FISH MILK HAND DOOR BIRD LAMP SHOE ROAD CAKE BALL MOON RICE BOAT FARM SONG ROSE PARK CLOCK CHAIR HOUSE WATER SMILE".split(" "),
  "BREAD GREEN TABLE APPLE RIVER LIGHT HAPPY PLANT TRAIN PHONE MUSIC BEACH FRUIT NIGHT HEART CLOUD FAMILY FRIEND SCHOOL GARDEN TEMPLE MARKET MORNING WINDOW KITCHEN".split(" "),
  "FLOWER ORANGE BOTTLE PILLOW GROCERY DOCTOR SUMMER WINTER DINNER BRIDGE ANIMAL PEOPLE CAMERA LETTER PENCIL VILLAGE SISTER BROTHER PARENT MEMORY PICTURE JOURNEY HOLIDAY COUNTRY SUNRISE".split(" "),
  "RAINBOW UMBRELLA ELEPHANT HOSPITAL MOUNTAIN COMPUTER MEDICINE CHILDREN BIRTHDAY WEDDING FESTIVAL FOOTBALL NOTEBOOK SUNSHINE AIRPORT LIBRARY KANGAROO DOLPHIN BUTTERFLY CALENDAR REMINDER CAREGIVER DAUGHTER GRANDSON NEIGHBOR".split(" "),
  "TELEPHONE VEGETABLE CHOCOLATE BREAKFAST BEAUTIFUL IMPORTANT AFTERNOON CELEBRATE TOGETHER FAVOURITE ADVENTURE WONDERFUL HOUSEHOLD CHILDHOOD TRADITION COMMUNITY EXERCISE NEWSPAPER PHOTOGRAPH EDUCATION HAPPINESS KNOWLEDGE STRENGTH LANGUAGE PERSONAL".split(" "),
  "GRANDMOTHER GRANDFATHER REMEMBERING CELEBRATION RELATIONSHIP CONVERSATION INDEPENDENT CONFIDENCE EXPERIENCE UNDERSTAND COMFORTABLE PARTICULAR RECOGNITION COLLECTION PROTECTION SUPPORTIVE ACTIVITY COGNITIVE ATTENTION SEQUENCE CHALLENGE PROGRESS CAREFULLY FAMILIAR RESPONSE".split(" "),
  "RESPONSIBILITY COMMUNICATION CONCENTRATION COORDINATION IMAGINATION OBSERVATION ORGANIZATION APPRECIATION DETERMINATION ENCOURAGEMENT ACHIEVEMENT DEVELOPMENT IMPROVEMENT INFORMATION ENVIRONMENT OPPORTUNITY PERSONALITY PREPARATION RECOLLECTION ASSOCIATION IDENTIFICATION PARTICIPATION UNDERSTANDING EXPLANATION MOTIVATION".split(" "),
  "ANALYSIS VISUALIZATION CLASSIFICATION DISTINCTION RECOVERY COLLABORATION INCLUSIVITY ADAPTABILITY MINDFULNESS WAYFINDING PERCEPTION REASONING VERBALIZATION RETENTION VIGILANCE PROCESSING EXECUTIVE FLEXIBILITY PLANNING DISCERNMENT NAVIGATION WELLBEING COMPANIONSHIP AUTONOMY RESILIENCE".split(" "),
  "NEUROPLASTICITY AUTOBIOGRAPHICAL MULTIDISCIPLINARY INTERGENERATIONAL PERSONALIZATION CONFIDENTIALITY AUTHENTICATION SYNCHRONIZATION REMINISCENCE PHOTOGRAPHIC KINSHIP COGNITION CAREGIVING DIALOGUE FAMILIARITY HARMONIZATION ATTENTIVENESS DIRECTIONALITY INTERACTION MONITORING LINKAGE MEANINGMAKING REMEMBRANCE INVOLVEMENT USABILITY".split(" "),
  "NEUROPSYCHOLOGY INDIVIDUALIZATION CONTEXTUALIZATION RECONSTRUCTION SPECIALIZATION COMPREHENSION RESPONSIVENESS INTERCONNECTIVITY MULTISENSORY AUTOBIOGRAPHY CHARACTERIZATION FAMILIARIZATION NOSTALGIA COLLABORATIVE PRIVACYPROTECTION IDENTITYVERIFICATION TAILORING DATACOORDINATION RESTORATION FAMILYCONTINUITY BRAINADAPTATION EXPRESSION MENTALFOCUS DETECTION SELFRELIANCE".split(" "),
];
const localizedScrambleRoots: Record<string, string[]> = {
  hi: "घर पेड़ किताब दूध हाथ दरवाज़ा पक्षी दीपक जूता सड़क चावल नाव फूल पानी परिवार मित्र स्कूल बगीचा मंदिर सुबह रसोई यात्रा याद संगीत बाज़ार".split(" "),
  as: "ঘৰ গছ কিতাপ গাখীৰ হাত দুৱাৰ চৰাই চাকি জোতা পথ ভাত নাও ফুল পানী পৰিয়াল বন্ধু বিদ্যালয় বাগিচা মন্দিৰ পুৱা ৰান্ধনীঘৰ যাত্ৰা স্মৃতি সংগীত বজাৰ".split(" "),
  bn: "ঘর গাছ বই দুধ হাত দরজা পাখি বাতি জুতো রাস্তা ভাত নৌকা ফুল জল পরিবার বন্ধু স্কুল বাগান মন্দির সকাল রান্নাঘর যাত্রা স্মৃতি সঙ্গীত বাজার".split(" "),
  kha: "ïing dieng kot dud kti jingkhang sim sharak juti lynti khaw lieng syntiew um kur lok skul kper templ mynstep iingbam jingleit jingkynmaw sur ïew".split(" "),
  mni: "য়ুম উচেক লাইরিক সঙ হাত থোঙ উচেক মৈ থাঙ্গ খোংলম্বী চাক হি লৈ উম ইমুং মরূপ স্কুল লৈবাক লাইফম অয়ুক শাংগোয় লম্বী নীংশিং ঈশৈ কৈথেল".split(" "),
  nag: "ghar gach kitab dudh hath dorja chiriya bati juta rasta bhat nauka phool pani family dost school bagan mondir morning kitchen journey memory gana bazar".split(" "),
};
function splitGraphemes(value: string, language: string) {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter(language === "nag" || language === "kha" ? "en" : language, { granularity: "grapheme" });
    return Array.from(segmenter.segment(value), (item) => item.segment);
  }
  return Array.from(value);
}
const gamePools: Record<string, string[]> = {
  "Mahjong Memories": [
    "🀀",
    "🀁",
    "🀂",
    "🀃",
    "🀄",
    "🀅",
    "🀆",
    "🀇",
    "🀈",
    "🀉",
    "🀊",
    "🀋",
  ],
  "Memory Match": [
    "🧺",
    "☕",
    "🧣",
    "🔑",
    "🌂",
    "👓",
    "📕",
    "🕰️",
    "🪴",
    "🍎",
    "🚌",
    "🏠",
  ],
  "Focus Find": ["◆", "●", "▲", "■", "★", "⬟", "◇", "○", "△", "□", "✦", "⬢"],
  "Colour Garden": [
    "🌺",
    "🌻",
    "🌼",
    "🌷",
    "🌹",
    "🪻",
    "🌸",
    "🌱",
    "🍀",
    "🌿",
    "🌾",
    "🪷",
  ],
  "My Day": [
    "Wake up",
    "Brush teeth",
    "Breakfast",
    "Morning walk",
    "Medicine",
    "Lunch",
    "Rest",
    "Tea time",
    "Dinner",
    "Bedtime",
  ],
  "Sequence Steps": [
    "2 · 5 · 8",
    "4 · 1 · 7",
    "3 · 9 · 6",
    "8 · 2 · 4",
    "5 · 7 · 1",
    "6 · 3 · 9",
  ],
  "Word Trail": [
    "HOME",
    "FAMILY",
    "GARDEN",
    "SCHOOL",
    "RIVER",
    "MUSIC",
    "MARKET",
    "FRIEND",
    "TEMPLE",
    "JOURNEY",
  ],
  "Pattern Recall": ["🟢", "🔴", "🟡", "🔵", "🟣", "🟠"],
  "Grid Sequence": ["1", "2", "3", "4", "5", "6", "7", "8", "9"],
  "Word Scramble": [
    "FAMILY",
    "GARDEN",
    "MARKET",
    "TEMPLE",
    "FRIEND",
    "MORNING",
    "FLOWER",
    "KITCHEN",
    "JOURNEY",
    "RAINBOW",
    "UMBRELLA",
    "ELEPHANT",
  ],
  "Picture Path": ["🏠", "🌳", "☕", "🚌", "📕", "🌺", "🧺", "🎵", "🍎", "🔑", "👓", "🕰️"],
};
const localizedGameTerms: Record<string, Record<string, string>> = {
  hi: {"Wake up":"जागना","Brush teeth":"दाँत साफ करना","Breakfast":"नाश्ता","Morning walk":"सुबह की सैर","Medicine":"दवा","Lunch":"दोपहर का भोजन","Rest":"आराम","Tea time":"चाय का समय","Dinner":"रात का भोजन","Bedtime":"सोने का समय",HOME:"घर",FAMILY:"परिवार",GARDEN:"बगीचा",SCHOOL:"विद्यालय",RIVER:"नदी",MUSIC:"संगीत",MARKET:"बाज़ार",FRIEND:"मित्र",TEMPLE:"मंदिर",JOURNEY:"यात्रा"},
  as: {"Wake up":"সাৰ পোৱা","Brush teeth":"দাঁত মাজা","Breakfast":"পুৱাৰ আহাৰ","Morning walk":"পুৱাৰ খোজ","Medicine":"ঔষধ","Lunch":"দুপৰীয়াৰ আহাৰ","Rest":"বিশ্ৰাম","Tea time":"চাহৰ সময়","Dinner":"ৰাতিৰ আহাৰ","Bedtime":"শোৱাৰ সময়",HOME:"ঘৰ",FAMILY:"পৰিয়াল",GARDEN:"বাগিচা",SCHOOL:"বিদ্যালয়",RIVER:"নদী",MUSIC:"সংগীত",MARKET:"বজাৰ",FRIEND:"বন্ধু",TEMPLE:"মন্দিৰ",JOURNEY:"যাত্ৰা"},
  bn: {"Wake up":"ঘুম থেকে ওঠা","Brush teeth":"দাঁত মাজা","Breakfast":"সকালের খাবার","Morning walk":"সকালের হাঁটা","Medicine":"ওষুধ","Lunch":"দুপুরের খাবার","Rest":"বিশ্রাম","Tea time":"চায়ের সময়","Dinner":"রাতের খাবার","Bedtime":"ঘুমের সময়",HOME:"ঘর",FAMILY:"পরিবার",GARDEN:"বাগান",SCHOOL:"বিদ্যালয়",RIVER:"নদী",MUSIC:"সঙ্গীত",MARKET:"বাজার",FRIEND:"বন্ধু",TEMPLE:"মন্দির",JOURNEY:"যাত্রা"},
  kha: {"Wake up":"Mynsaw","Brush teeth":"Pynkhuid bniat","Breakfast":"Ja step","Morning walk":"Kaid mynstep","Medicine":"Dawai","Lunch":"Ja sngi","Rest":"Pynngad","Tea time":"Por sha","Dinner":"Ja miet","Bedtime":"Por thiah",HOME:"ÏING",FAMILY:"KUR",GARDEN:"KPER",SCHOOL:"SKUL",RIVER:"WAH",MUSIC:"SUR",MARKET:"ÏEW",FRIEND:"LOK",TEMPLE:"TEMPL",JOURNEY:"JINGLEIT"},
  mni: {"Wake up":"হৌগৎপা","Brush teeth":"য়া শেংবা","Breakfast":"অয়ুক্কী চাক","Morning walk":"অয়ুক্কী কোয়বা","Medicine":"হিদাক","Lunch":"নুংথিলগী চাক","Rest":"পোৎশিনবা","Tea time":"চাগী মতম","Dinner":"নুমিদাংগী চাক","Bedtime":"তুম্বগী মতম",HOME:"য়ুম",FAMILY:"ইমুং",GARDEN:"লৈবাক",SCHOOL:"স্কুল",RIVER:"তুরেল",MUSIC:"ঈশৈ",MARKET:"কৈথেল",FRIEND:"মরূপ",TEMPLE:"লাইফম",JOURNEY:"খোংচৎ"},
  nag: {"Wake up":"Uthibi","Brush teeth":"Dath safa koribi","Breakfast":"Sokal laga khana","Morning walk":"Sokal te walk","Medicine":"Dawai","Lunch":"Dupur laga khana","Rest":"Aram","Tea time":"Cha time","Dinner":"Rati laga khana","Bedtime":"Ghum time",HOME:"GHAR",FAMILY:"FAMILY",GARDEN:"BAGAN",SCHOOL:"SCHOOL",RIVER:"NODI",MUSIC:"GANA",MARKET:"BAZAR",FRIEND:"DOST",TEMPLE:"MONDIR",JOURNEY:"JOURNEY"}
};
function displayGameValue(value: string, language: string) {
  const terms = localizedGameTerms[language];
  if (!terms) return value;
  return value.split("  ").map((item) => terms[item] || item).join("  ");
}
function buildRound(name: string, level: number, round: number, sessionSeed: number, language = "en"): GameRound {
  const pool = gamePools[name] || gamePools["Memory Match"],
    length = Math.min(10, level),
    seed = Math.floor(sessionSeed * 1_000_000) + level * 101,
    start = (seed + round) % pool.length;
  const items = Array.from(
      { length },
      (_, i) => pool[(start + i) % pool.length],
    ),
    target = items.join("  ");
  if (name === "Word Scramble") {
    if (language !== "en" && localizedScrambleRoots[language]) {
      const roots = localizedScrambleRoots[language];
      const wordAt = (index: number) => {
        const normalized = ((index % 250) + 250) % 250;
        const first = roots[normalized % roots.length];
        if (normalized < roots.length) return first;
        let second = roots[(Math.floor(normalized / roots.length) * 5 + normalized * 7) % roots.length];
        if (second === first) second = roots[(roots.indexOf(second) + 1) % roots.length];
        return `${first}${second}`;
      };
      const wordIndex = (level - 1) * 5 + round;
      const word = wordAt(wordIndex);
      let scrambled = shuffled(splitGraphemes(word, language), seed + round * 313).join("");
      if (scrambled === word) {
        const parts = splitGraphemes(word, language);
        scrambled = [...parts.slice(1), parts[0]].join("");
      }
      const alternatives = [wordAt(wordIndex + 13), wordAt(wordIndex + 37), wordAt(wordIndex + 71)];
      return { target: word, options: placeCorrectOption([word, ...alternatives], word, seed + round * 977, round), instruction: `Unscramble: ${scrambled}` };
    }
    const band = Math.min(9, Math.floor((level - 1) / 5));
    const slot = (level - 1) % 5;
    const bank = scrambleBanks[band];
    const wordIndex = slot * 5 + round;
    const word = bank[wordIndex];
    let scrambled = shuffled(word.split(""), seed + round * 313).join("");
    if (scrambled === word) scrambled = `${word.slice(1)}${word[0]}`;
    const alternatives = shuffled(bank.filter((item) => item !== word), seed + round * 557).slice(0, 3);
    const choices = placeCorrectOption([word, ...alternatives], word, seed + round * 977, round);
    return {
      target: word,
      options: choices,
      instruction: `Unscramble: ${scrambled}`,
    };
  }
  const distractors = level >= 36 ? 5 : level >= 16 ? 4 : 3;
  const options = [
    target,
    ...Array.from({ length: distractors }, (_, i) => i + 1).map((offset) =>
      items.map((_, i) => pool[(start + i + offset) % pool.length]).join("  "),
    ),
  ];
  const rotated = placeCorrectOption(options, target, seed + round * 977, round);
  return {
    target,
    options: rotated,
    instruction:
      length === 1
        ? "Remember this item"
        : "Remember the items in this exact order",
  };
}
function scoreBand(score: number) {
  return score >= 90
    ? "Excellent"
    : score >= 75
      ? "Strong"
      : score >= 60
        ? "Steady"
        : score >= 40
          ? "Developing"
          : "Needs gentle practice";
}
function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}
function currentDailyStreak() {
  try {
    const saved = JSON.parse(localStorage.getItem("neurovia_daily_streak") || "null") as { date: string; count: number } | null;
    return saved?.date === dayKey(new Date()) ? saved.count : 0;
  } catch {
    return 0;
  }
}
function recordDailyStreak() {
  const today = new Date(), yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  try {
    const saved = JSON.parse(localStorage.getItem("neurovia_daily_streak") || "null") as { date: string; count: number } | null;
    const count = saved?.date === dayKey(today) ? saved.count : saved?.date === dayKey(yesterday) ? saved.count + 1 : 1;
    localStorage.setItem("neurovia_daily_streak", JSON.stringify({ date: dayKey(today), count }));
    return count;
  } catch {
    return 1;
  }
}
function PairMatchGame({
  name,
  level: initialLevel,
  close,
  save,
  language,
  t,
}: {
  name: string;
  level: number;
  close: () => void;
  save: (s: number, d: number, raw?: any, shouldClose?: boolean) => Promise<void>;
  language: string;
  t: Record<string, string>;
}) {
  const [currentLevel, setCurrentLevel] = useState(Math.min(5, Math.max(1, initialLevel)));
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const source = gamePools[name] || gamePools["Memory Match"];
  const pairCount = Math.min(8, currentLevel + 2);
  const [cards, setCards] = useState<string[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [started, setStarted] = useState(Date.now());
  const [finishedScore, setFinishedScore] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);

  const initBoard = (lvl: number) => {
    const pCount = Math.min(8, lvl + 2);
    const deck = source.slice(0, pCount).flatMap((item) => [item, item]);
    setCards(shuffled(deck));
    setOpen([]);
    setMatched([]);
    setMistakes(0);
    setStarted(Date.now());
    setFinishedScore(null);
    setLocked(false);
    setSaveStatus("idle");
  };

  useEffect(() => {
    initBoard(currentLevel);
  }, [name, currentLevel]);

  const choose = (index: number) => {
    if (locked || open.includes(index) || matched.includes(index)) return;
    if (open.length === 0) {
      setOpen([index]);
      return;
    }
    const first = open[0];
    setOpen([first, index]);
    setLocked(true);
    if (cards[first] === cards[index]) {
      const nextMatched = [...matched, first, index];
      setTimeout(() => {
        setMatched(nextMatched);
        setOpen([]);
        setLocked(false);
        if (nextMatched.length === cards.length) {
          const elapsed = Math.max(1, Math.round((Date.now() - started) / 1000));
          const score = Math.max(0, Math.min(100, 100 - mistakes * 7 - Math.max(0, elapsed - pairCount * 2)));
          setFinishedScore(score);
          setSaveStatus("saving");
          save(score, elapsed, { level: currentLevel, mistakes, pairCount }, false)
            .then(() => setSaveStatus("saved"))
            .catch(() => setSaveStatus("error"));
        }
      }, 220);
    } else {
      setMistakes((value) => value + 1);
      setTimeout(() => {
        setOpen([]);
        setLocked(false);
      }, Math.max(220, 420 - currentLevel * 4));
    }
  };

  const resultMetrics: MetricItem[] = [
    { label: "Pairs Matched", value: pairCount, color: "success" },
    { label: "Mistakes", value: mistakes, color: mistakes === 0 ? "success" : "warning" },
    { label: "Time", value: `${Math.round((Date.now() - started) / 1000)}s` },
  ];

  return (
    <Dialog open onOpenChange={(value) => !value && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title={activityText(name, language).name}
          icon="🀄"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={matched.length / 2}
          totalQuestions={pairCount}
          phase={finishedScore === null ? "active" : currentLevel >= 5 ? "gameComplete" : "levelComplete"}
          onSelectLevel={(lvl) => setCurrentLevel(lvl)}
          onExit={close}
          customSubtitle={`Visual Pairing & Working Memory · Level ${currentLevel}`}
        />
        {finishedScore === null ? (
          <>
            <div className="flex justify-between items-center text-xs font-bold text-[#666778] mb-3">
              <span>{matched.length / 2} / {pairCount} {t.matched}</span>
              <span>{mistakes} {t.misses}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {cards.map((item, index) => {
                const visible = open.includes(index) || matched.includes(index);
                return (
                  <button
                    key={`${item}-${index}`}
                    className={`h-16 sm:h-20 text-2xl sm:text-3xl rounded-2xl border-2 transition-all duration-200 flex items-center justify-center font-bold ${
                      visible
                        ? matched.includes(index)
                          ? "bg-[#e5f5f2] border-[#0d6f65] text-[#0d6f65] scale-98"
                          : "bg-white border-[#5c52e8] text-[#111827] shadow-md"
                        : "bg-[#f8f6f0] border-[#ded9d0] hover:border-[#b5b1a8] text-[#8e8a80] shadow-2xs hover:scale-102"
                    }`}
                    onClick={() => choose(index)}
                    aria-label={visible ? item : t.hiddenCard}
                  >
                    {visible ? item : "?"}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={finishedScore}
            accuracy={Math.max(10, 100 - mistakes * 10)}
            performanceText={`All ${pairCount} pairs matched with ${mistakes} misses!`}
            condition="dementia"
            metrics={resultMetrics}
            saveStatus={saveStatus}
            onNextLevel={() => {
              if (currentLevel < 5) setCurrentLevel((l) => l + 1);
            }}
            onPlayAgain={() => initBoard(currentLevel)}
            onFinish={close}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ReactionGame({
  level: initialLevel,
  close,
  save,
  language,
  t,
}: {
  level: number;
  close: () => void;
  save: (s: number, d: number, raw?: any, shouldClose?: boolean) => Promise<void>;
  language: string;
  t: Record<string, string>;
}) {
  const [currentLevel, setCurrentLevel] = useState(Math.min(5, Math.max(1, initialLevel)));
  const [phase, setPhase] = useState<"idle" | "waiting" | "go" | "levelComplete" | "gameComplete">("idle");
  const [times, setTimes] = useState<number[]>([]);
  const [message, setMessage] = useState(t.tapStart || "Tap to Start");
  const [started, setStarted] = useState(Date.now());
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const signalAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const initGame = (lvl: number) => {
    if (timer.current) clearTimeout(timer.current);
    setTimes([]);
    setMessage(t.tapStart || "Tap to Start");
    setStarted(Date.now());
    setPhase("idle");
    setSaveStatus("idle");
  };

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const begin = () => {
    setPhase("waiting");
    setMessage(t.waitGreen || "Wait for green...");
    const waitTime = Math.max(600, 1800 - currentLevel * 150 + Math.random() * 1000);
    timer.current = setTimeout(() => {
      signalAt.current = performance.now();
      setPhase("go");
      setMessage(t.tapNow || "TAP NOW!");
    }, waitTime);
  };

  const handleLevelFinished = (finalTimes: number[]) => {
    const avg = finalTimes.length ? Math.round(finalTimes.reduce((a, b) => a + b, 0) / finalTimes.length) : 0;
    const targetMs = Math.max(350, 650 - currentLevel * 40);
    const score = Math.max(0, Math.min(100, Math.round(((targetMs + 200) - avg) / 3)));
    setSaveStatus("saving");
    save(score, Math.round((Date.now() - started) / 1000), { level: currentLevel, averageReactionMs: avg, times: finalTimes }, false)
      .then(() => setSaveStatus("saved"))
      .catch(() => setSaveStatus("error"));
    setPhase(currentLevel >= 5 ? "gameComplete" : "levelComplete");
  };

  const tap = () => {
    if (phase === "idle") {
      if (!times.length) setStarted(Date.now());
      begin();
      return;
    }
    if (phase === "waiting") {
      if (timer.current) clearTimeout(timer.current);
      setMessage(t.tooSoon || "Too soon! Wait for green.");
      const next = [...times, 800];
      setTimes(next);
      if (next.length === 5) {
        handleLevelFinished(next);
      } else {
        setPhase("idle");
      }
      return;
    }
    if (phase === "go") {
      const responseTime = Math.round(performance.now() - signalAt.current);
      const next = [...times, responseTime];
      setTimes(next);
      setMessage(next.length === 5 ? t.fiveComplete || "5 of 5 completed!" : `${t.goodTap || "Great!"} ${next.length} / 5`);
      if (next.length === 5) {
        handleLevelFinished(next);
      } else {
        setPhase("idle");
      }
    }
  };

  const average = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
  const targetMs = Math.max(350, 650 - currentLevel * 40);
  const score = Math.max(0, Math.min(100, Math.round(((targetMs + 200) - average) / 3)));

  const resultMetrics: MetricItem[] = [
    { label: "Avg Reaction", value: `${average}ms`, color: average < 400 ? "success" : "default" },
    { label: "Fastest Tap", value: `${times.length ? Math.min(...times) : 0}ms`, color: "accent" },
    { label: "Target Window", value: `<${targetMs}ms` },
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title={activityText("Reaction Time", language).name}
          icon="⚡"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={times.length}
          totalQuestions={5}
          phase={phase}
          onSelectLevel={(lvl) => {
            setCurrentLevel(lvl);
            initGame(lvl);
          }}
          onExit={close}
          customSubtitle={`Processing Speed & Psychomotor Response · Level ${currentLevel}`}
        />

        {phase !== "levelComplete" && phase !== "gameComplete" ? (
          <div className="space-y-4 py-3">
            <button
              className={`w-full h-44 rounded-3xl text-xl font-bold transition-all duration-150 flex flex-col items-center justify-center gap-2 shadow-inner select-none ${
                phase === "waiting"
                  ? "bg-[#cb4a33] text-white animate-pulse"
                  : phase === "go"
                  ? "bg-[#0d6f65] text-white scale-102 shadow-lg"
                  : "bg-[#f8f6f0] border-2 border-[#ded9d0] text-[#111827] hover:border-[#5c52e8]"
              }`}
              onClick={tap}
            >
              <span className="text-3xl">
                {phase === "waiting" ? "✋" : phase === "go" ? "⚡" : "👆"}
              </span>
              <span>{message}</span>
            </button>
            <p className="text-center text-xs text-[#666778]">
              {t.respondGreen || "Tap as soon as the screen turns green!"}
            </p>
          </div>
        ) : (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={score}
            accuracy={Math.max(10, Math.round((5 - times.filter((t) => t >= 800).length) / 5 * 100))}
            performanceText={`Average reaction speed: ${average}ms across 5 trials.`}
            condition="dementia"
            metrics={resultMetrics}
            saveStatus={saveStatus}
            onNextLevel={() => {
              if (currentLevel < 5) {
                const nextLvl = currentLevel + 1;
                setCurrentLevel(nextLvl);
                initGame(nextLvl);
              }
            }}
            onPlayAgain={() => initGame(currentLevel)}
            onFinish={close}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function FamilyRecognitionGame({
  family,
  level: initialLevel,
  close,
  save,
  language,
  t,
}: {
  family: FamilyMember[];
  level: number;
  close: () => void;
  save: (s: number, d: number, raw?: any, shouldClose?: boolean) => Promise<void>;
  language: string;
  t: Record<string, string>;
}) {
  const examples: FamilyMember[] = [
    { id: -1, name: "Khushi", relationship: "Sister", notes: "" },
    { id: -2, name: "Arun", relationship: "Brother", notes: "" },
    { id: -3, name: "Maya", relationship: "Daughter", notes: "" },
    { id: -4, name: "Ravi", relationship: "Father", notes: "" },
    { id: -5, name: "Sita", relationship: "Mother", notes: "" },
  ];
  const people = [...family, ...examples.filter((example) => !family.some((person) => person.name.toLowerCase() === example.name.toLowerCase()))];
  const [currentLevel, setCurrentLevel] = useState(Math.min(5, Math.max(1, initialLevel)));
  const [round, setRound] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [selected, setSelected] = useState("");
  const [phase, setPhase] = useState<"ask" | "levelComplete" | "gameComplete">("ask");
  const [started, setStarted] = useState(Date.now());
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const initGame = (lvl: number) => {
    setRound(0);
    setCorrect(0);
    setSelected("");
    setStarted(Date.now());
    setPhase("ask");
    setSaveStatus("idle");
  };

  const target = people[(round + (currentLevel - 1) * 2) % people.length];
  const relationshipBank = Array.from(new Set([...people.map((person) => person.relationship), "Sister", "Brother", "Daughter", "Father", "Mother", "Friend", "Wife", "Husband"]));
  const wrongChoices = shuffled(relationshipBank.filter((rel) => rel.toLowerCase() !== target.relationship.toLowerCase()), round + currentLevel * 313).slice(0, 3);
  const options = placeCorrectOption([target.relationship, ...wrongChoices], target.relationship, currentLevel * 997, round);

  const submit = (relationship: string) => {
    if (selected || phase !== "ask") return;
    setSelected(relationship);
    const isCorrect = relationship.toLowerCase() === target.relationship.toLowerCase();
    const nextCorrect = correct + (isCorrect ? 1 : 0);
    setCorrect(nextCorrect);

    setTimeout(() => {
      if (round >= 4) {
        const score = Math.round((nextCorrect / 5) * 100);
        setSaveStatus("saving");
        save(score, Math.round((Date.now() - started) / 1000), { level: currentLevel, correctCount: nextCorrect }, false)
          .then(() => setSaveStatus("saved"))
          .catch(() => setSaveStatus("error"));
        setPhase(currentLevel >= 5 ? "gameComplete" : "levelComplete");
      } else {
        setRound((v) => v + 1);
        setSelected("");
      }
    }, 320);
  };

  const relationshipLabel = (value: string) =>
    ({
      Sister: t.relationshipSister,
      Brother: t.relationshipBrother,
      Daughter: t.relationshipDaughter,
      Father: t.relationshipFather,
      Mother: t.relationshipMother,
      Friend: t.relationshipFriend,
      Wife: t.relationshipWife,
      Husband: t.relationshipHusband,
    }[value] || value);

  const score = Math.round((correct / 5) * 100);
  const resultMetrics: MetricItem[] = [
    { label: "Identified", value: `${correct}/5`, color: "success" },
    { label: "Accuracy", value: `${score}%`, color: "accent" },
  ];

  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title={activityText("Family Recognition", language).name}
          icon="👨‍👩‍👧‍👦"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={round}
          totalQuestions={5}
          phase={phase}
          onSelectLevel={(lvl) => {
            setCurrentLevel(lvl);
            initGame(lvl);
          }}
          onExit={close}
          customSubtitle={`Family & Autobiographical Memory · Level ${currentLevel}`}
        />

        {phase === "ask" ? (
          <div className="space-y-4 py-2">
            <div className="p-4 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl text-center space-y-2">
              <small className="text-xs text-[#666778] uppercase tracking-wider font-semibold">
                {t.whoIs} {target.name}?
              </small>
              <div className="text-5xl py-2">👤</div>
              <p className="text-sm font-bold text-[#111827]">{t.chooseRelationship}</p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {options.map((relationship) => (
                <button
                  key={relationship}
                  className={`p-3.5 rounded-2xl border-2 font-bold text-sm transition-all duration-150 ${
                    selected === relationship
                      ? "bg-[#5c52e8] border-[#5c52e8] text-white shadow-md"
                      : "bg-white border-[#ded9d0] hover:border-[#5c52e8] text-[#111827] shadow-2xs hover:scale-101"
                  }`}
                  onClick={() => submit(relationship)}
                >
                  {relationshipLabel(relationship)}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={score}
            accuracy={score}
            performanceText={`You correctly identified ${correct} out of 5 family relations.`}
            condition="dementia"
            metrics={resultMetrics}
            saveStatus={saveStatus}
            onNextLevel={() => {
              if (currentLevel < 5) {
                const nextLvl = currentLevel + 1;
                setCurrentLevel(nextLvl);
                initGame(nextLvl);
              }
            }}
            onPlayAgain={() => initGame(currentLevel)}
            onFinish={close}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

const pictureGameUi: Record<string, { look: string; changed: string; personal: string; fallback: string; loading: string }> = {
  en: { look: "Look carefully at these pictures", changed: "Tap the picture that changed", personal: "Your own saved photos are used in this game.", fallback: "Add two life-story photos to make this game personal.", loading: "Preparing your private photos…" },
  hi: { look: "इन तस्वीरों को ध्यान से देखें", changed: "जो तस्वीर बदली है उस पर टैप करें", personal: "इस खेल में आपकी सहेजी हुई तस्वीरें उपयोग हो रही हैं।", fallback: "खेल को निजी बनाने के लिए जीवन-कहानी में दो फोटो जोड़ें।", loading: "आपकी निजी तस्वीरें तैयार हो रही हैं…" },
  as: { look: "ছবিবোৰ মন দি চাওক", changed: "সলনি হোৱা ছবিখনত টেপ কৰক", personal: "এই খেলত আপোনাৰ সাঁচি থোৱা ফটো ব্যৱহাৰ হৈছে।", fallback: "খেলটো ব্যক্তিগত কৰিবলৈ দুটা জীৱন-কাহিনীৰ ফটো যোগ কৰক।", loading: "আপোনাৰ ব্যক্তিগত ফটো সাজু হৈছে…" },
  bn: { look: "ছবিগুলো মন দিয়ে দেখুন", changed: "যে ছবিটি বদলেছে সেটিতে ট্যাপ করুন", personal: "এই খেলটিতে আপনার সেভ করা ছবি ব্যবহার হচ্ছে।", fallback: "খেলটি ব্যক্তিগত করতে জীবনকথায় দুটি ছবি যোগ করুন।", loading: "আপনার ব্যক্তিগত ছবি প্রস্তুত হচ্ছে…" },
  kha: { look: "Peit bha ïa kine ki dur", changed: "Tap ïa ka dur ba kylla", personal: "Ki dur ba phi save la pyndonkam ha kane ka game.", fallback: "Pynrung ar tylli ki life-story photo ban pynlong shimet.", loading: "Dang pynkhreh ïa ki dur shimet…" },
  mni: { look: "ফোতোশিংসি চেকশিন্না য়েংবিয়ু", changed: "হোংলবা ফোতোদা তেপ তৌবিয়ু", personal: "গেম অসিদা নহাক্কী সেভ তৌরবা ফোতো শিজিন্নরি।", fallback: "গেম অসি পার্সোনেল ওইনবা লাইফ-স্তোরীদা ফোতো অনী হাপচিল্লু।", loading: "নহাক্কী প্রাইভেত ফোতো শেম্বা লৈ…" },
  nag: { look: "Picture khan bhal para sabibi", changed: "Change hua picture te tap koribi", personal: "Eitu game te apuni save kora photo use kori ase.", fallback: "Game personal koribole life story te dui photo add koribi.", loading: "Apuni laga private photo ready kori ase…" },
};

const familiarPictureCards = ["🏠", "🌳", "☕", "🚌", "📕", "🌺", "🧺", "🎵", "🍎", "🔑", "👓", "🕰️"];

const photoMemoriesUi: Record<string, { emptyTitle: string; emptyDesc: string; backCta: string }> = {
  en: {
    emptyTitle: "Personal Family Photos Needed",
    emptyDesc: "Photo Memories uses real family and life-story photos to strengthen personal recognition and autobiographical recall. Once your caregiver or family uploads at least 2 photos in Memories, this activity will become active.",
    backCta: "Return to Activities",
  },
  hi: {
    emptyTitle: "पारिवारिक तस्वीरों की आवश्यकता है",
    emptyDesc: "फोटो मेमोरी व्यक्तिगत यादों को मजबूत करने के लिए आपकी वास्तविक पारिवारिक तस्वीरों का उपयोग करता है। देखभालकर्ता द्वारा यादें (Memories) में 2 तस्वीरें जोड़ने के बाद यह गतिविधि सक्रिय हो जाएगी।",
    backCta: "गतिविधियों पर वापस जाएं",
  },
};

function PhotoMemoryGame({
  memories,
  accessToken,
  level: initialLevel,
  close,
  save,
  language,
  t,
}: {
  memories: MemoryItem[];
  accessToken: string;
  level: number;
  close: () => void;
  save: (s: number, d: number, raw?: any, shouldClose?: boolean) => Promise<void>;
  language: string;
  t: Record<string, string>;
}) {
  const ui = pictureGameUi[language] || pictureGameUi.en;
  const photos = useMemo(() => memories.filter((item) => item.kind === "photo").slice(0, 8), [memories]);
  const [currentLevel, setCurrentLevel] = useState(Math.min(5, Math.max(1, initialLevel)));
  const [photoUrls, setPhotoUrls] = useState<Record<number, string>>({});
  const [cards, setCards] = useState<string[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [locked, setLocked] = useState(false);
  const [finishedScore, setFinishedScore] = useState<number | null>(null);
  const [started, setStarted] = useState(Date.now());
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  if (photos.length < 2) {
    const emptyUi = photoMemoriesUi[language] || photoMemoriesUi.en;
    return (
      <Dialog open onOpenChange={(value) => !value && close()}>
        <DialogContent className="game-dialog advanced-game max-w-md text-center py-8">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-center gap-2 text-xl font-bold">
              <span>🖼️</span> {activityText("Photo Memories", language).name}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="w-20 h-20 rounded-3xl bg-amber-50 border-2 border-amber-200/80 text-amber-600 flex items-center justify-center mx-auto text-4xl shadow-sm">
              📷
            </div>
            <h3 className="text-lg font-bold text-slate-800">{emptyUi.emptyTitle}</h3>
            <p className="text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
              {emptyUi.emptyDesc}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => close()}
                className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-md transition active:scale-95"
              >
                {emptyUi.backCta}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const pictureSource = useMemo(() => {
    return photos.map((item) => `photo:${item.id}`);
  }, [photos]);
  const pairCount = Math.min(pictureSource.length, Math.min(6, Math.max(2, Math.min(currentLevel + 1, photos.length))));

  useEffect(() => {
    let active = true;
    const urls: string[] = [];
    Promise.all(
      photos.map(async (item) => {
        const response = await fetch(`/api/media?id=${item.id}`, { headers: { Authorization: `Bearer ${accessToken}` } });
        if (!response.ok) return null;
        const url = URL.createObjectURL(await response.blob());
        urls.push(url);
        return [item.id, url] as const;
      })
    ).then((entries) => {
      if (active) setPhotoUrls(Object.fromEntries(entries.filter(Boolean) as Array<readonly [number, string]>));
    }).catch(() => undefined);
    return () => { active = false; urls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [photos, accessToken]);

  const initBoard = (lvl: number) => {
    const pCount = Math.min(pictureSource.length, Math.min(6, Math.max(2, Math.min(lvl + 1, photos.length))));
    const chosen = shuffled(pictureSource, Date.now()).slice(0, pCount);
    setCards(shuffled(chosen.flatMap((item) => [item, item]), Date.now() + 97));
    setOpen([]);
    setMatched([]);
    setMistakes(0);
    setLocked(false);
    setFinishedScore(null);
    setStarted(Date.now());
    setSaveStatus("idle");
  };

  useEffect(() => {
    initBoard(currentLevel);
  }, [currentLevel, pictureSource]);

  const choose = (index: number) => {
    if (locked || open.includes(index) || matched.includes(index)) return;
    if (!open.length) { setOpen([index]); return; }
    const first = open[0]; setOpen([first, index]); setLocked(true);
    if (cards[first] === cards[index]) {
      const next = [...matched, first, index];
      setTimeout(() => {
        setMatched(next); setOpen([]); setLocked(false);
        if (next.length === cards.length) {
          const score = Math.max(0, Math.min(100, 100 - mistakes * 7));
          setFinishedScore(score);
          setSaveStatus("saving");
          save(score, Math.round((Date.now() - started) / 1000), { level: currentLevel, mistakes, pairCount }, false)
            .then(() => setSaveStatus("saved"))
            .catch(() => setSaveStatus("error"));
        }
      }, 250);
    } else {
      setMistakes((value) => value + 1);
      setTimeout(() => { setOpen([]); setLocked(false); }, 520);
    }
  };

  const renderPicture = (token: string) => {
    const id = Number(token.split(":")[1]), memory = photos.find((item) => item.id === id), url = photoUrls[id];
    return url ? (
      <div className="flex flex-col items-center justify-center w-full h-full p-1 bg-white rounded-xl shadow-xs">
        <img src={url} alt={memory?.title || "Personal memory"} className="w-full h-20 object-cover rounded-lg" />
        {memory?.title && (
          <span className="text-[11px] font-bold text-slate-700 truncate w-full text-center mt-1 px-1">
            {memory.title}
          </span>
        )}
      </div>
    ) : (
      <span className="photo-loading" aria-label={ui.loading}>…</span>
    );
  };

  const resultMetrics: MetricItem[] = [
    { label: "Pairs Matched", value: pairCount, color: "success" },
    { label: "Mistakes", value: mistakes, color: mistakes === 0 ? "success" : "warning" },
    { label: "Time", value: `${Math.round((Date.now() - started) / 1000)}s` },
  ];

  return (
    <Dialog open onOpenChange={(value) => !value && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title={activityText("Photo Memories", language).name}
          icon="🖼️"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={matched.length / 2}
          totalQuestions={pairCount}
          phase={finishedScore === null ? "active" : currentLevel >= 5 ? "gameComplete" : "levelComplete"}
          onSelectLevel={(lvl) => setCurrentLevel(lvl)}
          onExit={close}
          customSubtitle={`Personal Memories & Visual Association · Level ${currentLevel}`}
        />
        {finishedScore === null ? (
          <>
            <p className="personal-game-note text-xs text-[#666778] mb-2">{ui.personal}</p>
            <div className="flex justify-between items-center text-xs font-bold text-[#666778] mb-3">
              <span>{matched.length / 2} / {pairCount} {t.matched}</span>
              <span>{mistakes} {t.misses}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {cards.map((item, index) => {
                const visible = open.includes(index) || matched.includes(index);
                return (
                  <button
                    key={`${item}-${index}`}
                    className={`h-24 rounded-2xl border-2 transition-all duration-200 flex items-center justify-center font-bold overflow-hidden ${
                      visible
                        ? matched.includes(index)
                          ? "bg-[#e5f5f2] border-[#0d6f65] text-[#0d6f65] scale-98"
                          : "bg-white border-[#5c52e8] text-[#111827] shadow-md"
                        : "bg-[#f8f6f0] border-[#ded9d0] hover:border-[#b5b1a8] text-[#8e8a80] shadow-2xs hover:scale-102"
                    }`}
                    onClick={() => choose(index)}
                    aria-label={visible ? (photos.find((photo) => `photo:${photo.id}` === item)?.title || item) : t.hiddenCard}
                  >
                    {visible ? renderPicture(item) : "?"}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={finishedScore}
            accuracy={Math.max(10, 100 - mistakes * 10)}
            performanceText={`All ${pairCount} personal photo pairs matched!`}
            condition="dementia"
            metrics={resultMetrics}
            saveStatus={saveStatus}
            onNextLevel={() => {
              if (currentLevel < 5) setCurrentLevel((l) => l + 1);
            }}
            onPlayAgain={() => initBoard(currentLevel)}
            onFinish={close}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function WhatChangedGame({
  level: initialLevel,
  close,
  save,
  language,
  t,
}: {
  level: number;
  close: () => void;
  save: (s: number, d: number, raw?: any, shouldClose?: boolean) => Promise<void>;
  language: string;
  t: Record<string, string>;
}) {
  const ui = pictureGameUi[language] || pictureGameUi.en;
  const [currentLevel, setCurrentLevel] = useState(Math.min(5, Math.max(1, initialLevel)));
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<"look" | "choose" | "levelComplete" | "gameComplete">("look");
  const [correct, setCorrect] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [started, setStarted] = useState(Date.now());
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const seed = useRef(Math.floor(Math.random() * 100000));
  const count = Math.min(8, 4 + currentLevel);

  const initGame = (lvl: number) => {
    seed.current = Math.floor(Math.random() * 100000);
    setRound(0);
    setCorrect(0);
    setSelected(null);
    setStarted(Date.now());
    setPhase("look");
    setSaveStatus("idle");
  };

  const challenge = useMemo(() => {
    const base = shuffled(familiarPictureCards, seed.current + round * 101).slice(0, count);
    const changedIndex = (seed.current + round * 7) % count;
    const replacement = familiarPictureCards.find((item) => !base.includes(item)) || "🌈";
    const changed = [...base];
    changed[changedIndex] = replacement;
    return { base, changed, changedIndex };
  }, [round, count]);

  useEffect(() => {
    if (phase !== "look") return;
    const timer = setTimeout(() => setPhase("choose"), Math.max(1400, 2700 - currentLevel * 200));
    return () => clearTimeout(timer);
  }, [phase, round, currentLevel]);

  const choose = (index: number) => {
    if (phase !== "choose" || selected !== null) return;
    setSelected(index);
    const isCorrect = index === challenge.changedIndex;
    const nextCorrect = correct + (isCorrect ? 1 : 0);
    setCorrect(nextCorrect);
    setTimeout(() => {
      if (round >= 4) {
        const score = Math.round((nextCorrect / 5) * 100);
        setSaveStatus("saving");
        save(score, Math.round((Date.now() - started) / 1000), { level: currentLevel, correctCount: nextCorrect }, false)
          .then(() => setSaveStatus("saved"))
          .catch(() => setSaveStatus("error"));
        setPhase(currentLevel >= 5 ? "gameComplete" : "levelComplete");
      } else {
        setRound((value) => value + 1);
        setSelected(null);
        setPhase("look");
      }
    }, 520);
  };

  const score = Math.round((correct / 5) * 100);
  const resultMetrics: MetricItem[] = [
    { label: "Correct Changes", value: `${correct}/5`, color: "success" },
    { label: "Visual Discrimination", value: `${score}%`, color: "accent" },
  ];

  return (
    <Dialog open onOpenChange={(value) => !value && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title={activityText("What Changed?", language).name}
          icon="👀"
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={round}
          totalQuestions={5}
          phase={phase}
          onSelectLevel={(lvl) => {
            setCurrentLevel(lvl);
            initGame(lvl);
          }}
          onExit={close}
          customSubtitle={`Visual Short-Term Memory & Change Detection · Level ${currentLevel}`}
        />

        {phase !== "levelComplete" && phase !== "gameComplete" ? (
          <div className="space-y-4 py-2">
            <div className="p-3 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl text-center">
              <span className="text-xs font-bold text-[#5c52e8]">
                {phase === "look" ? ui.look : ui.changed}
              </span>
            </div>
            <div className={`grid grid-cols-3 sm:grid-cols-4 gap-2.5 ${phase}`}>
              {(phase === "look" ? challenge.base : challenge.changed).map((item, index) => (
                <button
                  key={`${item}-${index}`}
                  disabled={phase === "look"}
                  onClick={() => choose(index)}
                  className={`h-16 sm:h-20 text-3xl rounded-2xl border-2 transition-all duration-150 flex items-center justify-center ${
                    selected === index
                      ? index === challenge.changedIndex
                        ? "bg-[#e5f5f2] border-[#0d6f65] text-[#0d6f65] scale-98"
                        : "bg-[#fdf0ed] border-[#cb4a33] text-[#cb4a33] scale-98"
                      : "bg-white border-[#ded9d0] hover:border-[#5c52e8] text-[#111827] shadow-2xs hover:scale-102"
                  }`}
                  aria-label={`${ui.changed}: ${index + 1}`}
                >
                  <span aria-hidden="true">{item}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={score}
            accuracy={score}
            performanceText={`You spotted ${correct} of 5 subtle changes!`}
            condition="dementia"
            metrics={resultMetrics}
            saveStatus={saveStatus}
            onNextLevel={() => {
              if (currentLevel < 5) {
                const nextLvl = currentLevel + 1;
                setCurrentLevel(nextLvl);
                initGame(nextLvl);
              }
            }}
            onPlayAgain={() => initGame(currentLevel)}
            onFinish={close}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function isAmnesiaActivityName(name: string) {
  const amnesiaIds = [
    "memory_recall", "delayed_recall", "face_recognition", "picture_memory",
    "sequence_memory", "word_recall", "object_recognition", "location_memory",
    "story_memory", "personal_memory"
  ];
  const amnesiaNames = [
    "Memory Recall", "Delayed Recall", "Face Recognition", "Picture Memory",
    "Sequence Memory", "Word Recall", "Object Recognition", "Location Memory",
    "Story Memory", "Personal Memory"
  ];
  return amnesiaIds.includes(name) || amnesiaNames.includes(name);
}

function isAdhdActivityName(name: string) {
  const adhdIds = [
    "go_no_go", "continuous_focus", "target_hunt", "distractor_challenge",
    "sequence_recall", "rule_switch", "task_planner", "rapid_match",
    "stroop_challenge", "impulse_control"
  ];
  const adhdNames = [
    "Go No-Go", "Continuous Focus", "Target Hunt", "Distractor Challenge",
    "Sequence Recall", "Rule Switch", "Task Planner", "Rapid Match",
    "Stroop Challenge", "Impulse Control"
  ];
  return adhdIds.includes(name) || adhdNames.includes(name);
}

function GameDialog({
  name,
  level: initialLevel,
  close,
  save,
  family,
  memories,
  accessToken,
  language,
  t,
  condition = "dementia",
}: {
  name: string | null;
  level: number;
  close: () => void;
  save: (s: number, d: number, rawMetrics?: any, shouldClose?: boolean) => Promise<void>;
  family: FamilyMember[];
  memories: MemoryItem[];
  accessToken: string;
  language: string;
  t: Record<string, string>;
  condition?: ConditionType;
}) {
  const [currentLevel, setCurrentLevel] = useState(Math.min(50, Math.max(1, initialLevel)));
  const [phase, setPhase] = useState<"show" | "ask" | "levelComplete" | "gameComplete">("show");
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState("");
  const [correct, setCorrect] = useState(0);
  const [responseTotal, setResponseTotal] = useState(0);
  const [score, setScore] = useState(0);
  const [started, setStarted] = useState(0);
  const [questionStarted, setQuestionStarted] = useState(0);
  const [sessionSeed, setSessionSeed] = useState(Math.random());
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const challenge = useMemo(
    () => (name ? buildRound(name, currentLevel, round, sessionSeed, language) : null),
    [name, currentLevel, round, sessionSeed, language],
  );

  const initRound = (lvl: number) => {
    setPhase("show");
    setRound(0);
    setAnswer("");
    setCorrect(0);
    setResponseTotal(0);
    setScore(0);
    setStarted(Date.now());
    setSessionSeed(Math.random());
    setSaveStatus("idle");
  };

  useEffect(() => {
    if (name) {
      setCurrentLevel(Math.min(5, Math.max(1, initialLevel)));
      initRound(Math.min(5, Math.max(1, initialLevel)));
    }
  }, [name, initialLevel]);

  useEffect(() => {
    if (!name || phase !== "show") return;
    const timer = setTimeout(
      () => {
        setPhase("ask");
        setQuestionStarted(Date.now());
      },
      Math.max(1100, 2600 - currentLevel * 30),
    );
    return () => clearTimeout(timer);
  }, [name, currentLevel, round, phase]);

  if (!name) return null;

  if (condition === "amnesia" || isAmnesiaActivityName(name)) {
    return (
      <AmnesiaMemoryGame
        gameName={name}
        level={currentLevel}
        close={close}
        save={save}
        family={family}
        memories={memories}
        language={language}
        t={t}
      />
    );
  }

  if (condition === "adhd" || isAdhdActivityName(name)) {
    return (
      <AdhdCognitiveGame
        gameName={name}
        level={currentLevel}
        close={close}
        save={save}
        language={language}
        t={t}
      />
    );
  }
  if (name === "Color Recall") return <ColorRecallGame level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (name === "Copy The Drawing") return <DrawingGame level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (name === "Name The Picture") return <NameThePictureGame level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (name === "Category Challenge") return <CategoryChallengeGame level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (name === "Story Recall") return <StoryRecallGame level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (name === "Describe The Scene") return <DescribeTheSceneGame level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (name === "Find The Way") return <FindTheWayGame level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (name === "Music Memory") return <MusicMemoryGame level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (name === "Face & Name") return <FaceNameGame level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (name === "Spot The Difference") return <SpotDifferenceGame level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (name === "Routine Sequencing") return <RoutineSequencingGame level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (name === "Emotion Reading") return <EmotionRecognitionGame level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (!challenge) return null;
  if (name === "Mahjong Memories") return <PairMatchGame name={name} level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (name === "Reaction Time") return <ReactionGame level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (name === "Family Recognition") return <FamilyRecognitionGame family={family} level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (name === "Photo Memories") return <PhotoMemoryGame memories={memories} accessToken={accessToken} level={currentLevel} close={close} save={save} language={language} t={t}/>;
  if (name === "What Changed?") return <WhatChangedGame level={currentLevel} close={close} save={save} language={language} t={t}/>;

  const submit = () => {
    if (!answer) return;
    const nextCorrect = correct + (answer === challenge.target ? 1 : 0);
    const nextResponse = responseTotal + (Date.now() - questionStarted);
    setCorrect(nextCorrect);
    setResponseTotal(nextResponse);
    if (round === 4) {
      const accuracy = nextCorrect / 5;
      const speedTarget = Math.max(2500, 6500 - currentLevel * 300);
      const speed = Math.max(0, Math.min(1, 1 - nextResponse / 5 / speedTarget));
      const calcScore = Math.round(accuracy * 85 + speed * 15);
      setScore(calcScore);
      setSaveStatus("saving");
      save(calcScore, Math.round((Date.now() - started) / 1000), { level: currentLevel, correctCount: nextCorrect }, false)
        .then(() => setSaveStatus("saved"))
        .catch(() => setSaveStatus("error"));
      setPhase(currentLevel >= 5 ? "gameComplete" : "levelComplete");
    } else {
      setRound((r) => r + 1);
      setAnswer("");
      setPhase("show");
    }
  };

  const resultMetrics: MetricItem[] = [
    { label: "Correct", value: `${correct}/5`, color: "success" },
    { label: "Avg Speed", value: `${Math.round(responseTotal / 500) / 10}s` },
  ];

  return (
    <Dialog open={!!name} onOpenChange={(v) => !v && close()}>
      <DialogContent className="game-dialog advanced-game max-w-lg bg-[#fffdf9] border-2 border-[#ded9d0] rounded-3xl p-5 sm:p-7 shadow-2xl text-[#111827] max-h-[92vh] overflow-y-auto">
        <GameHeader
          title={activityText(name, language).name}
          currentLevel={currentLevel}
          maxLevel={5}
          questionIndex={round}
          totalQuestions={5}
          phase={phase}
          onSelectLevel={(lvl) => {
            setCurrentLevel(lvl);
            initRound(lvl);
          }}
          onExit={close}
          customSubtitle={`Cognitive Training · Level ${currentLevel}`}
        />

        {phase !== "levelComplete" && phase !== "gameComplete" ? (
          <div className="space-y-4 py-2">
            {phase === "show" ? (
              <div className="memory-stage p-6 bg-[#f8f6f0] border-2 border-[#ded9d0] rounded-2xl text-center space-y-3">
                <small className="text-xs text-[#666778] uppercase tracking-wider font-semibold">
                  {name === "Word Scramble" ? t.unscramble : (challenge.target.includes("  ") ? t.rememberOrder : t.rememberItem)}
                </small>
                <div className="text-3xl font-bold text-[#111827] py-2" aria-live="polite">
                  {name === "Word Scramble" ? challenge.instruction.replace("Unscramble: ", "") : displayGameValue(challenge.target, language)}
                </div>
                <p className="text-xs text-[#666778]">{name === "Word Scramble" ? t.chooseWord : t.rememberCarefully}</p>
              </div>
            ) : (
              <div className="question-stage space-y-4">
                <h3 className="text-sm font-bold text-center text-[#111827]">
                  {name === "Word Scramble" ? t.whichWord : t.exactQuestion}
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {challenge.options.map((o) => (
                    <button
                      className={`p-3.5 rounded-2xl border-2 font-bold text-sm transition-all duration-150 ${
                        answer === o
                          ? "bg-[#5c52e8] border-[#5c52e8] text-white shadow-md"
                          : "bg-white border-[#ded9d0] hover:border-[#5c52e8] text-[#111827] shadow-2xs hover:scale-101"
                      }`}
                      key={o}
                      onClick={() => setAnswer(o)}
                    >
                      {displayGameValue(o, language)}
                    </button>
                  ))}
                </div>
                <button
                  className="w-full py-3.5 rounded-2xl bg-[#5c52e8] hover:bg-[#483fd4] disabled:opacity-40 text-white font-bold text-sm shadow-md transition active:scale-98"
                  disabled={!answer}
                  onClick={submit}
                >
                  {round === 4 ? t.seeScore : t.nextRound} &rarr;
                </button>
              </div>
            )}
          </div>
        ) : (
          <GameCompletionModal
            level={currentLevel}
            maxLevel={5}
            score={score}
            accuracy={Math.round((correct / 5) * 100)}
            performanceText={`Level ${currentLevel} completed! Accuracy: ${Math.round((correct / 5) * 100)}%`}
            condition="dementia"
            metrics={resultMetrics}
            saveStatus={saveStatus}
            onNextLevel={() => {
              if (currentLevel < 5) {
                const nextLvl = currentLevel + 1;
                setCurrentLevel(nextLvl);
                initRound(nextLvl);
              }
            }}
            onPlayAgain={() => initRound(currentLevel)}
            onFinish={close}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
