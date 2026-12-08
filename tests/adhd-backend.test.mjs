import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createServer } from "vite";

const vite = await createServer({
  appType: "custom",
  configFile: false,
  root: new URL("..", import.meta.url).pathname,
  resolve: { alias: { "@": new URL("..", import.meta.url).pathname } },
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false },
});

after(async () => vite.close());

// 1. GAME CATALOG & METADATA TESTS
test("ADHD Catalog defines all 8 core ADHD games with 5 difficulty levels each", async () => {
  const { ADHD_GAME_CATALOG, getAllAdhdGames } = await vite.ssrLoadModule("/lib/adhd/gameCatalog.ts");
  const games = getAllAdhdGames();

  assert.ok(games.length >= 8, `Expected at least 8 games, got ${games.length}`);

  const expectedGameIds = [
    "go_no_go",
    "continuous_focus",
    "target_hunt",
    "distractor_challenge",
    "sequence_recall",
    "rule_switch",
    "task_planner",
    "rapid_match",
  ];

  for (const expectedId of expectedGameIds) {
    const game = ADHD_GAME_CATALOG[expectedId];
    assert.ok(game, `Expected game ${expectedId} to exist in catalog`);
    assert.ok(game.difficultyLevels.length >= 5, `Game ${expectedId} must have at least 5 difficulty levels`);

    // Verify difficulty level progression (Level 1 should have longer stimulus than Level 5)
    assert.equal(game.difficultyLevels[0].level, 1);
    assert.equal(game.difficultyLevels[4].level, 5);
    assert.ok(
      game.difficultyLevels[0].stimulusDurationMs >= game.difficultyLevels[4].stimulusDurationMs,
      `Game ${expectedId} Level 1 stimulus duration should be >= Level 5`
    );
  }
});

test("ADHD dimensions map all 6 core and 3 secondary factors", async () => {
  const { ADHD_ALL_FACTORS } = await vite.ssrLoadModule("/lib/adhd/types.ts");
  assert.ok(ADHD_ALL_FACTORS.length >= 9, `Expected at least 9 factors, got ${ADHD_ALL_FACTORS.length}`);
  assert.ok(ADHD_ALL_FACTORS.includes("sustained_attention"));
  assert.ok(ADHD_ALL_FACTORS.includes("selective_attention"));
  assert.ok(ADHD_ALL_FACTORS.includes("inhibitory_control"));
  assert.ok(ADHD_ALL_FACTORS.includes("working_memory"));
  assert.ok(ADHD_ALL_FACTORS.includes("cognitive_flexibility"));
  assert.ok(ADHD_ALL_FACTORS.includes("executive_function"));
  assert.ok(ADHD_ALL_FACTORS.includes("processing_speed"));
  assert.ok(ADHD_ALL_FACTORS.includes("response_accuracy"));
  assert.ok(ADHD_ALL_FACTORS.includes("time_management"));
});

// 2. TRIAL VALIDATION & ANTI-CHEATING TESTS
test("Trial validator rejects physiologically implausible reaction times (< 80ms)", async () => {
  const { calculateServerSideScore, ValidationError } = await vite.ssrLoadModule("/lib/adhd/scoringService.ts");

  const invalidTrials = [
    {
      trialNumber: 1,
      stimulus: "circle",
      expectedResponse: "press",
      actualResponse: "press",
      isCorrect: true,
      reactionTimeMs: 40, // Bot / script sub-physiological speed
      wasTarget: true,
      wasDistractor: false,
      difficultyLevel: 1,
      timestamp: "2026-09-24T10:00:00.000Z",
    },
  ];

  assert.throws(
    () => calculateServerSideScore("go_no_go", 1, invalidTrials, 10),
    ValidationError,
    "Expected ValidationError for reaction time < 80ms"
  );
});

test("Trial validator rejects non-monotonic timestamps", async () => {
  const { calculateServerSideScore, ValidationError } = await vite.ssrLoadModule("/lib/adhd/scoringService.ts");

  const nonMonotonicTrials = [
    {
      trialNumber: 1,
      stimulus: "circle",
      expectedResponse: "press",
      actualResponse: "press",
      isCorrect: true,
      reactionTimeMs: 350,
      wasTarget: true,
      wasDistractor: false,
      difficultyLevel: 1,
      timestamp: "2026-09-24T10:00:10.000Z",
    },
    {
      trialNumber: 2,
      stimulus: "triangle",
      expectedResponse: "pass",
      actualResponse: "pass",
      isCorrect: true,
      reactionTimeMs: 420,
      wasTarget: false,
      wasDistractor: true,
      difficultyLevel: 1,
      timestamp: "2026-09-24T09:59:00.000Z", // Timestamp in the past
    },
  ];

  assert.throws(
    () => calculateServerSideScore("go_no_go", 1, nonMonotonicTrials, 20),
    ValidationError,
    "Expected ValidationError for non-monotonic timestamps"
  );
});

