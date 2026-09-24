import { NextResponse } from "next/server";
import { resolveAdhdAuth, assertPatientAccess } from "@/lib/adhd/authHelper";
import { adhdStorage } from "@/lib/adhd/storageService";

const SCREENING_DISCLAIMER =
  "This questionnaire is an educational self-screening tool (aligned with WHO ASRS v1.1 criteria) to assess behavioral patterns. It is NOT a clinical diagnosis of ADHD or any psychiatric condition.";

const ASRS_QUESTIONS = [
  {
    id: "q1",
    domain: "inattention",
    text: "How often do you have trouble wrapping up the final details of a project, once the challenging parts have been done?",
    options: ["Never", "Rarely", "Sometimes", "Often", "Very Often"],
  },
  {
    id: "q2",
    domain: "executive_planning",
    text: "How often do you have difficulty getting things in order when you have to do a task that requires organization?",
    options: ["Never", "Rarely", "Sometimes", "Often", "Very Often"],
  },
  {
    id: "q3",
    domain: "working_memory",
    text: "How often do you have problems remembering appointments or obligations?",
    options: ["Never", "Rarely", "Sometimes", "Often", "Very Often"],
  },
  {
    id: "q4",
    domain: "sustained_attention",
    text: "When you have a task that requires a lot of thought, how often do you avoid or delay getting started?",
    options: ["Never", "Rarely", "Sometimes", "Often", "Very Often"],
  },
  {
    id: "q5",
    domain: "hyperactivity",
    text: "How often do you fidget or squirm with your hands or feet when you have to sit down for a long time?",
    options: ["Never", "Rarely", "Sometimes", "Often", "Very Often"],
  },
  {
    id: "q6",
    domain: "inhibitory_control",
    text: "How often do you feel overly active and compelled to do things, like you were driven by a motor?",
    options: ["Never", "Rarely", "Sometimes", "Often", "Very Often"],
  },
];

export async function GET(request: Request) {
  try {
    const auth = await resolveAdhdAuth(request);
    const url = new URL(request.url);
    const patientId = url.searchParams.get("patientId") || auth.userId || "patient-default";

    if (!assertPatientAccess(auth, patientId)) {
      return NextResponse.json({ error: "Unauthorized access to screening history." }, { status: 403 });
    }

    const history = await adhdStorage.getScreeningHistory(patientId);

    return NextResponse.json({
      ok: true,
      patientId,
      questions: ASRS_QUESTIONS,
      history,
      disclaimer: SCREENING_DISCLAIMER,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load screening questions." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await resolveAdhdAuth(request);
    const body = await request.json().catch(() => ({}));

    const patientId = body.patientId || auth.userId || "patient-default";

    if (!assertPatientAccess(auth, patientId)) {
      return NextResponse.json({ error: "Unauthorized to record screening for this patient." }, { status: 403 });
    }

    const responses = (body.responses && typeof body.responses === "object" ? body.responses : {}) as Record<string, number>;

    // Calculate score (0 to 4 per question, max 24 for 6 questions)
    let totalScore = 0;
    let inattentionScore = 0;
    let hyperactivityScore = 0;

    for (const q of ASRS_QUESTIONS) {
      const val = Math.max(0, Math.min(4, Number(responses[q.id]) || 0));
      totalScore += val;
      if (q.domain === "inattention" || q.domain === "sustained_attention" || q.domain === "working_memory") {
        inattentionScore += val;
      } else {
        hyperactivityScore += val;
      }
    }

    // Stratification
    let headline = "";
    let riskLevel: "low" | "moderate" | "significant" = "low";
    let recommendation = "";

    if (totalScore >= 14) {
      riskLevel = "significant";
      headline = "Responses suggest significant patterns consistent with adult/adolescent ADHD attention and impulse challenges.";
      recommendation = "Consider discussing these results with an ADHD specialist or clinical neuropsychologist for formal evaluation. Focus exercises targeting inhibitory control and working memory are recommended.";
    } else if (totalScore >= 8) {
      riskLevel = "moderate";
      headline = "Responses reflect moderate executive function and focus variability.";
      recommendation = "Cognitive training routines with structured intervals and distractor filtering exercises can be helpful in strengthening day-to-day focus endurance.";
    } else {
      riskLevel = "low";
      headline = "Responses reflect mild or infrequent attention and impulse concerns.";
      recommendation = "Maintain regular cognitive practice to support overall mental fitness and processing speed.";
    }

    const record = await adhdStorage.recordScreening(patientId, responses, totalScore, headline);

    return NextResponse.json({
      ok: true,
      patientId,
      screeningId: record.id,
      score: totalScore,
      maxScore: 24,
      subscores: {
        inattention: inattentionScore,
        hyperactivityImpulsivity: hyperactivityScore,
      },
      riskLevel,
      headline,
      clinicalRecommendation: recommendation,
      evaluatedAt: record.createdAt,
      disclaimer: SCREENING_DISCLAIMER,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to record screening evaluation." },
      { status: 500 }
    );
  }
}
