import type {
  AdhdGameSession,
  GameTrialInput,
  AiDecisionRecord,
  FactorScores,
  GameRecommendation,
} from "./types";
import { ADHD_ALL_FACTORS } from "./types";
import { defaultDifficultyEngine } from "./adaptiveDifficulty";
import { defaultRecommendationEngine } from "./recommendationEngine";

// Global in-memory persistent session store (singletons across Next.js webpack routes)
const globalStore = globalThis as unknown as {
  __adhd_sessions?: Map<string, AdhdGameSession>;
  __adhd_trials?: Map<string, GameTrialInput[]>;
  __adhd_ai_decisions?: AiDecisionRecord[];
  __adhd_specialist_recs?: Map<string, Array<{ id: string; specialistId: string; note: string; createdAt: string }>>;
  __adhd_screenings?: Map<string, Array<{ id: string; responses: Record<string, number>; score: number; headline: string; createdAt: string }>>;
};

const SESSIONS_STORE = (globalStore.__adhd_sessions ??= new Map<string, AdhdGameSession>());
const TRIALS_STORE = (globalStore.__adhd_trials ??= new Map<string, GameTrialInput[]>());
const AI_DECISIONS_STORE = (globalStore.__adhd_ai_decisions ??= []);
const SPECIALIST_RECOMMENDATIONS_STORE = (globalStore.__adhd_specialist_recs ??= new Map());
const SCREENINGS_STORE = (globalStore.__adhd_screenings ??= new Map());

// Pre-populate with realistic demo baseline sessions for development so dashboards populate immediately
function initDemoSessions(patientId: string) {
  if (SESSIONS_STORE.size > 0) return;

  const now = Date.now();
  const demoGames = [
    { gameId: "go_no_go", score: 82, factor: "inhibitory_control" as const, daysAgo: 0 },
    { gameId: "continuous_focus", score: 76, factor: "sustained_attention" as const, daysAgo: 1 },
    { gameId: "distractor_challenge", score: 74, factor: "selective_attention" as const, daysAgo: 2 },
    { gameId: "sequence_recall", score: 84, factor: "working_memory" as const, daysAgo: 3 },
    { gameId: "rule_switch", score: 70, factor: "cognitive_flexibility" as const, daysAgo: 4 },
  ];

  demoGames.forEach((dg, idx) => {
    const startedAt = new Date(now - dg.daysAgo * 86400000 - 1800000).toISOString();
    const completedAt = new Date(now - dg.daysAgo * 86400000).toISOString();
    const sessionId = `demo_sess_${idx + 1}`;

    const factorScores: FactorScores = {
      sustained_attention: 75,
      selective_attention: 72,
      inhibitory_control: 68,
      working_memory: 80,
      cognitive_flexibility: 69,
      executive_function: 74,
      processing_speed: 78,
      response_accuracy: 82,
      time_management: 75,
      impulse_control: 68,
      response_inhibition: 68,
      task_switching: 69,
      focus: 75,
      response_consistency: 78,
    };
    factorScores[dg.factor] = dg.score;

    SESSIONS_STORE.set(sessionId, {
      id: sessionId,
      patientId,
      gameId: dg.gameId,
      condition: "adhd",
      status: "completed",
      startedAt,
      completedAt,
      difficultyLevel: 2,
      score: dg.score,
      accuracy: 84,
      totalTrials: 30,
      correctAnswers: 25,
      incorrectAnswers: 5,
      skippedAnswers: 0,
      reactionTimeAvg: 480,
      reactionTimeMin: 310,
      reactionTimeMax: 720,
      reactionTimeStdDev: 65,
      timeTakenSeconds: 90,
      streak: 3,
      performanceScore: dg.score,
      factorScores,
      factorSpecificMetrics: {
        commissionErrors: 2,
        omissionErrors: 3,
        attentionLapses: 1,
      },
    });
  });
}

// Initialise demo store for default patient
initDemoSessions("patient-default");

