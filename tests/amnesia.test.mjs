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

test("Amnesia Game Catalog defines clinically-grounded memory activities with escalating levels", async () => {
  const { AMNESIA_GAME_CATALOG } = await vite.ssrLoadModule("/lib/amnesia/gameCatalog.ts");
  const games = Object.values(AMNESIA_GAME_CATALOG);
  assert.ok(games.length >= 7, `Expected at least 7 games, got ${games.length}`);

  const expectedIds = [
    "memory_recall",
    "delayed_recall",
    "face_recognition",
    "object_recognition",
    "sequence_memory",
    "word_recall",
    "personal_memory",
  ];

  for (const id of expectedIds) {
    const game = AMNESIA_GAME_CATALOG[id];
    assert.ok(game, `Game ${id} should be defined`);
    assert.ok(game.difficultyLevels.length >= 5, `Game ${id} should have at least 5 difficulty levels`);
    assert.ok(game.primaryFactor, `Game ${id} should have a primaryFactor`);
  }
});

test("Amnesia factor scoring computes normalized metrics across 8 memory dimensions", async () => {
  const { computeAmnesiaFactorScores } = await vite.ssrLoadModule("/lib/amnesia/scoringService.ts");
  const mockSessions = [
    {
      id: "s1",
      patientId: "patient@example.com",
      gameId: "memory_recall",
      gameName: "Memory Recall",
      condition: "amnesia",
      score: 85,
      accuracy: 90,
      level: 2,
      durationSeconds: 45,
      completedAt: new Date().toISOString(),
      metrics: {},
    },
    {
      id: "s2",
      patientId: "patient@example.com",
      gameId: "delayed_recall",
      gameName: "Delayed Recall",
      condition: "amnesia",
      score: 75,
      accuracy: 80,
      level: 1,
      durationSeconds: 60,
      completedAt: new Date().toISOString(),
      metrics: {},
    },
  ];

  const scores = computeAmnesiaFactorScores(mockSessions);
  assert.ok(scores.overallMemoryScore >= 50 && scores.overallMemoryScore <= 100);
  assert.ok(scores.recall >= 70);
  assert.ok(scores.delayedRecall >= 60);
  assert.ok(scores.recognition >= 50);
  assert.ok(scores.shortTermMemory >= 60);
  assert.ok(scores.longTermMemory >= 50);
  assert.ok(scores.visualMemory >= 50);
  assert.ok(scores.sequenceMemory >= 50);
  assert.ok(scores.orientation >= 50);
});

test("Amnesia adaptive difficulty advances on high accuracy without hints", async () => {
  const { evaluateAmnesiaDifficulty } = await vite.ssrLoadModule("/lib/amnesia/adaptiveDifficulty.ts");
  const decision = evaluateAmnesiaDifficulty(2, 90, 0, 2000);

  assert.equal(decision.nextLevel, 3);
  assert.equal(decision.delta, 1);
  assert.equal(decision.label, "level_up");
});

test("Amnesia adaptive difficulty adjusts downward on significant recall failures", async () => {
  const { evaluateAmnesiaDifficulty } = await vite.ssrLoadModule("/lib/amnesia/adaptiveDifficulty.ts");
  const decision = evaluateAmnesiaDifficulty(3, 45, 3, 4000);

  assert.equal(decision.nextLevel, 2);
  assert.equal(decision.delta, -1);
  assert.equal(decision.label, "level_down");
});

test("Amnesia recommendation engine identifies lowest memory factor and avoids immediate repetition", async () => {
  const { recommendAmnesiaActivity } = await vite.ssrLoadModule("/lib/amnesia/recommendationEngine.ts");
  const factorScores = {
    shortTermMemory: 85,
    longTermMemory: 80,
    recall: 75,
    delayedRecall: 40, // Lowest
    recognition: 90,
    visualMemory: 82,
    sequenceMemory: 78,
    orientation: 80,
    overallMemoryScore: 76,
  };

  const rec = recommendAmnesiaActivity(factorScores, ["delayed_recall"]);
  // Since delayed_recall was just played, anti-repetition selects the next weakest
  assert.notEqual(rec.recommendedGameId, "delayed_recall");
  assert.ok(rec.recommendedGameName);
  assert.ok(rec.reason);
});

test("Amnesia non-diagnostic AI analysis produces explainable observations and disclaimers", async () => {
  const { generateAmnesiaAiAnalysis } = await vite.ssrLoadModule("/lib/amnesia/aiAnalysis.ts");
  const mockSessions = [
    {
      id: "s1",
      patientId: "patient@example.com",
      gameId: "memory_recall",
      gameName: "Memory Recall",
      condition: "amnesia",
      score: 80,
      accuracy: 85,
      level: 1,
      durationSeconds: 40,
      completedAt: new Date(Date.now() - 86400000).toISOString(),
      metrics: {},
    },
    {
      id: "s2",
      patientId: "patient@example.com",
      gameId: "delayed_recall",
      gameName: "Delayed Recall",
      condition: "amnesia",
      score: 88,
      accuracy: 92,
      level: 2,
      durationSeconds: 50,
      completedAt: new Date().toISOString(),
      metrics: {},
    },
  ];

  const analysis = generateAmnesiaAiAnalysis(mockSessions, "Eleanor");
  assert.ok(analysis.observation);
  assert.ok(analysis.recommendation);
  assert.ok(analysis.explanation.length >= 1);
  assert.ok(analysis.disclaimer.includes("Not a medical evaluation"));
  assert.ok(analysis.disclaimer.includes("diagnosis"));
});
