export type ConditionType = "dementia" | "amnesia" | "adhd";

export type RoleType = "patient" | "caregiver" | "doctor" | "specialist";

export interface ConditionRoleConfig {
  id: RoleType;
  title: string;
  description: string;
  icon: string;
  portalParam?: "doctor" | "care";
}

export interface ConditionDefinition {
  id: ConditionType;
  name: string;
  icon: string;
  badge: string;
  tagline: string;
  summary: string;
  features: string[];
  roles: ConditionRoleConfig[];
}

export const SUPPORTED_CONDITIONS: Record<ConditionType, ConditionDefinition> = {
  dementia: {
    id: "dementia",
    name: "Dementia",
    icon: "🧠",
    badge: "Cognitive & Routine Care",
    tagline: "Comprehensive cognitive exercises, daily routines, and family caregiving.",
    summary:
      "Adaptive cognitive stimulation, memory recall support, daily living assistance, and geofenced safety monitoring for individuals and families.",
    features: [
      "Adaptive cognitive exercises & games",
      "Multilingual voice assistant & memories",
      "Caregiver burnout monitoring & daily activity logs",
      "Doctor clinical risk assessment & appointments",
    ],
    roles: [
      {
        id: "patient",
        title: "Patient",
        description: "Engage in cognitive games, voice memories, and daily routines.",
        icon: "CircleUserRound",
        portalParam: "care",
      },
      {
        id: "caregiver",
        title: "Caregiver",
        description: "Coordinate safety, monitor daily activities, and communicate with doctors.",
        icon: "HeartHandshake",
        portalParam: "care",
      },
      {
        id: "doctor",
        title: "Doctor",
        description: "Review clinical risk timelines, cognitive scores, and schedule care visits.",
        icon: "Stethoscope",
        portalParam: "doctor",
      },
    ],
  },
  amnesia: {
    id: "amnesia",
    name: "Amnesia",
    icon: "🧠",
    badge: "Memory Reinforcement",
    tagline: "Targeted autobiographical recall, personal history, and memory reconstruction.",
    summary:
      "Structured autobiographical memory logs, face-name recognition games, personal media albums, and progressive recall reinforcement.",
    features: [
      "Autobiographical personal history & memory albums",
      "Face-name recognition & story recall exercises",
      "Caregiver daily recall rehearsal & journaling",
      "Doctor memory trajectory tracking & clinical reviews",
    ],
    roles: [
      {
        id: "patient",
        title: "Patient",
        description: "Explore personal memories, practice recall exercises, and view family logs.",
        icon: "CircleUserRound",
        portalParam: "care",
      },
      {
        id: "caregiver",
        title: "Caregiver",
        description: "Curate memories, document daily recall milestones, and support reinforcement.",
        icon: "HeartHandshake",
        portalParam: "care",
      },
      {
        id: "doctor",
        title: "Doctor",
        description: "Evaluate memory recovery progress, recall test data, and therapeutic notes.",
        icon: "Stethoscope",
        portalParam: "doctor",
      },
    ],
  },
  adhd: {
    id: "adhd",
    name: "ADHD",
    icon: "⚡",
    badge: "Attention & Focus",
    tagline: "Focus tracking, executive function structuring, and specialist care.",
    summary:
      "Targeted attention training, structured Pomodoro focus cycles, daily habit organizers, impulse tracking, and ADHD Specialist coordination.",
    features: [
      "Attention & executive function training games",
      "Customizable Focus Cycles (Pomodoro) & micro-breaks",
      "Executive function task breakdown & habit streaks",
      "ADHD Specialist cohort management & AI attention observations",
    ],
    roles: [
      {
        id: "patient",
        title: "Patient",
        description: "Train sustained focus, organize tasks with micro-steps, and track habits.",
        icon: "CircleUserRound",
        portalParam: "care",
      },
      {
        id: "caregiver",
        title: "Caregiver",
        description: "Support daily task completion, log focus trends, and collaborate with specialists.",
        icon: "HeartHandshake",
        portalParam: "care",
      },
      {
        id: "specialist",
        title: "ADHD Specialist",
        description: "Monitor patient attention trends, review focus metrics, and provide clinical recommendations.",
        icon: "Sparkles",
        portalParam: "doctor",
      },
    ],
  },
};

export interface ScreeningQuestion {
  id: string;
  category: ConditionType;
  prompt: string;
  description: string;
}

export interface ScreeningScoreBreakdown {
  dementia: number;
  amnesia: number;
  adhd: number;
}

export interface ScreeningResult {
  condition: ConditionType;
  headline: string;
  summary: string;
  breakdown: ScreeningScoreBreakdown;
  disclaimer: string;
  recommendedRole?: RoleType;
  confidence: "mild" | "moderate" | "high";
}