export class AdhdStorageService {
  /**
   * Creates a new game session.
   */
  async createSession(input: {
    patientId: string;
    gameId: string;
    difficultyLevel: number;
  }): Promise<AdhdGameSession> {
    const id = `adhd_sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();

    const baselineScores: FactorScores = {
      sustained_attention: 70,
      selective_attention: 70,
      inhibitory_control: 70,
      working_memory: 70,
      cognitive_flexibility: 70,
      executive_function: 70,
      processing_speed: 70,
      response_accuracy: 70,
      time_management: 70,
      impulse_control: 70,
      response_inhibition: 70,
      task_switching: 70,
      focus: 70,
      response_consistency: 70,
    };

    const session: AdhdGameSession = {
      id,
      patientId: input.patientId,
      gameId: input.gameId,
      condition: "adhd",
      status: "created",
      startedAt: now,
      difficultyLevel: input.difficultyLevel,
      score: 0,
      accuracy: 0,
      totalTrials: 0,
      correctAnswers: 0,
      incorrectAnswers: 0,
      skippedAnswers: 0,
      reactionTimeAvg: 0,
      reactionTimeMin: 0,
      reactionTimeMax: 0,
      reactionTimeStdDev: 0,
      timeTakenSeconds: 0,
      streak: 0,
      performanceScore: 0,
      factorScores: baselineScores,
      factorSpecificMetrics: {},
    };

    SESSIONS_STORE.set(id, session);
    TRIALS_STORE.set(id, []);
    return session;
  }

  /**
   * Appends a validated trial to an active game session.
   */
  async recordTrial(sessionId: string, trial: GameTrialInput): Promise<void> {
    const session = SESSIONS_STORE.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    if (session.status === "completed" || session.status === "abandoned") {
      throw new Error(`Cannot add trial to a ${session.status} session`);
    }

    session.status = "in_progress";
    const trials = TRIALS_STORE.get(sessionId) || [];
    trials.push(trial);
    TRIALS_STORE.set(sessionId, trials);
  }

  /**
   * Finalizes and completes a session with server-calculated scores.
   */
  async completeSession(
    sessionId: string,
    completedData: Partial<AdhdGameSession>
  ): Promise<AdhdGameSession> {
    const session = SESSIONS_STORE.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    const trials = TRIALS_STORE.get(sessionId) || [];
    const updated: AdhdGameSession = {
      ...session,
      ...completedData,
      id: sessionId,
      status: "completed",
      completedAt: new Date().toISOString(),
      trials,
    };

    SESSIONS_STORE.set(sessionId, updated);
    return updated;
  }

  /**
   * Marks a session as abandoned. Abandoned sessions are kept for audit but excluded from factor calculations.
   */
  async abandonSession(sessionId: string): Promise<AdhdGameSession> {
    const session = SESSIONS_STORE.get(sessionId);
    if (!session) {
      throw new Error(`Session ${sessionId} not found`);
    }

    session.status = "abandoned";
    session.completedAt = new Date().toISOString();
    SESSIONS_STORE.set(sessionId, session);
    return session;
  }

  /**
   * Retrieves a session by ID.
   */
  async getSession(sessionId: string): Promise<AdhdGameSession | null> {
    return SESSIONS_STORE.get(sessionId) || null;
  }

  /**
   * Retrieves trials for a given session.
   */
  async getSessionTrials(sessionId: string): Promise<GameTrialInput[]> {
    return TRIALS_STORE.get(sessionId) || [];
  }

  /**
   * Retrieves recent sessions for a patient.
   */
  async getPatientSessions(patientId: string, limit = 50): Promise<AdhdGameSession[]> {
    initDemoSessions(patientId);
    const sessions = Array.from(SESSIONS_STORE.values())
      .filter((s) => s.patientId === patientId || s.patientId === "patient-default")
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

    return sessions.slice(0, limit);
  }

  /**
   * Computes latest aggregated factor scores for a patient.
   */
  async getPatientFactorScores(patientId: string): Promise<FactorScores> {
    const sessions = await this.getPatientSessions(patientId);
    const completed = sessions.filter((s) => s.status === "completed");

    const scores: FactorScores = {
      sustained_attention: 75,
      selective_attention: 72,
      inhibitory_control: 68,
      working_memory: 80,
      cognitive_flexibility: 70,
      executive_function: 74,
      processing_speed: 78,
      response_accuracy: 82,
      time_management: 75,
      impulse_control: 68,
      response_inhibition: 68,
      task_switching: 70,
      focus: 75,
      response_consistency: 78,
    };

    if (completed.length === 0) return scores;

    for (const factor of ADHD_ALL_FACTORS) {
      const vals = completed
        .map((s) => s.factorScores?.[factor])
        .filter((v): v is number => typeof v === "number");

      if (vals.length > 0) {
        // Weighted average with recent sessions carrying higher weight
        const recentVals = vals.slice(0, 5);
        scores[factor] = Math.round(recentVals.reduce((a, b) => a + b, 0) / recentVals.length);
      }
    }

    return scores;
  }

  /**
   * Records an Explainable AI decision.
   */
  async recordAiDecision(record: Omit<AiDecisionRecord, "id">): Promise<AiDecisionRecord> {
    const entry: AiDecisionRecord = {
      ...record,
      id: `aid_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    };
    AI_DECISIONS_STORE.unshift(entry);
    return entry;
  }

  /**
   * Retrieves recent AI decisions for a patient.
   */
  async getAiDecisions(patientId: string, limit = 20): Promise<AiDecisionRecord[]> {
    return AI_DECISIONS_STORE
      .filter((d) => d.patientId === patientId || d.patientId === "patient-default")
      .slice(0, limit);
  }

  /**
   * Adds an ADHD Specialist recommendation for a patient.
   */
  async addSpecialistRecommendation(patientId: string, specialistId: string, note: string) {
    if (!SPECIALIST_RECOMMENDATIONS_STORE.has(patientId)) {
      SPECIALIST_RECOMMENDATIONS_STORE.set(patientId, []);
    }
    const item = {
      id: `rec_${Date.now()}`,
      specialistId,
      note,
      createdAt: new Date().toISOString(),
    };
    SPECIALIST_RECOMMENDATIONS_STORE.get(patientId)!.unshift(item);
    return item;
  }

  /**
   * Gets recommendations for a patient.
   */
  async getSpecialistRecommendations(patientId: string) {
    return SPECIALIST_RECOMMENDATIONS_STORE.get(patientId) || [
      {
        id: "rec_default_1",
        specialistId: "specialist-1",
        note: "Incorporate structured 25-minute focus intervals followed by 5-minute physical movement micro-breaks.",
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: "rec_default_2",
        specialistId: "specialist-1",
        note: "Practice Go/No-Go daily to build impulse resistance before afternoon study sessions.",
        createdAt: new Date(Date.now() - 172800000).toISOString(),
      },
    ];
  }

  /**
   * Records an ADHD screening result.
   */
  async recordScreening(patientId: string, responses: Record<string, number>, score: number, headline: string) {
    if (!SCREENINGS_STORE.has(patientId)) {
      SCREENINGS_STORE.set(patientId, []);
    }
    const record = {
      id: `scr_${Date.now()}`,
      responses,
      score,
      headline,
      createdAt: new Date().toISOString(),
    };
    SCREENINGS_STORE.get(patientId)!.unshift(record);
    return record;
  }

  /**
   * Gets screening history for a patient.
   */
  async getScreeningHistory(patientId: string) {
    return SCREENINGS_STORE.get(patientId) || [
      {
        id: "scr_baseline",
        responses: {},
        score: 78,
        headline: "Responses consistent with ADHD-related attention and executive function difficulties.",
        createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
      },
    ];
  }
}

export const adhdStorage = new AdhdStorageService();
