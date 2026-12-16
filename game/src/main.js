// main.js — game orchestration: level lifecycle, the frame loop, HUD,
// picking, hints, pause, win/lose, and deterministic screenshot states.

import { levelInfo, generateScene, totalDifferences, TOTAL_LEVELS } from "./scene.js";
import { buildDifferences, TYPE_LABELS } from "./differences.js";
import {
  loadProgress, saveProgress, newRun, remaining,
  registerFind, registerMiss, computeResult, recordWin,
} from "./state.js";
import { prerenderPanel, drawPanel, addPopup, clearPopups } from "./render.js";
import {
  showTitle, showMap, showPause, showResult, showTimeUp,
  hideOverlay, formatTime, showToast,
} from "./screens.js";
import { attachInput } from "./input.js";
import * as audio from "./audio.js";

const canvases = [document.getElementById("panel-left"), document.getElementById("panel-right")];
const el = (id) => document.getElementById(id);

let progress = loadProgress();
audio.setMuted(progress.muted);

let run = null;
let prerendered = [null, null];
let screen = "title"; // title | playing | paused | map | result | lost
let mapReturn = "title";
let lastFrameMs = performance.now();
let winTimer = null;

document.getElementById("total-diffs").textContent = totalDifferences().toLocaleString();

// ---------------------------------------------------------------------------
// Level lifecycle
// ---------------------------------------------------------------------------

function startLevel(levelIndex, options = {}) {
  const info = levelInfo(levelIndex);
  const scene = generateScene(info);
  const { changedObjects, differences } = buildDifferences(info, scene);
  run = newRun(info, differences);
  run.frozen = Boolean(options.frozen);
  prerendered = [
    prerenderPanel(info, scene, scene.objects),
    prerenderPanel(info, scene, changedObjects),
  ];
  clearPopups();
  clearTimeout(winTimer);
  screen = "playing";
  hideOverlay();
  el("level-name").textContent = `Level ${info.number} · ${info.theme.name}`;
  updateHud();
  return run;
}

function restartLevel() {
  if (run) startLevel(run.info.index);
}

function openMap() {
  mapReturn = screen === "map" ? mapReturn : screen;
  screen = "map";
  showMap(progress, run ? run.info.index : 0, {
    onPick: (level) => {
      audio.playClick();
      startLevel(level);
    },
    onClose: () => {
      audio.playClick();
      if (mapReturn === "title") openTitle();
      else if (mapReturn === "paused") openPause();
      else if (mapReturn === "result") openResult();
      else if (mapReturn === "lost") openTimeUp();
      else {
        screen = "playing";
        hideOverlay();
      }
    },
  });
}

function openTitle() {
  screen = "title";
  showTitle(progress, {
    onPlay: () => {
      audio.playClick();
      startLevel(Math.min(progress.unlocked, TOTAL_LEVELS) - 1);
    },
    onMap: () => {
      audio.playClick();
      openMap();
    },
  });
}

function openPause() {
  if (!run || run.phase !== "playing") return;
  run.phase = "paused";
  screen = "paused";
  showPause({
    onResume: resume,
    onRestart: () => {
      audio.playClick();
      restartLevel();
    },
    onMap: () => {
      audio.playClick();
      openMap();
    },
  });
}

function resume() {
  if (!run) return;
  run.phase = "playing";
  screen = "playing";
  hideOverlay();
  audio.playClick();
}

function openResult() {
  screen = "result";
  showResult(run.info, run.result, {
    onNext: () => {
      audio.playClick();
      startLevel(Math.min(run.info.index + 1, TOTAL_LEVELS - 1));
    },
    onReplay: () => {
      audio.playClick();
      restartLevel();
    },
    onMap: () => {
      audio.playClick();
      openMap();
    },
  });
}

function openTimeUp() {
  screen = "lost";
  showTimeUp(run.info, run.found, {
    onRetry: () => {
      audio.playClick();
      restartLevel();
    },
    onMap: () => {
      audio.playClick();
      openMap();
    },
  });
}

// ---------------------------------------------------------------------------
// Picking, hints, win/lose
// ---------------------------------------------------------------------------

