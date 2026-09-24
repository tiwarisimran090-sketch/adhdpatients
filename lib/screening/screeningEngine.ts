import type {
  ConditionType,
  ScreeningQuestion,
  ScreeningResult,
  ScreeningScoreBreakdown,
} from "@/lib/types/condition";

export const SCREENING_QUESTIONS: ScreeningQuestion[] = [
  // --- Dementia-related symptoms ---
  {
    id: "dem_recent_events",
    category: "dementia",
    prompt: "Do you or your loved one find it difficult to remember recent events or conversations?",
    description: "e.g., Forgetting what happened earlier in the day or missing recent family events.",
  },
  {
    id: "dem_familiar_faces",
    category: "dementia",
    prompt: "Is there difficulty recognizing familiar people, relatives, or acquaintances?",
    description: "e.g., Hesitation when greeted by close friends or family members.",
  },
  {
    id: "dem_familiar_tasks",
    category: "dementia",
    prompt: "Is it challenging to carry out familiar multi-step routines (like cooking or managing appliances)?",
    description: "e.g., Forgetting steps in a familiar recipe or how to operate household devices.",
  },
  {
    id: "dem_time_place_confusion",
    category: "dementia",
    prompt: "Does confusion about the current date, time of day, or familiar surroundings occur?",
    description: "e.g., Losing track of dates, seasons, or getting disoriented on known neighborhood walks.",
  },
  {
    id: "dem_daily_activities",
    category: "dementia",
    prompt: "Has managing everyday activities (medications, self-care, simple finances) become noticeably harder?",
    description: "e.g., Requiring ongoing reminders or cues for basic daily regimens.",
  },

  // --- Amnesia-related symptoms ---
  {
    id: "amn_memory_gaps",
    category: "amnesia",
    prompt: "Do you experience noticeable gaps or 'blank spots' in memory regarding past periods?",
    description: "e.g., Significant periods of life or events that feel completely inaccessible.",
  },
  {
    id: "amn_personal_info",
    category: "amnesia",
    prompt: "Is there trouble recalling personal biographical details (e.g., past addresses, schools, milestones)?",
    description: "e.g., Difficulty remembering key life milestones or names of childhood institutions.",
  },
  {
    id: "amn_retain_new",
    category: "amnesia",
    prompt: "Is it difficult to retain new information or instructions minutes after hearing them?",
    description: "e.g., Needing newly given instructions repeated multiple times immediately after.",
  },
  {
    id: "amn_repeat_questions",
    category: "amnesia",
    prompt: "Do you catch yourself or your loved one repeatedly asking the exact same question within a short time?",
    description: "e.g., Asking the same question without awareness that it was just answered.",
  },
  {
    id: "amn_specific_experiences",
    category: "amnesia",
    prompt: "Is there trouble recalling specific personal experiences while still knowing general facts?",
    description: "e.g., Knowing that a trip took place, but having zero autobiographical memory of being there.",
  },

  // --- ADHD-related symptoms ---
  {
    id: "adhd_sustained_attention",
    category: "adhd",
    prompt: "Do you find it hard to maintain focus on tasks, reading, or conversations that aren't exciting?",
    description: "e.g., Mind wandering away or zoning out during work, studies, or meetings.",
  },
  {
    id: "adhd_easily_distracted",
    category: "adhd",
    prompt: "Are you easily pulled away by extraneous sounds, thoughts, or visual distractions?",
    description: "e.g., Stopping mid-task because something caught your eye or an unrelated idea struck.",
  },
  {
    id: "adhd_forgetfulness",
    category: "adhd",
    prompt: "Is forgetfulness common with daily items (keys, phone, glasses) or scheduled appointments?",
    description: "e.g., Misplacing everyday items or missing deadlines despite intentions.",
  },
  {
    id: "adhd_organization",
    category: "adhd",
    prompt: "Do you struggle with organizing tasks, prioritizing work, or estimating how long tasks take?",
    description: "e.g., Feeling overwhelmed starting complex tasks or chronic procrastination.",
  },
  {
    id: "adhd_completing_tasks",
    category: "adhd",
    prompt: "Do you start multiple projects with enthusiasm but find it very tough to finish them?",
    description: "e.g., Leaving projects 80% done and jumping to a new compelling activity.",
  },
  {
    id: "adhd_restlessness_impulse",
    category: "adhd",
    prompt: "Do you experience physical or mental restlessness, fidgeting, or impulsive decisions?",
    description: "e.g., Feeling driven as if by a motor, interrupting others, or acting on sudden urges.",
  },
];