// 3. SERVER-SIDE SCORING ALGORITHMS
test("Go/No-Go scoring heavily penalizes false alarms (commission errors / impulsivity)", async () => {
  const { calculateServerSideScore } = await vite.ssrLoadModule("/lib/adhd/scoringService.ts");

  // Patient A: 10 Go trials correct, 0 commission errors on No-Go
  const cleanTrials = [
    ...Array.from({ length: 10 }, (_, i) => ({
      trialNumber: i + 1,
      stimulus: "green_circle",
      expectedResponse: "press",
      actualResponse: "press",
      isCorrect: true,
      reactionTimeMs: 420,
      wasTarget: true,
      wasDistractor: false,
      difficultyLevel: 2,
      timestamp: new Date(Date.now() + i * 1000).toISOString(),
    })),
    ...Array.from({ length: 5 }, (_, i) => ({
      trialNumber: i + 11,
      stimulus: "red_square",
      expectedResponse: "none",
      actualResponse: "none",
      isCorrect: true,
      reactionTimeMs: 0,
      wasTarget: false,
      wasDistractor: true,
      difficultyLevel: 2,
      timestamp: new Date(Date.now() + (i + 10) * 1000).toISOString(),
    })),
  ];

  // Patient B: 10 Go trials correct, but failed all 5 No-Go trials (high impulsivity)
  const impulsiveTrials = [
    ...Array.from({ length: 10 }, (_, i) => ({
      trialNumber: i + 1,
      stimulus: "green_circle",
      expectedResponse: "press",
      actualResponse: "press",
      isCorrect: true,
      reactionTimeMs: 420,
      wasTarget: true,
      wasDistractor: false,
      difficultyLevel: 2,
      timestamp: new Date(Date.now() + i * 1000).toISOString(),
    })),
    ...Array.from({ length: 5 }, (_, i) => ({
      trialNumber: i + 11,
      stimulus: "red_square",
      expectedResponse: "none",
      actualResponse: "press", // Impulse failure
      isCorrect: false,
      reactionTimeMs: 290,
      wasTarget: false,
      wasDistractor: true,
      difficultyLevel: 2,
      timestamp: new Date(Date.now() + (i + 10) * 1000).toISOString(),
    })),
  ];

  const cleanScore = calculateServerSideScore("go_no_go", 2, cleanTrials, 30);
  const impulsiveScore = calculateServerSideScore("go_no_go", 2, impulsiveTrials, 30);

  assert.equal(cleanScore.factorSpecificMetrics.commissionErrors, 0);
  assert.equal(impulsiveScore.factorSpecificMetrics.commissionErrors, 5);
  assert.ok(
    cleanScore.score > impulsiveScore.score + 35,
    `Clean score (${cleanScore.score}) should strongly exceed impulsive score (${impulsiveScore.score})`
  );
  assert.ok(cleanScore.factorScores.inhibitory_control > impulsiveScore.factorScores.inhibitory_control);
});

test("Rule Switch scoring calculates switch-cost latency and penalizes perseveration", async () => {
  const { calculateServerSideScore } = await vite.ssrLoadModule("/lib/adhd/scoringService.ts");

  const ruleSwitchTrials = [
    {
      trialNumber: 1,
      stimulus: "color_red",
      expectedResponse: "left",
      actualResponse: "left",
      isCorrect: true,
      reactionTimeMs: 450,
      wasTarget: true,
      wasDistractor: false,
      difficultyLevel: 2,
      isSwitchTrial: false,
      timestamp: "2026-09-24T10:00:01.000Z",
    },
    {
      trialNumber: 2,
      stimulus: "shape_triangle",
      expectedResponse: "right",
      actualResponse: "right",
      isCorrect: true,
      reactionTimeMs: 780, // Switch cost latency
      wasTarget: true,
      wasDistractor: false,
      difficultyLevel: 2,
      isSwitchTrial: true,
      timestamp: "2026-09-24T10:00:03.000Z",
    },
  ];

  const result = calculateServerSideScore("rule_switch", 2, ruleSwitchTrials, 10);
  assert.ok(result.factorSpecificMetrics.switchCostMs > 0, "Switch cost latency should be detected");
  assert.equal(typeof result.factorScores.cognitive_flexibility, "number");
});

