import { NextResponse } from "next/server";
import { ADHD_GAME_CATALOG, getAdhdGameMetadata } from "@/lib/adhd/gameCatalog";
import { ADHD_ALL_FACTORS } from "@/lib/adhd/types";

const CLINICAL_DISCLAIMER =
  "Neurovia ADHD cognitive games are non-diagnostic, supportive training tools designed for executive function practice. They do not constitute or replace formal clinical or psychological evaluation.";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const gameId = url.searchParams.get("gameId");

    if (gameId) {
      const game = getAdhdGameMetadata(gameId);
      if (!game) {
        return NextResponse.json(
          { error: `ADHD game with id '${gameId}' not found.` },
          { status: 404 }
        );
      }
      return NextResponse.json({
        ok: true,
        game,
        disclaimer: CLINICAL_DISCLAIMER,
      });
    }

    return NextResponse.json({
      ok: true,
      games: ADHD_GAME_CATALOG,
      totalGames: ADHD_GAME_CATALOG.length,
      cognitiveDimensions: {
        core: [
          { key: "sustained_attention", label: "Sustained Attention", description: "Vigilance over continuous intervals" },
          { key: "selective_attention", label: "Selective Attention", description: "Filtering target stimuli against salient distractors" },
          { key: "inhibitory_control", label: "Inhibitory Control", description: "Withholding prepotent motor responses" },
          { key: "working_memory", label: "Working Memory", description: "Active maintenance and mental manipulation of items" },
          { key: "cognitive_flexibility", label: "Cognitive Flexibility", description: "Rapid adaptation across shifting rule sets" },
          { key: "executive_function", label: "Executive Function", description: "Multi-step sequencing, prioritization, and goal pursuit" },
        ],
        secondary: [
          { key: "processing_speed", label: "Processing Speed", description: "Pacing of sensory identification and motor output" },
          { key: "response_accuracy", label: "Response Accuracy", description: "Precision and error minimization" },
          { key: "time_management", label: "Time Management", description: "Temporal awareness and pacing adherence" },
        ],
        allFactors: ADHD_ALL_FACTORS,
      },
      difficultyLevels: [
        { level: 1, label: "Foundational", description: "Extended stimulus presentation, minimal distractors, forgiving intervals" },
        { level: 2, label: "Moderate", description: "Standard clinical pacing, mild distractor introduction" },
        { level: 3, label: "Intermediate", description: "Higher velocity, variable ISIs, increased cognitive load" },
        { level: 4, label: "Advanced", description: "Brief stimulus windows, complex distractors, task switching" },
        { level: 5, label: "Peak Challenge", description: "Maximum sensory load, rapid inhibition demands, multi-factor integration" },
      ],
      disclaimer: CLINICAL_DISCLAIMER,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load ADHD game metadata" },
      { status: 500 }
    );
  }
}
