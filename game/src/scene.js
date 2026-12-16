// scene.js — level table (120 levels = 6 worlds × 20) and procedural
// scene generation. A scene is a list of placed objects; the same seed
// always produces the same scene.

import { Rng, levelSeed } from "./rng.js";
import { THEMES, PANEL_W, PANEL_H } from "./themes.js";

export const LEVELS_PER_WORLD = 20;
export const TOTAL_LEVELS = THEMES.length * LEVELS_PER_WORLD;

// Differences ramp 5 → 12 inside each world, then reset for the next world
// so every world teaches its own objects before getting hard.
export function differenceCount(positionInWorld) {
  return 5 + Math.floor((positionInWorld * 8) / LEVELS_PER_WORLD);
}

export function totalDifferences() {
  let total = 0;
  for (let level = 0; level < TOTAL_LEVELS; level++) {
    total += differenceCount(level % LEVELS_PER_WORLD);
  }
  return total;
}

export function levelInfo(levelIndex) {
  const worldIndex = Math.floor(levelIndex / LEVELS_PER_WORLD);
  const position = levelIndex % LEVELS_PER_WORLD;
  const theme = THEMES[worldIndex];
  const diffs = differenceCount(position);
  return {
    index: levelIndex,
    number: levelIndex + 1,
    worldIndex,
    position,
    theme,
    diffs,
    // Objects get denser and differences subtler as a world progresses.
    objectTarget: 44 + position,
    timeLimit: 45 + diffs * 10,
    subtlety: position / (LEVELS_PER_WORLD - 1), // 0 gentle … 1 sneaky
  };
}

// Place objects on a jittered grid: back rows are smaller (farther away),
// front rows bigger. Minimum spacing keeps every object clickable.
export function generateScene(info) {
  const rng = new Rng(levelSeed(info.index));
  const theme = info.theme;
  const objects = [];
  const cols = 8;
  const rows = 7;
  const cellW = PANEL_W / cols;
  const cellH = (PANEL_H - 56) / rows;

  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) cells.push({ r, c });
  }
  const shuffled = rng.shuffle(cells);

  let id = 0;
  for (const cell of shuffled) {
    if (objects.length >= info.objectTarget) break;
    const depth = cell.r / (rows - 1); // 0 back … 1 front
    const s = rng.range(21, 27) + depth * rng.range(9, 17);
    const x = cell.c * cellW + cellW / 2 + rng.range(-cellW * 0.24, cellW * 0.24);
    const y = 44 + cell.r * cellH + cellH / 2 + rng.range(-cellH * 0.22, cellH * 0.22);
    objects.push(makeObject(rng, theme, id++, x, y, s));
  }

  // A few extra small accents in the gaps so late levels feel busy.
  const extras = Math.max(0, info.objectTarget - objects.length) + 4;
  for (let i = 0; i < extras; i++) {
    const x = rng.range(36, PANEL_W - 36);
    const y = rng.range(48, PANEL_H - 40);
    if (objects.some((o) => Math.hypot(o.x - x, o.y - y) < 44)) continue;
    objects.push(makeObject(rng, theme, id++, x, y, rng.range(15, 22)));
  }

  // Paint back-to-front so nearer objects overlap farther ones.
  objects.sort((a, b) => a.y - b.y);
  objects.forEach((o, i) => (o.z = i));
  return { objects, seed: levelSeed(info.index) };
}

export function makeObject(rng, theme, id, x, y, s) {
  const kind = rng.pick(theme.kinds);
  return {
    id,
    kind,
    x: Math.round(x),
    y: Math.round(y),
    s: Math.round(s),
    hue: (rng.pick(theme.hues) + rng.int(-14, 14) + 360) % 360,
    pattern: rng.chance(0.34) ? rng.int(1, 3) : 0,
    n: rng.int(3, 6),
    flip: rng.chance(0.5),
    z: 0,
  };
}
