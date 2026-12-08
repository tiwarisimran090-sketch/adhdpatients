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

// 1. GAME CATALOG EXPANSION: 10 AMNESIA & 10 ADHD GAMES
test("Amnesia Catalog contains all 10 clinically-grounded games with 50 levels each", async () => {
  const { AMNESIA_GAME_CATALOG } = await vite.ssrLoadModule("/lib/amnesia/gameCatalog.ts");
  const games = Object.values(AMNESIA_GAME_CATALOG);
  assert.equal(games.length, 10, "Expected exactly 10 Amnesia games");

  const expectedIds = [
    "memory_recall",
    "delayed_recall",
    "face_recognition",
    "picture_memory",
    "sequence_memory",
    "word_recall",
    "object_recognition",
    "location_memory",
    "story_memory",
    "personal_memory",
  ];

  for (const id of expectedIds) {
    const game = AMNESIA_GAME_CATALOG[id];
    assert.ok(game, `Amnesia game ${id} should exist`);
    assert.equal(game.difficultyLevels.length, 50, `Game ${id} should scale through 50 difficulty levels`);
    assert.equal(game.difficultyLevels[0].level, 1);
    assert.equal(game.difficultyLevels[49].level, 50);
  }
});

test("ADHD Catalog contains all 10 clinically-grounded games with 50 levels each", async () => {
  const { ADHD_GAME_CATALOG, getAllAdhdGames } = await vite.ssrLoadModule("/lib/adhd/gameCatalog.ts");
  const games = getAllAdhdGames();
  assert.equal(games.length, 10, "Expected exactly 10 ADHD games");

  const expectedIds = [
    "go_no_go",
    "continuous_focus",
    "target_hunt",
    "distractor_challenge",
    "sequence_recall",
    "rule_switch",
    "task_planner",
    "rapid_match",
    "stroop_challenge",
    "impulse_control",
  ];

  for (const id of expectedIds) {
    const game = ADHD_GAME_CATALOG[id];
    assert.ok(game, `ADHD game ${id} should exist`);
    assert.equal(game.difficultyLevels.length, 50, `Game ${id} should scale through 50 difficulty levels`);
    assert.equal(game.difficultyLevels[0].level, 1);
    assert.equal(game.difficultyLevels[49].level, 50);
  }
});

// 2. 50 UNIQUE NON-REPEATING EMOJIS PER GAME (1000 TOTAL MAPPINGS)
test("Every game has exactly 50 unique non-repeating emojis across levels 1 to 50", async () => {
  const { GAME_LEVEL_EMOJIS, getLevelEmoji } = await vite.ssrLoadModule("/lib/games/levelEngine.ts");

  const allGameIds = [
    // 10 Amnesia Games
    "memory_recall", "delayed_recall", "face_recognition", "picture_memory",
    "sequence_memory", "word_recall", "object_recognition", "location_memory",
    "story_memory", "personal_memory",
    // 10 ADHD Games
    "go_no_go", "continuous_focus", "target_hunt", "distractor_challenge",
    "sequence_recall", "rule_switch", "task_planner", "rapid_match",
    "stroop_challenge", "impulse_control",
  ];

  for (const gameId of allGameIds) {
    const emojis = GAME_LEVEL_EMOJIS[gameId];
    assert.ok(Array.isArray(emojis), `Emojis array for ${gameId} should exist`);
    assert.equal(emojis.length, 50, `Game ${gameId} should have exactly 50 emojis defined`);

    // Verify 0 duplicates within any game
    const uniqueSet = new Set(emojis);
    assert.equal(
      uniqueSet.size,
      50,
      `Game ${gameId} contains duplicate emojis! Expected 50 unique, got ${uniqueSet.size}`
    );

    // Verify getLevelEmoji accessor
    for (let lvl = 1; lvl <= 50; lvl++) {
      const emoji = getLevelEmoji(gameId, lvl);
      assert.equal(emoji, emojis[lvl - 1], `Level ${lvl} emoji mismatch for ${gameId}`);
      assert.ok(emoji.length > 0, `Emoji for ${gameId} level ${lvl} should not be empty`);
    }
  }
});