function pick(side, x, y) {
  if (!run || run.phase !== "playing" || screen !== "playing") return;
  const hit = run.differences.find((diff) => {
    if (diff.found) return false;
    const dx = side === 0 ? diff.x : diff.altX;
    const dy = side === 0 ? diff.y : diff.altY;
    return Math.hypot(dx - x, dy - y) <= diff.radius;
  });

  if (hit) {
    hit.found = true;
    const points = registerFind(run, run.elapsed);
    const px = side === 0 ? hit.x : hit.altX;
    const py = side === 0 ? hit.y : hit.altY;
    addPopup(side, px, py, `+${points}`);
    audio.playFind(run.combo);
    showToast(`✔ ${TYPE_LABELS[hit.type]} — ${remaining(run)} to go!`);
    flashCombo();
    if (remaining(run) === 0) {
      run.phase = "won";
      audio.playWin();
      winTimer = setTimeout(finishWin, run.frozen ? 0 : 750);
    }
  } else {
    registerMiss(run);
    run.missMarks.push({ panel: side, x, y, until: performance.now() + 650 });
    run.shakeUntil = performance.now() + 320;
    audio.playMiss();
    showToast("✘ Not a difference — minus 5 seconds!");
    if (run.timeLeft <= 0) finishLose();
  }
  updateHud();
}

function useHint() {
  if (!run || run.phase !== "playing" || screen !== "playing") return;
  const unfound = run.differences.filter((d) => !d.found);
  if (run.hintsLeft <= 0) {
    showToast("No hints left this level.");
    return;
  }
  if (unfound.length === 0) return;
  run.hintsLeft -= 1;
  run.hintsUsed += 1;
  run.hintTarget = unfound[Math.floor(Math.random() * unfound.length)];
  run.hintUntil = performance.now() + 1900;
  audio.playHint();
  showToast(`💡 Hint: look for the pulsing ring! (${run.hintsLeft} left)`);
  updateHud();
}

function finishWin() {
  run.result = computeResult(run);
  recordWin(progress, run.info.index, run.result);
  openResult();
}

function finishLose() {
  if (run.phase !== "playing") return;
  run.phase = "lost";
  audio.playLose();
  openTimeUp();
}

function flashCombo() {
  const box = el("combo-box");
  box.classList.add("hot");
  setTimeout(() => box.classList.remove("hot"), 220);
}

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------

function updateHud() {
  if (!run) return;
  el("found-count").textContent = `${run.found}/${run.differences.length}`;
  el("remaining-count").textContent = String(remaining(run));
  el("combo-count").textContent = `×${run.combo}`;
  el("score-count").textContent = run.score.toLocaleString();
  el("hint-count").textContent = `(${run.hintsLeft})`;
  el("btn-hint").disabled = run.hintsLeft <= 0;
  updateTimerHud();
}

function updateTimerHud() {
  const danger = run.timeLeft <= 15 && run.phase === "playing";
  el("timer-text").textContent = formatTime(run.timeLeft);
  el("timer-text").classList.toggle("danger", danger);
  const pct = Math.max(0, Math.min(100, (run.timeLeft / run.info.timeLimit) * 100));
  el("timer-bar").style.width = `${pct}%`;
  el("timer-bar").classList.toggle("danger", danger);
}

// ---------------------------------------------------------------------------
// Frame loop
// ---------------------------------------------------------------------------