test("Continuous Focus detects attention lapses (> 2x average RT)", async () => {
  const { calculateServerSideScore } = await vite.ssrLoadModule("/lib/adhd/scoringService.ts");

  const focusTrials = [
    ...Array.from({ length: 8 }, (_, i) => ({
      trialNumber: i + 1,
      stimulus: "target_dot",
      expectedResponse: "tap",
      actualResponse: "tap",
      isCorrect: true,
      reactionTimeMs: 380,
      wasTarget: true,
      wasDistractor: false,
      difficultyLevel: 2,
      timestamp: new Date(Date.now() + i * 1000).toISOString(),
    })),
    // 2 attention lapses (RT > 850ms)
    {
      trialNumber: 9,
      stimulus: "target_dot",
      expectedResponse: "tap",
      actualResponse: "tap",
      isCorrect: true,
      reactionTimeMs: 1100,
      wasTarget: true,
      wasDistractor: false,
      difficultyLevel: 2,
      timestamp: new Date(Date.now() + 9000).toISOString(),
    },
    {
      trialNumber: 10,
      stimulus: "target_dot",
      expectedResponse: "tap",
      actualResponse: "tap",
      isCorrect: true,
      reactionTimeMs: 1250,
      wasTarget: true,
      wasDistractor: false,
      difficultyLevel: 2,
      timestamp: new Date(Date.now() + 10000).toISOString(),
    },
  ];

  const result = calculateServerSideScore("continuous_focus", 2, focusTrials, 20);
  assert.equal(result.factorSpecificMetrics.attentionLapses, 2);
  assert.ok(result.factorSpecificMetrics.reactionTimeStdDev > 100);
});

// 4. TRANSPARENT ADAPTIVE DIFFICULTY ENGINE TESTS
test("Adaptive Difficulty advances level on sustained high accuracy and low volatility", async () => {
  const { defaultDifficultyEngine } = await vite.ssrLoadModule("/lib/adhd/adaptiveDifficulty.ts");

  const consistentHistory = [
    {
      id: "sess_1",
      gameId: "go_no_go",
      status: "completed",
      performanceScore: 88,
      accuracy: 92,
      difficultyLevel: 2,
      reactionTimeAvg: 420,
    },
    {
      id: "sess_2",
      gameId: "go_no_go",
      status: "completed",
      performanceScore: 86,
      accuracy: 90,
      difficultyLevel: 2,
      reactionTimeAvg: 410,
    },
  ];

  const decision = defaultDifficultyEngine.predict({
    gameId: "go_no_go",
    currentLevel: 2,
    currentSessionScore: 90,
    currentAccuracy: 95,
    currentReactionTimeAvg: 395,
    recentSessions: consistentHistory,
  });

  assert.equal(decision.label, "level_up");
  assert.equal(decision.nextLevel, 3);
  assert.equal(decision.delta, 1);
  assert.ok(decision.confidence >= 0.85);
  assert.match(decision.reason, /Advancing to Level 3/);
  assert.equal(decision.modelVersion, "rule-based-v1");
});

test("Adaptive Difficulty decreases level on parameter overload / fatigue", async () => {
  const { defaultDifficultyEngine } = await vite.ssrLoadModule("/lib/adhd/adaptiveDifficulty.ts");

  const strugglingHistory = [
    {
      id: "sess_1",
      gameId: "target_hunt",
      status: "completed",
      performanceScore: 42,
      accuracy: 45,
      difficultyLevel: 4,
      reactionTimeAvg: 680,
    },
    {
      id: "sess_2",
      gameId: "target_hunt",
      status: "completed",
      performanceScore: 46,
      accuracy: 48,
      difficultyLevel: 4,
      reactionTimeAvg: 650,
    },
  ];

  const decision = defaultDifficultyEngine.predict({
    gameId: "target_hunt",
    currentLevel: 4,
    currentSessionScore: 40,
    currentAccuracy: 44,
    currentReactionTimeAvg: 710,
    recentSessions: strugglingHistory,
  });

  assert.equal(decision.label, "level_down");
  assert.equal(decision.nextLevel, 3);
  assert.equal(decision.delta, -1);
  assert.match(decision.reason, /Reducing stimulus difficulty/);
});