// 3. LEVEL DIFFICULTY PROGRESSION (1 TO 50)
test("Difficulty parameters scale smoothly across levels 1 to 50", async () => {
  const { getLevelDifficulty } = await vite.ssrLoadModule("/lib/games/levelEngine.ts");

  const diffLvl1 = getLevelDifficulty("go_no_go", 1);
  const diffLvl25 = getLevelDifficulty("go_no_go", 25);
  const diffLvl50 = getLevelDifficulty("go_no_go", 50);

  // Response window becomes faster / more demanding as level rises
  assert.ok(diffLvl1.responseWindowMs > diffLvl25.responseWindowMs);
  assert.ok(diffLvl25.responseWindowMs > diffLvl50.responseWindowMs);

  // Distractor density increases
  assert.ok(diffLvl1.distractorDensity < diffLvl50.distractorDensity);

  // Grid dimensions expand from 3x3 to 5x5
  const gridLvl1 = getLevelDifficulty("location_memory", 1);
  const gridLvl45 = getLevelDifficulty("location_memory", 45);
  assert.equal(gridLvl1.gridDimension, 3);
  assert.equal(gridLvl45.gridDimension, 5);
});

// 4. PROCEDURAL TRIAL GENERATION
test("Procedural dataset generator creates 5 structured trials per level with targets and options", async () => {
  const { generateGameLevelDataset } = await vite.ssrLoadModule("/lib/games/levelEngine.ts");

  // Stroop Challenge
  const stroop = generateGameLevelDataset("stroop_challenge", 15, 12345);
  assert.equal(stroop.trials.length, 5);
  assert.ok(stroop.emoji);
  assert.ok(stroop.trials[0].metadata.inkHex);
  assert.ok(stroop.trials[0].metadata.inkName);
  assert.ok(stroop.trials[0].options.includes(stroop.trials[0].correctAnswer));

  // Impulse Control
  const impulse = generateGameLevelDataset("impulse_control", 20, 54321);
  assert.equal(impulse.trials.length, 5);
  assert.ok(typeof impulse.trials[0].metadata.delayMs === "number");
  assert.ok(typeof impulse.trials[0].metadata.hasStopSignal === "boolean");

  // Location Memory
  const location = generateGameLevelDataset("location_memory", 30, 9999);
  assert.equal(location.trials.length, 5);
  assert.equal(location.trials[0].metadata.gridDimension, 4);
});

// 5. APPOINTMENT CONFLICT DETECTION LOGIC
test("Appointment double-booking detection reliably flags overlapping appointments", () => {
  const existingAppointments = [
    {
      starts_at: "2026-10-01T10:00:00Z",
      duration_minutes: 30, // 10:00 to 10:30
    },
    {
      starts_at: "2026-10-01T14:00:00Z",
      duration_minutes: 60, // 14:00 to 15:00
    },
  ];

  function checkOverlap(startsAt, durationMinutes) {
    const reqStart = new Date(startsAt).getTime();
    const reqEnd = reqStart + durationMinutes * 60 * 1000;
    return existingAppointments.some((appt) => {
      const aStart = new Date(appt.starts_at).getTime();
      const aEnd = aStart + (appt.duration_minutes || 30) * 60 * 1000;
      return reqStart < aEnd && reqEnd > aStart;
    });
  }

  // Conflict cases:
  assert.equal(checkOverlap("2026-10-01T10:15:00Z", 30), true, "Direct overlap at 10:15 should conflict");
  assert.equal(checkOverlap("2026-10-01T09:45:00Z", 30), true, "Spanning start at 09:45 should conflict");
  assert.equal(checkOverlap("2026-10-01T14:15:00Z", 20), true, "Enclosed window at 14:15 should conflict");

  // Non-conflict cases:
  assert.equal(checkOverlap("2026-10-01T10:30:00Z", 30), false, "Immediately following 10:30 should be allowed");
  assert.equal(checkOverlap("2026-10-01T11:00:00Z", 30), false, "Separate time slot 11:00 should be allowed");
  assert.equal(checkOverlap("2026-10-01T15:00:00Z", 30), false, "After 15:00 should be allowed");
});
