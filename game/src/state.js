// state.js — run state for one level plus persistent progress
// (stars per level, unlocks, mute) in localStorage.

import { TOTAL_LEVELS } from "./scene.js";

const SAVE_KEY = "twin-scenes-save-v1";

export function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      return {
        stars: data.stars || {},
        unlocked: Math.min(TOTAL_LEVELS, Math.max(1, data.unlocked || 1)),
        muted: Boolean(data.muted),
        totalScore: data.totalScore || 0,
      };
    }
  } catch (err) {
    // Corrupt or unavailable storage: start fresh rather than crash.
  }
  return { stars: {}, unlocked: 1, muted: false, totalScore: 0 };
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
  } catch (err) {
    // Private mode etc.: progress simply will not persist.
  }
}

export function totalStars(progress) {
  return Object.values(progress.stars).reduce((sum, n) => sum + n, 0);
}

// Fresh state for one attempt at a level.
export function newRun(info, differences) {
  return {
    info,
    differences,
    found: 0,
    score: 0,
    combo: 1,
    bestCombo: 1,
    lastFoundAt: -Infinity,
    misses: 0,
    hintsLeft: 3,
    hintsUsed: 0,
    timeLeft: info.timeLimit,
    elapsed: 0,
    phase: "playing", // playing | paused | won | lost
    hintTarget: null,
    hintUntil: 0,
    missMarks: [], // { panel, x, y, until }
    shakeUntil: 0,
    crosshair: { panel: 1, x: 300, y: 235, visible: false },
    frozen: false, // screenshot mode: clock and animations hold still
    result: null,
  };
}

export function remaining(run) {
  return run.differences.length - run.found;
}

// Called when the player picks a difference. Combo grows when finds come
// within 6 seconds of each other; score scales with the combo.
export function registerFind(run, nowSeconds) {
  if (nowSeconds - run.lastFoundAt <= 6) {
    run.combo = Math.min(8, run.combo + 1);
  } else {
    run.combo = 1;
  }
  run.lastFoundAt = nowSeconds;
  run.bestCombo = Math.max(run.bestCombo, run.combo);
  const points = 100 * run.combo;
  run.score += points;
  run.found += 1;
  return points;
}

export function registerMiss(run) {
  run.misses += 1;
  run.combo = 1;
  run.lastFoundAt = -Infinity;
  run.timeLeft = Math.max(0, run.timeLeft - 5);
}

// Star rating: clean and fast earns 3, a couple of slips earns 2,
// finishing at all earns 1.
export function computeResult(run) {
  const timeBonus = Math.round(run.timeLeft) * 10;
  const flawlessBonus = run.misses === 0 && run.hintsUsed === 0 ? 500 : 0;
  let stars = 1;
  if (run.misses === 0 && run.hintsUsed === 0 && run.timeLeft >= run.info.timeLimit * 0.35) {
    stars = 3;
  } else if (run.misses + run.hintsUsed <= 2) {
    stars = 2;
  }
  return {
    stars,
    findScore: run.score,
    timeBonus,
    flawlessBonus,
    total: run.score + timeBonus + flawlessBonus,
    timeUsed: Math.round(run.elapsed),
    misses: run.misses,
    hintsUsed: run.hintsUsed,
    bestCombo: run.bestCombo,
  };
}

export function recordWin(progress, levelIndex, result) {
  const previous = progress.stars[levelIndex] || 0;
  if (result.stars > previous) progress.stars[levelIndex] = result.stars;
  progress.unlocked = Math.max(progress.unlocked, Math.min(TOTAL_LEVELS, levelIndex + 2));
  progress.totalScore += result.total;
  saveProgress(progress);
}