test("Adaptive Difficulty maintains level when performance is volatile", async () => {
  const { defaultDifficultyEngine } = await vite.ssrLoadModule("/lib/adhd/adaptiveDifficulty.ts");

  // Highly erratic scores (e.g. 95 then 45 then 90) -> high standard deviation
  const volatileHistory = [
    {
      id: "sess_1",
      gameId: "rule_switch",
      status: "completed",
      performanceScore: 45,
      accuracy: 50,
      difficultyLevel: 3,
      reactionTimeAvg: 550,
    },
    {
      id: "sess_2",
      gameId: "rule_switch",
      status: "completed",
      performanceScore: 95,
      accuracy: 94,
      difficultyLevel: 3,
      reactionTimeAvg: 400,
    },
  ];

  const decision = defaultDifficultyEngine.predict({
    gameId: "rule_switch",
    currentLevel: 3,
    currentSessionScore: 88,
    currentAccuracy: 86,
    currentReactionTimeAvg: 420,
    recentSessions: volatileHistory,
  });

  assert.equal(decision.label, "maintain");
  assert.equal(decision.nextLevel, 3);
  assert.equal(decision.delta, 0);
  assert.match(decision.reason, /variability/);
});

test("Adaptive Difficulty feature extractor produces 7 numerical features", async () => {
  const { defaultDifficultyEngine } = await vite.ssrLoadModule("/lib/adhd/adaptiveDifficulty.ts");
  const features = defaultDifficultyEngine.extractMlFeatures({
    gameId: "go_no_go",
    currentLevel: 2,
    currentScore: 85,
    currentAccuracy: 90,
    currentReactionTimeAvg: 420,
    recentSessions: [],
  });
  assert.equal(features.length, 7);
  assert.equal(features[0], 2); // currentLevel
  assert.equal(features[1], 85); // currentScore
});

// 5. ADAPTIVE GAME RECOMMENDATION ENGINE TESTS
test("Recommendation engine targets weakest cognitive factor and prevents consecutive game repetition", async () => {
  const { defaultRecommendationEngine } = await vite.ssrLoadModule("/lib/adhd/recommendationEngine.ts");

  // Patient with weakest factor: inhibitory_control
  const factorScores = {
    sustained_attention: 85,
    selective_attention: 82,
    inhibitory_control: 58, // Weakest
    working_memory: 80,
    cognitive_flexibility: 78,
    executive_function: 80,
    processing_speed: 76,
    response_accuracy: 84,
    time_management: 75,
  };

  // Scenario 1: Last game was rule_switch. Should recommend Go/No-Go
  const recommendation1 = defaultRecommendationEngine.recommend({
    factorScores,
    recentSessions: [
      {
        id: "sess_1",
        gameId: "rule_switch",
        status: "completed",
        startedAt: new Date().toISOString(),
      },
    ],
  });

  assert.equal(recommendation1.targetFactor, "inhibitory_control");
  assert.equal(recommendation1.recommendedGameId, "go_no_go");
  assert.ok(recommendation1.disclaimer.length > 20);

  // Scenario 2: If immediately prior game WAS go_no_go, it must select a diverse alternate candidate (e.g. distractor_challenge)
  const recommendation2 = defaultRecommendationEngine.recommend({
    factorScores,
    recentSessions: [
      {
        id: "sess_2",
        gameId: "go_no_go",
        status: "completed",
        startedAt: new Date().toISOString(),
      },
    ],
  });

  assert.notEqual(recommendation2.recommendedGameId, "go_no_go", "Must not recommend the same game consecutively");
});

// 6. TIME-SERIES ANALYTICS TESTS
test("Time-series correctly determines improving, stable, and declining trajectories", async () => {
  const { calculateFactorTrends, generateWeeklySummary } = await vite.ssrLoadModule("/lib/adhd/timeSeriesService.ts");

  // 6 sessions with improving working memory (70 -> 72 -> 75 -> 84 -> 86 -> 88)
  const sessions = [
    {
      id: "s6",
      status: "completed",
      startedAt: "2026-09-24T10:00:00Z",
      performanceScore: 88,
      factorScores: { working_memory: 88, sustained_attention: 75 },
    },
    {
      id: "s5",
      status: "completed",
      startedAt: "2026-09-23T10:00:00Z",
      performanceScore: 86,
      factorScores: { working_memory: 86, sustained_attention: 74 },
    },
    {
      id: "s4",
      status: "completed",
      startedAt: "2026-09-22T10:00:00Z",
      performanceScore: 84,
      factorScores: { working_memory: 84, sustained_attention: 76 },
    },
    {
      id: "s3",
      status: "completed",
      startedAt: "2026-09-21T10:00:00Z",
      performanceScore: 75,
      factorScores: { working_memory: 75, sustained_attention: 75 },
    },
    {
      id: "s2",
      status: "completed",
      startedAt: "2026-09-20T10:00:00Z",
      performanceScore: 72,
      factorScores: { working_memory: 72, sustained_attention: 75 },
    },
    {
      id: "s1",
      status: "completed",
      startedAt: "2026-09-19T10:00:00Z",
      performanceScore: 70,
      factorScores: { working_memory: 70, sustained_attention: 75 },
    },
  ];

  const trends = calculateFactorTrends(sessions);
  const wmTrend = trends.find((t) => t.factor === "working_memory");
  const saTrend = trends.find((t) => t.factor === "sustained_attention");

  assert.equal(wmTrend.trajectory, "improving");
  assert.ok(wmTrend.changePct >= 7);
  assert.equal(saTrend.trajectory, "stable");

  const weekly = generateWeeklySummary(sessions);
  assert.equal(weekly.periodDays, 7);
  assert.ok(weekly.consistencyScore >= 50);
});