export const ANSWER_OPTIONS = [
  { value: 0, label: "Rarely / Never", points: 0 },
  { value: 1, label: "Sometimes", points: 1 },
  { value: 2, label: "Frequently", points: 2 },
  { value: 3, label: "Almost Always", points: 3 },
];

export const CLINICAL_SCREENING_DISCLAIMER =
  "This screening does not provide a medical diagnosis. Please consult a qualified healthcare professional for proper evaluation.";

export interface ScreeningEngineInterface {
  evaluate(answers: Record<string, number>): ScreeningResult;
}

/**
 * Standard rule-based screening engine.
 * Modular and implementable by future ML classifiers (e.g. Random Forest / LLM classifier).
 */
export class RuleBasedScreeningEngine implements ScreeningEngineInterface {
  evaluate(answers: Record<string, number>): ScreeningResult {
    let dementiaScore = 0;
    let dementiaMax = 0;
    let amnesiaScore = 0;
    let amnesiaMax = 0;
    let adhdScore = 0;
    let adhdMax = 0;

    for (const q of SCREENING_QUESTIONS) {
      const val = answers[q.id] ?? 0;
      if (q.category === "dementia") {
        dementiaScore += val;
        dementiaMax += 3;
      } else if (q.category === "amnesia") {
        amnesiaScore += val;
        amnesiaMax += 3;
      } else if (q.category === "adhd") {
        adhdScore += val;
        adhdMax += 3;
      }
    }

    const dementiaPct = dementiaMax > 0 ? Math.round((dementiaScore / dementiaMax) * 100) : 0;
    const amnesiaPct = amnesiaMax > 0 ? Math.round((amnesiaScore / amnesiaMax) * 100) : 0;
    const adhdPct = adhdMax > 0 ? Math.round((adhdScore / adhdMax) * 100) : 0;

    const breakdown: ScreeningScoreBreakdown = {
      dementia: dementiaPct,
      amnesia: amnesiaPct,
      adhd: adhdPct,
    };

    // Determine highest scoring condition
    let condition: ConditionType = "adhd";
    let highestScore = adhdPct;

    if (dementiaPct > highestScore && dementiaPct >= amnesiaPct) {
      condition = "dementia";
      highestScore = dementiaPct;
    } else if (amnesiaPct > highestScore) {
      condition = "amnesia";
      highestScore = amnesiaPct;
    } else if (adhdPct >= dementiaPct && adhdPct >= amnesiaPct) {
      condition = "adhd";
      highestScore = adhdPct;
    }

    let confidence: "mild" | "moderate" | "high" = "mild";
    if (highestScore >= 65) confidence = "high";
    else if (highestScore >= 35) confidence = "moderate";

    let headline = "";
    let summary = "";

    switch (condition) {
      case "adhd":
        headline = "Your responses are most consistent with ADHD-related attention and executive function difficulties.";
        summary =
          "You reported difficulties with sustained attention, task organization, distractibility, or restlessness. The ADHD pathway provides focus timers, executive function structuring tools, and ADHD Specialist coordination.";
        break;
      case "amnesia":
        headline = "Your responses are most consistent with Amnesia and autobiographical memory recall challenges.";
        summary =
          "You reported notable memory gaps, difficulty recalling specific past experiences, or retaining new details. The Amnesia pathway emphasizes personalized memory albums, face-name recall, and structured memory reinforcement.";
        break;
      case "dementia":
      default:
        headline = "Your responses are most consistent with Dementia and general cognitive routine support needs.";
        summary =
          "You reported memory recall challenges regarding recent events, familiar tasks, or everyday activities. The Dementia pathway provides adaptive cognitive stimulation, gentle routines, caregiver monitoring, and doctor review.";
        break;
    }

    return {
      condition,
      headline,
      summary,
      breakdown,
      disclaimer: CLINICAL_SCREENING_DISCLAIMER,
      confidence,
    };
  }
}

export const defaultScreeningEngine = new RuleBasedScreeningEngine();

export function calculateScreeningResult(answers: Record<string, number>): ScreeningResult {
  return defaultScreeningEngine.evaluate(answers);
}