function frame(nowMs) {
  const dt = Math.min(0.1, (nowMs - lastFrameMs) / 1000);
  lastFrameMs = nowMs;

  if (run && run.phase === "playing" && !run.frozen) {
    run.elapsed += dt;
    run.timeLeft -= dt;
    // Combo cools off after 6 seconds without a find.
    if (run.combo > 1 && run.elapsed - run.lastFoundAt > 6) {
      run.combo = 1;
      el("combo-count").textContent = "×1";
    }
    if (run.hintTarget && nowMs >= run.hintUntil) run.hintTarget = null;
    run.missMarks = run.missMarks.filter((m) => m.until > nowMs);
    if (run.timeLeft <= 0) {
      run.timeLeft = 0;
      finishLose();
    }
    updateTimerHud();
  }

  if (run && prerendered[0]) {
    drawPanel(canvases[0], prerendered[0], run, 0, nowMs);
    drawPanel(canvases[1], prerendered[1], run, 1, nowMs);
  }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------------------
// Controls wiring
// ---------------------------------------------------------------------------

el("btn-hint").addEventListener("click", useHint);
el("btn-pause").addEventListener("click", () => {
  if (screen === "playing") openPause();
  else if (screen === "paused") resume();
});
el("btn-restart").addEventListener("click", () => {
  audio.playClick();
  restartLevel();
});
el("btn-map").addEventListener("click", () => {
  audio.playClick();
  if (screen !== "map") openMap();
});

function refreshSoundButton() {
  el("btn-sound").textContent = progress.muted ? "🔇 Muted" : "🔊 Sound";
}
el("btn-sound").addEventListener("click", () => {
  progress.muted = !progress.muted;
  audio.setMuted(progress.muted);
  saveProgress(progress);
  refreshSoundButton();
  if (!progress.muted) audio.playClick();
});
refreshSoundButton();

attachInput(canvases, {
  onPick: pick,
  onHint: useHint,
  onPauseToggle: () => {
    if (screen === "playing") openPause();
    else if (screen === "paused") resume();
  },
  onConfirm: () => {
    if (screen === "title") startLevel(Math.min(progress.unlocked, TOTAL_LEVELS) - 1);
    else if (screen === "paused") resume();
    else if (screen === "result" && run.info.index < TOTAL_LEVELS - 1) startLevel(run.info.index + 1);
    else if (screen === "lost") restartLevel();
  },
  onSwitchPanel: () => {
    if (!run) return;
    run.crosshair.panel = run.crosshair.panel === 0 ? 1 : 0;
    run.crosshair.visible = true;
  },
  onAim: (dx, dy) => {
    if (!run) return;
    run.crosshair.visible = true;
    run.crosshair.x = Math.min(585, Math.max(15, run.crosshair.x + dx));
    run.crosshair.y = Math.min(455, Math.max(15, run.crosshair.y + dy));
  },
  onAimPick: () => {
    if (!run || !run.crosshair.visible) return;
    pick(run.crosshair.panel, run.crosshair.x, run.crosshair.y);
  },
});

// ---------------------------------------------------------------------------
// Deterministic screenshot states (?shot=cover|map|hard|result).
// These freeze the clock and pre-play part of a level so marketing shots
// always show the same lively mid-game moment.
// ---------------------------------------------------------------------------

function markFound(indices) {
  for (const i of indices) {
    if (run.differences[i]) run.differences[i].found = true;
  }
  run.found = run.differences.filter((d) => d.found).length;
}

function setupShot(shot) {
  if (shot === "cover") {
    startLevel(28, { frozen: true }); // Level 29 · Garden, 8 differences
    markFound([0, 3, 5]);
    run.score = 1400;
    run.combo = 3;
    run.bestCombo = 3;
    run.timeLeft = 74;
    run.elapsed = 51;
    run.hintsLeft = 2;
    run.hintsUsed = 1;
    const last = run.differences[5];
    addPopup(1, last.altX, last.altY, "+300");
    updateHud();
  } else if (shot === "hard") {
    startLevel(118, { frozen: true }); // Level 119 · Kitchen, 12 differences
    markFound([1, 6]);
    run.score = 900;
    run.combo = 2;
    run.bestCombo = 4;
    run.timeLeft = 47;
    run.elapsed = 118;
    run.hintsLeft = 1;
    run.hintsUsed = 2;
    run.misses = 2;
    updateHud();
  } else if (shot === "map") {
    progress = { stars: {}, unlocked: 53, muted: progress.muted, totalScore: 48600 };
    for (let level = 0; level < 52; level++) {
      progress.stars[level] = level % 5 === 4 ? 2 : level % 7 === 6 ? 1 : 3;
    }
    startLevel(52, { frozen: true });
    openMap();
  } else if (shot === "result") {
    startLevel(28, { frozen: true });
    markFound(run.differences.map((_, i) => i));
    run.score = 3100;
    run.combo = 5;
    run.bestCombo = 6;
    run.timeLeft = 63;
    run.elapsed = 62;
    run.phase = "won";
    run.result = computeResult(run);
    updateHud();
    openResult();
  }
}

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
if (shot) {
  setupShot(shot);
} else {
  const startAt = Math.min(progress.unlocked, TOTAL_LEVELS) - 1;
  startLevel(startAt);
  openTitle();
}
requestAnimationFrame(frame);

// Small handle for automated smoke tests; harmless in production.
window.__twinScenes = {
  get run() { return run; },
  get screen() { return screen; },
  get progress() { return progress; },
  pick,
  useHint,
  startLevel,
};