// 7. STORAGE & SESSION LIFECYCLE TESTS
test("ADHD Storage service handles complete session lifecycle and AI decision recording", async () => {
  const { adhdStorage } = await vite.ssrLoadModule("/lib/adhd/storageService.ts");

  const patientId = `test_patient_${Date.now()}`;

  // 1. Create session
  const session = await adhdStorage.createSession({
    patientId,
    gameId: "target_hunt",
    difficultyLevel: 2,
  });

  assert.equal(session.status, "created");
  assert.equal(session.difficultyLevel, 2);

  // 2. Record trial
  await adhdStorage.recordTrial(session.id, {
    trialNumber: 1,
    stimulus: "target_alpha",
    expectedResponse: "click",
    actualResponse: "click",
    isCorrect: true,
    reactionTimeMs: 440,
    wasTarget: true,
    wasDistractor: false,
    difficultyLevel: 2,
    timestamp: new Date().toISOString(),
  });

  const sessionTrials = await adhdStorage.getSessionTrials(session.id);
  assert.equal(sessionTrials.length, 1);

  // 3. Complete session
  const completed = await adhdStorage.completeSession(session.id, {
    score: 85,
    accuracy: 90,
    performanceScore: 85,
  });

  assert.equal(completed.status, "completed");
  assert.equal(completed.score, 85);

  // 4. Record XAI decision
  const aiDecision = await adhdStorage.recordAiDecision({
    patientId,
    decisionType: "adaptive_difficulty",
    inputMetrics: { score: 85, level: 2 },
    decision: { nextLevel: 3, delta: 1 },
    reason: "Consistent target identification verified.",
    confidence: 0.88,
    modelName: "adhd_adaptive_engine",
    modelVersion: "rule-based-v1",
    createdAt: new Date().toISOString(),
  });

  assert.ok(aiDecision.id);

  const decisions = await adhdStorage.getAiDecisions(patientId);
  assert.ok(decisions.length >= 1);
  assert.equal(decisions[0].decisionType, "adaptive_difficulty");

  // 5. Test Session Abandonment
  const abandonedSession = await adhdStorage.createSession({
    patientId,
    gameId: "rapid_match",
    difficultyLevel: 1,
  });

  const abandonedResult = await adhdStorage.abandonSession(abandonedSession.id);
  assert.equal(abandonedResult.status, "abandoned");
});

// 8. AUTHORIZATION & PATIENT ISOLATION TESTS
test("Auth helper enforces strict patient, caregiver, and specialist isolation", async () => {
  const { resolveAdhdAuth, assertPatientAccess } = await vite.ssrLoadModule("/lib/adhd/authHelper.ts");

  const patientReq = new Request("http://localhost:3000/api/adhd/patient/progress", {
    headers: { "x-adhd-user-id": "patient-alice", "x-adhd-user-role": "patient" },
  });
  const patientAuth = await resolveAdhdAuth(patientReq);

  assert.equal(patientAuth.userId, "patient-alice");
  assert.equal(patientAuth.isPatient, true);
  assert.equal(patientAuth.isSpecialist, false);

  // Patient Alice CAN access Alice
  assert.equal(assertPatientAccess(patientAuth, "patient-alice"), true);
  // Patient Alice CANNOT access Bob
  assert.equal(assertPatientAccess(patientAuth, "patient-bob"), false);

  // Specialist CAN access Bob
  const specialistReq = new Request("http://localhost:3000/api/adhd/specialist/patients", {
    headers: { "x-adhd-user-id": "dr-smith", "x-adhd-user-role": "specialist" },
  });
  const specialistAuth = await resolveAdhdAuth(specialistReq);
  assert.equal(specialistAuth.isSpecialist, true);
  assert.equal(assertPatientAccess(specialistAuth, "patient-bob"), true);
});
