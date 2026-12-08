/**
 * Level Generation & Difficulty Scaling Engine
 *
 * Provides scalable level parameters (Levels 1 to 50), 50 unique level emojis
 * per game, deterministic procedural content generation, and smooth difficulty
 * curves for all 10 Amnesia and 10 ADHD cognitive activities.
 */

// PRNG for deterministic level generation
export function seededRandom(seed: number): () => number {
  let s = Math.abs(seed) % 2147483647;
  if (s === 0) s = 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function shuffleWithSeed<T>(array: T[], seed: number): T[] {
  const copy = [...array];
  const rand = seededRandom(seed);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface LevelDifficultyParams {
  level: number;
  itemCount: number;
  distractorCount: number;
  displayDurationMs: number;
  delayDurationSeconds: number;
  responseWindowMs: number;
  sequenceLength: number;
  distractorDensity: number;
  gridDimension: number;
  conflictRate: number;
  complexityLabel: string;
}

/**
 * 50 Unique Emojis for each of the 10 Amnesia and 10 ADHD games.
 * Every level from 1 to 50 has a unique, non-repeating emoji.
 */
export const GAME_LEVEL_EMOJIS: Record<string, string[]> = {
  memory_recall: [
    "🧠", "🔑", "📚", "🕰️", "💡", "💎", "🧭", "🧩", "🪞", "🏺",
    "📦", "🔭", "🗝️", "📜", "📻", "🕯️", "🪄", "⌛", "🪔", "🪙",
    "📷", "🗺️", "🏷️", "📖", "🎖️", "🔔", "🧿", "🪆", "🪅", "🔮",
    "📿", "⭐", "🏵️", "💌", "🗃️", "🪗", "🖋️", "🌟", "✨", "📐",
    "💫", "🎻", "🎭", "🎪", "🏰", "🏛️", "👑", "🛸", "🌌", "🌠"
  ],
  delayed_recall: [
    "⏳", "⏱️", "🕰️", "⏰", "📅", "🗓️", "⌛", "🍂", "🍁", "🍄",
    "🌰", "🐚", "🌾", "🌿", "🪴", "🎍", "🪵", "⭐", "🪨", "🌟",
    "☕", "🍵", "🍯", "🥐", "🥖", "🥨", "🥞", "🧇", "🧀", "🥚",
    "🎨", "🖌️", "🖍️", "🧵", "🪡", "🧶", "🪢", "🪆", "✨", "🧩",
    "🔍", "🔎", "🔬", "🔭", "📡", "🛰️", "🛸", "🚀", "🪐", "💫"
  ],
  face_recognition: [
    "👤", "👥", "👨‍👩‍👧", "👵", "👴", "👩", "👨", "👧", "👦", "🧑",
    "🧓", "👩‍🦰", "👨‍🦰", "👩‍🦱", "👨‍🦱", "👩‍🦳", "👨‍🦳", "👩‍🦲", "👨‍🦲", "🤝",
    "🫂", "💃", "🕺", "🧑‍🤝‍🧑", "👭", "👬", "👩‍❤️‍👨", "👩‍❤️‍👩", "👨‍❤️‍👨", "👪",
    "👩‍👧", "👩‍👧‍👦", "👩‍👦‍👦", "👩‍👧‍👧", "👨‍👦", "👨‍👧", "👨‍👧‍👦", "👨‍👦‍👦", "👨‍👧‍👧", "🧑‍🍼",
    "👶", "🧒", "🧕", "👳", "🤴", "👸", "🦸", "🦹", "🧙", "👑"
  ],
  picture_memory: [
    "🖼️", "📷", "📸", "🏞️", "🌅", "🌄", "🌇", "🌆", "🌉", "🏖️",
    "🏝️", "🏜️", "🏕️", "🛖", "🏡", "🏠", "🏘️", "🏰", "🏯", "🗼",
    "🗻", "🌋", "🏔️", "⛰️", "⛺", "⛲", "🎡", "🎢", "🎠", "🎪",
    "🏛️", "🏟️", "🏗️", "🧱", "🚪", "🪟", "🪑", "🛋️", "🛏️", "⭐",
    "🪴", "🌟", "🎨", "🎭", "🎬", "🎤", "🎧", "🎷", "🎸", "🏆"
  ],
  sequence_memory: [
    "🔢", "1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣",
    "🔟", "🔤", "🔡", "🔠", "🔣", "➡️", "↗️", "⬆️", "↖️", "⬅️",
    "↙️", "⬇️", "↘️", "↔️", "↕️", "🔄", "🔃", "🔁", "🔂", "▶️",
    "⏩", "⏭️", "⏯️", "◀️", "⏪", "⏮️", "🔼", "⏫", "🔽", "⏬",
    "📶", "📯", "🎼", "🎵", "🎶", "🎹", "🥁", "🪘", "🎺", "🏁"
  ],
  word_recall: [
    "📝", "📄", "📃", "📑", "📊", "📈", "📉", "📜", "📋", "📁",
    "📂", "🗂️", "🗞️", "📰", "📓", "📕", "📗", "📘", "📙", "📚",
    "📖", "🔖", "🧷", "🔗", "📎", "🖇️", "📐", "📏", "🧮", "📌",
    "📍", "🖊️", "🖋️", "✒️", "🖌️", "🖍️", "⭐", "✏️", "🔍", "🔎",
    "💌", "📬", "📮", "🗳️", "🏷️", "💼", "🗄️", "🗃️", "🖨️", "🌟"
  ],
  object_recognition: [
    "🏺", "☕", "🍵", "🫖", "🥤", "🧋", "🍶", "🍼", "🥄", "🍴",
    "🍽️", "🥣", "🥡", "🥢", "🧂", "🧺", "🪣", "🧼", "🪥", "🧽",
    "🧹", "🪠", "🛎️", "🔑", "🗝️", "🚪", "🪑", "🛋️", "🛏️", "🧸",
    "🪆", "🪅", "🪩", "🎁", "🎈", "🏮", "🪔", "🕯️", "💡", "🔦",
    "🧯", "🛢️", "🧰", "🔧", "🔨", "🪓", "🪜", "🧲", "⭐", "💎"
  ],
  location_memory: [
    "📍", "🗺️", "🧭", "🎯", "⛳", "🏙️", "🏞️", "🛤️", "🛣️", "⭐",
    "🌐", "🌟", "🗾", "🏔️", "⛰️", "🌋", "🗻", "🏕️", "🏖️", "🏜️",
    "🏝️", "✨", "🏟️", "🏛️", "🏗️", "🧱", "🏘️", "🏚️", "🏠", "🏡",
    "🏢", "🏣", "🏤", "🏥", "🏦", "🏨", "🏩", "🏪", "🏫", "🏬",
    "🏭", "🏯", "🏰", "💒", "🗼", "🗽", "⛪", "🕌", "🛕", "🏁"
  ],
  story_memory: [
    "📖", "📜", "📕", "📗", "📘", "📙", "📚", "🖋️", "🎭", "🎬",
    "🎪", "🎨", "🎤", "🎧", "🎼", "🎻", "🪗", "🎸", "🎹", "🎺",
    "🧙", "🧚", "🧜", "🧝", "🧞", "🧟", "🧛", "🦄", "🐲", "🐉",
    "👑", "🏰", "🛡️", "⚔️", "🏹", "🗡️", "💎", "💍", "⭐", "🌟",
    "🌅", "🌌", "🌠", "✨", "💫", "☀️", "🕊️", "🦅", "🦁", "🏆"
  ],
  personal_memory: [
    "🏠", "🏡", "🪴", "🌺", "🌸", "🌼", "🌻", "🌹", "🌷", "💐",
    "🌾", "🌳", "🌲", "🍃", "🍂", "🍁", "☀️", "🌤️", "⛅", "🌈",
    "☕", "🫖", "🥧", "🍰", "🎂", "🧁", "🍪", "🍩", "🍨", "🍧",
    "🚲", "🛵", "🚗", "🚙", "🚂", "⛵", "🚤", "✈️", "🧳", "🎒",
    "🧸", "🎈", "🎁", "🎀", "💌", "🖼️", "📸", "📼", "📻", "❤️"
  ],
  go_no_go: [
    "⚡", "🟢", "🔴", "🛑", "🚀", "🎯", "🚦", "🛡️", "🏎️", "🏹",
    "⏱️", "💥", "🥊", "🚨", "🐆", "🌪️", "🦅", "⭐", "⚓", "🔔",
    "🏁", "🌟", "🏍️", "🛴", "🛹", "🛼", "🎿", "🛷", "✨", "🥋",
    "🤺", "🏇", "🚴", "🏋️", "🤾", "🧗", "🏃", "🏄", "🏊", "🤽",
    "🛶", "🛸", "🚁", "🛰️", "💫", "🌠", "☄️", "☀️", "🌙", "🏆"
  ],
  continuous_focus: [
    "👁️", "🎯", "🔭", "📡", "🛸", "🛰️", "🔬", "🔍", "🔎", "🕯️",
    "💡", "🔦", "🏮", "🪔", "☀️", "🌟", "⭐", "✨", "💫", "⚡",
    "☄️", "🔥", "💥", "🌈", "🪐", "🌌", "🎇", "🎆", "🌠", "💎",
    "🔮", "🧿", "👓", "🕶️", "🥽", "🧭", "⏱️", "⏲️", "⏰", "🕰️",
    "⌛", "⏳", "🔔", "🌙", "📻", "🎙️", "📶", "🔋", "🌊", "🏆"
  ],
  target_hunt: [
    "🎯", "🏹", "🔍", "🔎", "🧭", "🗺️", "📍", "⛳", "🎲", "🧩",
    "🎮", "🕹️", "🎰", "🎳", "🎱", "🪀", "🪁", "🪄", "🔮", "🧿",
    "🃏", "🎴", "🎭", "🎪", "🎨", "🖼️", "📸", "📷", "📽️", "🎬",
    "🔭", "🔬", "🧲", "🏷️", "🔖", "📌", "⭐", "🗂️", "📂", "📁",
    "📦", "📫", "📪", "📬", "📭", "📮", "🗳️", "💎", "💍", "🏆"
  ],
  distractor_challenge: [
    "🛡️", "🧱", "🪨", "🪵", "🎍", "🎋", "🌿", "☘️", "🍀", "🌵",
    "🌴", "🌲", "🌳", "🌰", "🌱", "🪴", "🌾", "🍃", "🍂", "🍁",
    "🌪️", "🌫️", "🌬️", "💨", "🌊", "🫧", "🌧️", "⛈️", "🌩️", "🌨️",
    "❄️", "☃️", "⛄", "⭐", "🌋", "☄️", "💥", "🔥", "⚡", "✨",
    "💫", "🌟", "☀️", "🪐", "🌙", "🔮", "🧿", "💎", "🏛️", "🏆"
  ],
  sequence_recall: [
    "🔢", "1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣",
    "🔟", "🔤", "🔡", "🔠", "🔣", "🎵", "🎶", "🎼", "🎹", "🥁",
    "🪘", "🎷", "🎺", "🎸", "🪗", "🎻", "🪕", "🔔", "🔕", "📢",
    "📣", "🎙️", "🎤", "🎧", "📻", "🔊", "🔉", "🔈", "🔇", "📡",
    "📶", "📯", "🎚️", "🎛️", "🎞️", "📼", "📀", "💿", "⭐", "🏁"
  ],
  rule_switch: [
    "🔄", "🔃", "🔀", "🔁", "🔂", "🔺", "🔹", "🟥", "🟦", "🟧",
    "🟨", "🟩", "🟪", "🟫", "⬛", "⬜", "🔘", "🔴", "🟠", "🟡",
    "🟢", "🔵", "🟣", "⚫", "⚪", "🟤", "💠", "🔷", "🔶", "🔸",
    "⭐", "🌟", "🔻", "💎", "💍", "📦", "🏷️", "🪙", "✨", "⚙️",
    "🪛", "🔧", "🔩", "🧲", "⚖️", "🧭", "📐", "📏", "💫", "🏆"
  ],
  task_planner: [
    "📋", "📝", "🗓️", "📅", "⏱️", "⏳", "⌛", "⏰", "🕰️", "📊",
    "📈", "📉", "📁", "📂", "🗂️", "🗃️", "🗄️", "💼", "📦", "📫",
    "📮", "✉️", "📧", "📨", "📩", "📤", "📥", "🏷️", "🔖", "📌",
    "📍", "📎", "🖇️", "📐", "📏", "🧮", "🖋️", "🖊️", "✒️", "🖌️",
    "🖍️", "⭐", "✏️", "🔍", "🔎", "🛠️", "⚙️", "🧩", "🎯", "🏁"
  ],
  rapid_match: [
    "⚡", "🏎️", "🐆", "🚀", "💨", "🌪️", "🦅", "🏹", "🎯", "⏱️",
    "🔥", "💥", "☄️", "🌠", "🌟", "✨", "💫", "🎆", "🎇", "🏮",
    "🚦", "🚨", "🔔", "📯", "📢", "📣", "🥊", "🥋", "🤺", "🏇",
    "🚴", "🚵", "🏃", "🏄", "🏊", "🤽", "🧗", "🤾", "🏋️", "⭐",
    "🛹", "🛼", "🎿", "🛷", "🛥️", "🚤", "🛸", "🚁", "☀️", "🏆"
  ],
  stroop_challenge: [
    "🎨", "🔴", "🔵", "🟢", "🟡", "🟣", "🟠", "⚫", "⚪", "🟤",
    "🟥", "🟦", "🟩", "🟨", "🟪", "🟧", "⬛", "⬜", "🟫", "🖍️",
    "🖌️", "🖋️", "🖊️", "✒️", "📝", "📄", "📃", "📑", "📊", "📈",
    "💡", "🔦", "🏮", "🪔", "☀️", "🌤️", "⛅", "🌈", "🪐", "🌌",
    "🎭", "🎪", "⭐", "🎬", "🎤", "🎧", "💎", "🔮", "🧿", "🏆"
  ],
  impulse_control: [
    "🛑", "✋", "⏸️", "⏳", "⌛", "🧘", "🧘‍♂️", "🧘‍♀️", "🛡️", "⚓",
    "🪨", "🪵", "🧱", "🔒", "🔐", "🔏", "🗝️", "🔑", "🛎️", "🔔",
    "🧭", "⏱️", "⏲️", "⏰", "🕰️", "🧊", "🫧", "🌊", "🏔️", "⛰️",
    "🌲", "🌳", "🌴", "🎋", "🎍", "🪴", "🌾", "🍃", "🍂", "🍁",
    "🕯️", "🪔", "💡", "💎", "🕊️", "🦢", "🦉", "🐢", "⭐", "🏆"
  ],
};

/**
 * Returns the unique, non-repeating emoji for a game at a specific level (1..50).
 */
export function getLevelEmoji(gameId: string, level: number): string {
  const clampedLevel = Math.max(1, Math.min(50, level));
  const emojis = GAME_LEVEL_EMOJIS[gameId];
  if (emojis && emojis.length >= 50) {
    return emojis[clampedLevel - 1];
  }
  // Fallback themed array if game not found
  const fallbackEmojis = [
    "🌱", "🌿", "🍀", "🌸", "🌻", "🌼", "🍁", "🍄", "🌾", "🌳",
    "⭐", "🌟", "✨", "💫", "☀️", "🌙", "🔥", "⚡", "🌊", "🌈",
    "🎯", "🎲", "🧩", "🎨", "🎭", "🎪", "🏆", "🎖️", "🥇", "👑",
    "🚀", "🛸", "🚁", "✈️", "🚂", "⛵", "🏎️", "🚲", "⚓", "🧭",
    "💎", "💍", "🔮", "🧿", "💡", "🕰️", "📜", "🔑", "🛡️", "🌌"
  ];
  return fallbackEmojis[(clampedLevel - 1) % fallbackEmojis.length];
}

/**
 * Calculates difficulty parameters for levels 1 to 50 across any game.
 */
export function getLevelDifficulty(gameId: string, level: number): LevelDifficultyParams {
  const lvl = Math.max(1, Math.min(50, level));

  // Item counts scale smoothly: 2/3 at level 1, up to 8 at level 50
  const itemCount = Math.min(8, Math.max(2, Math.floor(2 + (lvl - 1) * 0.125)));

  // Distractors scale from 2 at level 1 up to 12 at level 50
  const distractorCount = Math.min(12, Math.max(2, Math.floor(2 + (lvl - 1) * 0.21)));

  // Memorization / stimulus presentation duration (decreases with level)
  const displayDurationMs = Math.max(1200, Math.round(5000 - (lvl - 1) * 75));

  // Delay duration in seconds (scales up with level for recall games)
  const delayDurationSeconds = Math.min(45, Math.max(2, Math.round(2 + (lvl - 1) * 0.85)));

  // Response window (reaction task speed limits)
  const responseWindowMs = Math.max(350, Math.round(1800 - (lvl - 1) * 28));

  // Sequence length (3 to 8 items)
  const sequenceLength = Math.min(8, Math.max(3, Math.floor(3 + (lvl - 1) * 0.11)));

  // Distractor visual density (0.15 to 0.85)
  const distractorDensity = Math.min(0.85, 0.15 + (lvl - 1) * 0.014);

  // Spatial grid dimension: 3x3 for L1..16, 4x4 for L17..34, 5x5 for L35..50
  const gridDimension = lvl <= 16 ? 3 : lvl <= 34 ? 4 : 5;

  // Conflict rate (e.g. for Stroop / No-Go lure frequency)
  const conflictRate = Math.min(0.75, 0.2 + (lvl - 1) * 0.011);

  let complexityLabel = "Gentle Introduction";
  if (lvl > 40) complexityLabel = "Mastery & High Cognitive Load";
  else if (lvl > 30) complexityLabel = "Advanced Cognitive Challenge";
  else if (lvl > 20) complexityLabel = "Intermediate Focus & Speed";
  else if (lvl > 10) complexityLabel = "Moderate Reinforcement";

  return {
    level: lvl,
    itemCount,
    distractorCount,
    displayDurationMs,
    delayDurationSeconds,
    responseWindowMs,
    sequenceLength,
    distractorDensity,
    gridDimension,
    conflictRate,
    complexityLabel,
  };
}

// Expansive vocabulary & object pools for Level Content Generation
export const WORD_POOLS = {
  nature: [
    "River", "Mountain", "Meadow", "Pebble", "Forest", "Willow", "Breeze", "Valley",
    "Stream", "Blossom", "Canyon", "Glacier", "Sunrise", "Twilight", "Orchard", "Acorn",
    "Bamboo", "Cedar", "Dewdrop", "Fern", "Horizon", "Island", "Jungle", "Lagoon",
    "Moss", "Nectar", "Oasis", "Pinecone", "Reef", "Sequoia", "Tundra", "Volcano",
    "Waterfall", "Zephyr", "Amber", "Banyan", "Clover", "Dahlia", "Evergreen", "Foothill"
  ],
  household: [
    "Clock", "Teapot", "Keyring", "Mirror", "Candle", "Lanter", "Cushion", "Blanket",
    "Teacup", "Saucer", "Kettle", "Picture", "Carpet", "Pantry", "Vase", "Spectacles",
    "Journal", "Thimble", "Bookcase", "Armchair", "Cabinet", "Quilt", "Pitcher", "Footstool",
    "Napkin", "Locket", "Towel", "Pillow", "Radiator", "Curtain", "Doorknob", "Hamper",
    "Wardrobe", "Sideboard", "Cradle", "Mantel", "Spoon", "Saucepan", "Rolling-Pin", "Colander"
  ],
  cultural: [
    "Diya", "Sitar", "Chai", "Rangoli", "Peacock", "Lotus", "Shawl", "Bangles",
    "Tabla", "Flute", "Garland", "Jasmine", "Mango", "Cardamom", "Cinnamon", "Silk",
    "Lantern", "Temple", "Courtyard", "Bells", "Turbans", "Sari", "Kurta", "Dholak",
    "Harmonium", "Veena", "Ghungroo", "Palki", "Jharokha", "Chhatri", "Saffron", "Turmeric"
  ],
  colors: [
    { name: "RED", hex: "#cb4a33" },
    { name: "BLUE", hex: "#2563eb" },
    { name: "GREEN", hex: "#0d6f65" },
    { name: "YELLOW", hex: "#ca8a04" },
    { name: "PURPLE", hex: "#7c3aed" },
    { name: "ORANGE", hex: "#ea580c" },
  ],
  shapes: ["●", "■", "▲", "◆", "★", "✚", "✖", "▼", "✦", "⬡"],
  symbols: ["🍎", "🚗", "🏠", "⭐", "🔔", "🔑", "📚", "☕", "🐱", "🐶", "🌳", "🚲", "✈️", "🕰️", "🌻"],
};

export interface QuestionData {
  trialIndex: number;
  question: string;
  target: string | string[];
  options: string[];
  correctAnswer: string | string[];
  metadata?: Record<string, unknown>;
}

export interface LevelDataset {
  gameId: string;
  level: number;
  emoji: string;
  difficulty: LevelDifficultyParams;
  trials: QuestionData[];
}

/**
 * Procedurally generates 5 unique questions/trials for any given game and level (1..50).
 * Guarantees zero unnecessary repetition within the level.
 */
export function generateGameLevelDataset(
  gameId: string,
  level: number,
  sessionSeed = 42
): LevelDataset {
  const difficulty = getLevelDifficulty(gameId, level);
  const emoji = getLevelEmoji(gameId, level);
  const seed = (level * 7919) ^ (sessionSeed * 31);
  const rand = seededRandom(seed);

  const trials: QuestionData[] = [];
  const pool = [...WORD_POOLS.household, ...WORD_POOLS.nature, ...WORD_POOLS.cultural];
  const shuffledPool = shuffleWithSeed(pool, seed);

  // Generate exactly 5 structured trials
  for (let trial = 0; trial < 5; trial++) {
    const trialOffset = (trial * 8) % (shuffledPool.length - 8);

    if (gameId === "memory_recall" || gameId === "word_recall") {
      const targets = shuffledPool.slice(trialOffset, trialOffset + difficulty.itemCount);
      const testTarget = targets[Math.floor(rand() * targets.length)];
      const decoys = shuffledPool.slice(trialOffset + difficulty.itemCount, trialOffset + difficulty.itemCount + difficulty.distractorCount);
      const options = shuffleWithSeed([testTarget, ...decoys.slice(0, 3)], seed + trial * 17);

      trials.push({
        trialIndex: trial,
        question: `Recall which item was in your memorized list:`,
        target: targets,
        options,
        correctAnswer: testTarget,
        metadata: { displayDurationMs: difficulty.displayDurationMs },
      });
    } else if (gameId === "delayed_recall") {
      const targets = shuffledPool.slice(trialOffset, trialOffset + difficulty.itemCount);
      const testTarget = targets[trial % targets.length];
      const distractors = shuffledPool.slice(trialOffset + 10, trialOffset + 13);
      const options = shuffleWithSeed([testTarget, ...distractors], seed + trial * 23);

      // Distractor math calculation during delay
      const numA = Math.floor(rand() * 9) + 2;
      const numB = Math.floor(rand() * 9) + 2;

      trials.push({
        trialIndex: trial,
        question: `After the brief pause, which item was shown earlier?`,
        target: targets,
        options,
        correctAnswer: testTarget,
        metadata: {
          delaySeconds: Math.min(15, 3 + Math.floor(level * 0.25)),
          mathChallenge: `${numA} + ${numB} = ${numA + numB}`,
        },
      });
    } else if (gameId === "picture_memory") {
      const allObjects = shuffledPool.slice(trialOffset, trialOffset + 8);
      const sceneObjects = allObjects.slice(0, Math.min(6, 3 + Math.floor(level / 12)));
      const presentTarget = sceneObjects[trial % sceneObjects.length];
      const absentLures = allObjects.slice(sceneObjects.length);
      const testIsPresent = rand() > 0.4;
      const testedItem = testIsPresent ? presentTarget : absentLures[0];

      trials.push({
        trialIndex: trial,
        question: `Was "${testedItem}" present in the scene you just inspected?`,
        target: sceneObjects,
        options: ["Yes, Present", "No, Absent"],
        correctAnswer: testIsPresent ? "Yes, Present" : "No, Absent",
        metadata: { testedItem, sceneObjects },
      });
    } else if (gameId === "location_memory") {
      const dim = difficulty.gridDimension;
      const totalCells = dim * dim;
      const occupiedIndices = shuffleWithSeed(
        Array.from({ length: totalCells }, (_, i) => i),
        seed + trial * 41
      ).slice(0, Math.min(totalCells - 2, 2 + Math.floor(level / 10)));

      trials.push({
        trialIndex: trial,
        question: `Memorize the positions on the ${dim}×${dim} grid, then tap all ${occupiedIndices.length} occupied cells.`,
        target: occupiedIndices.map(String),
        options: Array.from({ length: totalCells }, (_, i) => String(i)),
        correctAnswer: occupiedIndices.map(String),
        metadata: { gridDimension: dim, occupiedIndices },
      });
    } else if (gameId === "story_memory") {
      const stories = [
        {
          story: "Grandmother Sita brewed ginger tea at 7 AM on her veranda, listening to the chirping sparrows on the neem tree.",
          q: "What beverage did Sita brew on the veranda?",
          ans: "Ginger tea",
          decoys: ["Masala milk", "Cardamom coffee", "Herbal water"],
        },
        {
          story: "Arun took his red bicycle to the city library to return three books on classical architecture before noon.",
          q: "What vehicle did Arun ride to the library?",
          ans: "Red bicycle",
          decoys: ["Blue scooter", "Walking", "Yellow bus"],
        },
        {
          story: "Meera bought two kilograms of ripe Alphonso mangoes and fresh coriander leaves from the weekly vegetable market.",
          q: "What variety of mangoes did Meera purchase?",
          ans: "Alphonso mangoes",
          decoys: ["Dasheri mangoes", "Langra mangoes", "Totapuri mangoes"],
        },
        {
          story: "Ravi repaired his vintage grandfather clock using a brass key he found in the mahogany study drawer.",
          q: "Where did Ravi discover the brass key?",
          ans: "Mahogany study drawer",
          decoys: ["Kitchen shelf", "Attic chest", "Coat pocket"],
        },
        {
          story: "Khushi potted five white jasmine saplings along the southern stone garden wall just before the evening monsoon drizzle.",
          q: "How many jasmine saplings were potted along the wall?",
          ans: "Five",
          decoys: ["Three", "Seven", "Four"],
        },
      ];
      const storyItem = stories[trial % stories.length];
      const options = shuffleWithSeed([storyItem.ans, ...storyItem.decoys], seed + trial * 31);

      trials.push({
        trialIndex: trial,
        question: storyItem.q,
        target: storyItem.story,
        options,
        correctAnswer: storyItem.ans,
        metadata: { story: storyItem.story },
      });
    } else if (gameId === "stroop_challenge") {
      const colors = WORD_POOLS.colors;
      const wordIdx = Math.floor(rand() * colors.length);
      const isConflict = rand() < difficulty.conflictRate;
      const inkIdx = isConflict
        ? (wordIdx + 1 + Math.floor(rand() * (colors.length - 1))) % colors.length
        : wordIdx;

      const wordColor = colors[wordIdx];
      const inkColor = colors[inkIdx];
      const options = shuffleWithSeed(colors.map((c) => c.name), seed + trial * 47);

      trials.push({
        trialIndex: trial,
        question: `Select the INK COLOR of the word (ignore what the word reads):`,
        target: wordColor.name,
        options,
        correctAnswer: inkColor.name,
        metadata: {
          word: wordColor.name,
          inkHex: inkColor.hex,
          inkName: inkColor.name,
          isConflict,
        },
      });
    } else if (gameId === "impulse_control") {
      const delayMs = 1200 + Math.floor(rand() * 1500) + Math.min(1000, level * 20);
      const hasStopSignal = rand() < difficulty.conflictRate;

      trials.push({
        trialIndex: trial,
        question: hasStopSignal
          ? "HOLD! Stop signal active — DO NOT TAP!"
          : "Wait for GREEN signal, then tap immediately!",
        target: hasStopSignal ? "STOP" : "GO",
        options: ["TAP NOW", "WITHHOLD"],
        correctAnswer: hasStopSignal ? "WITHHOLD" : "TAP NOW",
        metadata: { delayMs, hasStopSignal },
      });
    } else {
      // Default structured fallbacks (e.g. Go/No-Go, Target Hunt, Rapid Match, etc.)
      const targetSymbol = WORD_POOLS.symbols[trial % WORD_POOLS.symbols.length];
      const decoys = shuffleWithSeed(
        WORD_POOLS.symbols.filter((s) => s !== targetSymbol),
        seed + trial * 11
      ).slice(0, 3);
      const options = shuffleWithSeed([targetSymbol, ...decoys], seed + trial * 29);

      trials.push({
        trialIndex: trial,
        question: `Identify target item matching level ${level} criterion:`,
        target: targetSymbol,
        options,
        correctAnswer: targetSymbol,
        metadata: { targetSymbol },
      });
    }
  }

  return {
    gameId,
    level,
    emoji,
    difficulty,
    trials,
  };
}
