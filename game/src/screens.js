// screens.js — overlay screens: title, level map, pause, result, time-up.
// Each builder fills the overlay card and wires its buttons to callbacks
// supplied by main.js.

import { THEMES } from "./themes.js";
import { LEVELS_PER_WORLD, TOTAL_LEVELS, totalDifferences } from "./scene.js";
import { totalStars } from "./state.js";
import { TYPE_LABELS, DIFFERENCE_TYPES } from "./differences.js";

const overlay = () => document.getElementById("overlay");
const card = () => document.getElementById("overlay-card");

export function showOverlay(html) {
  card().innerHTML = html;
  overlay().classList.remove("hidden");
}

export function hideOverlay() {
  overlay().classList.add("hidden");
  card().innerHTML = "";
}

export function isOverlayOpen() {
  return !overlay().classList.contains("hidden");
}

function starRow(count) {
  return "★".repeat(count) + "☆".repeat(3 - count);
}

export function showTitle(progress, callbacks) {
  const stars = totalStars(progress);
  const typeCards = DIFFERENCE_TYPES.map(
    (t) => `<div class="howto-card"><b>${TYPE_LABELS[t]}</b>${typeBlurb(t)}</div>`
  ).join("");
  showOverlay(`
    <div class="screen-title">TWIN SCENES</div>
    <div class="screen-sub">120 spot-the-difference hunts across 6 worlds — ${totalDifferences()} differences hiding in plain sight.</div>
    <div>
      <button class="big-btn" id="title-play">▶ Play Level ${Math.min(progress.unlocked, TOTAL_LEVELS)}</button>
      <button class="ghost-btn" id="title-map">🗺 Level Map</button>
    </div>
    <div class="screen-sub" style="margin-top:12px">⭐ ${stars} / ${TOTAL_LEVELS * 3} stars &nbsp;•&nbsp; 🏆 ${progress.totalScore.toLocaleString()} total points</div>
    <div class="howto-grid">
      <div class="howto-card"><b>👀 Compare the twins</b>The left scene is the original, the right one was changed. Click every difference on either panel before the clock runs out.</div>
      <div class="howto-card"><b>🔥 Build combos</b>Finds within 6 seconds of each other raise your combo multiplier, up to ×8.</div>
      <div class="howto-card"><b>⚠ Mind the misses</b>A wrong click costs 5 seconds and resets your combo. You get 3 hints per level.</div>
      <div class="howto-card"><b>⭐ Earn 3 stars</b>Finish fast with no misses and no hints for a perfect 3-star clear.</div>
    </div>
    <div class="screen-sub" style="margin-bottom:4px">The 7 kinds of differences:</div>
    <div class="howto-grid">${typeCards}</div>
  `);
  document.getElementById("title-play").addEventListener("click", callbacks.onPlay);
  document.getElementById("title-map").addEventListener("click", callbacks.onMap);
}

function typeBlurb(type) {
  switch (type) {
    case "color": return "An object changed its color.";
    case "missing": return "Something vanished from the changed scene.";
    case "extra": return "A new object snuck into the changed scene.";
    case "shape": return "An object turned into a different thing.";
    case "moved": return "Something shifted from its original spot.";
    case "count": return "Petals, points, windows or candles: the number changed.";
    case "pattern": return "Stripes, dots or checks appeared, vanished or swapped.";
    default: return "";
  }
}

export function showMap(progress, currentLevel, callbacks) {
  const worlds = THEMES.map((theme, worldIndex) => {
    const cells = [];
    for (let pos = 0; pos < LEVELS_PER_WORLD; pos++) {
      const level = worldIndex * LEVELS_PER_WORLD + pos;
      const locked = level + 1 > progress.unlocked;
      const stars = progress.stars[level] || 0;
      const classes = ["map-cell", locked ? "locked" : "", level === currentLevel ? "current" : ""].join(" ");
      const label = locked ? "🔒" : String(level + 1);
      const starText = locked ? "" : starRow(stars);
      cells.push(
        `<button class="${classes}" data-level="${level}" ${locked ? "disabled" : ""} style="background:${theme.accent}" title="Level ${level + 1} · ${theme.name}">${label}<span class="cell-stars">${starText}</span></button>`
      );
    }
    return `
      <div class="map-world">
        <div class="map-world-name" style="color:${theme.accent}">World ${worldIndex + 1} · ${theme.name} <span style="color:#93a5dd;font-size:15px">(levels ${worldIndex * LEVELS_PER_WORLD + 1}–${(worldIndex + 1) * LEVELS_PER_WORLD})</span></div>
        <div class="map-grid">${cells.join("")}</div>
      </div>`;
  }).join("");

  showOverlay(`
    <div class="screen-title" style="font-size:38px">LEVEL MAP</div>
    <div class="screen-sub">⭐ ${totalStars(progress)} / ${TOTAL_LEVELS * 3} stars — clear a level to unlock the next.</div>
    ${worlds}
    <button class="ghost-btn" id="map-close">✕ Close</button>
  `);
  card().querySelectorAll(".map-cell:not(.locked)").forEach((btn) => {
    btn.addEventListener("click", () => callbacks.onPick(Number(btn.dataset.level)));
  });
  document.getElementById("map-close").addEventListener("click", callbacks.onClose);
}

export function showPause(callbacks) {
  showOverlay(`
    <div class="screen-title">⏸ PAUSED</div>
    <div class="screen-sub">The clock is stopped. Take a breath.</div>
    <div>
      <button class="big-btn" id="pause-resume">▶ Resume</button>
      <button class="ghost-btn" id="pause-restart">↻ Restart Level</button>
      <button class="ghost-btn" id="pause-map">🗺 Level Map</button>
    </div>
  `);
  document.getElementById("pause-resume").addEventListener("click", callbacks.onResume);
  document.getElementById("pause-restart").addEventListener("click", callbacks.onRestart);
  document.getElementById("pause-map").addEventListener("click", callbacks.onMap);
}

export function showResult(info, result, callbacks) {
  const starsHtml = [1, 2, 3]
    .map((i) => `<span class="${i <= result.stars ? "earned" : ""}">★</span>`)
    .join("");
  const isLast = info.index >= TOTAL_LEVELS - 1;
  showOverlay(`
    <div class="screen-title">LEVEL ${info.number} CLEAR!</div>
    <div class="screen-sub">${info.theme.name} · all ${info.diffs} differences found</div>
    <div class="result-stars">${starsHtml}</div>
    <table class="score-table">
      <tr><td>Finds (best combo ×${result.bestCombo})</td><td>${result.findScore.toLocaleString()}</td></tr>
      <tr><td>Time bonus</td><td>+${result.timeBonus.toLocaleString()}</td></tr>
      <tr><td>Flawless bonus</td><td>+${result.flawlessBonus.toLocaleString()}</td></tr>
      <tr><td>Time used · misses · hints</td><td>${formatTime(result.timeUsed)} · ${result.misses} · ${result.hintsUsed}</td></tr>
      <tr class="total"><td>Total</td><td>${result.total.toLocaleString()}</td></tr>
    </table>
    <div>
      ${isLast ? "" : `<button class="big-btn" id="result-next">Next Level ▶</button>`}
      <button class="ghost-btn" id="result-replay">↻ Replay</button>
      <button class="ghost-btn" id="result-map">🗺 Level Map</button>
    </div>
  `);
  if (!isLast) document.getElementById("result-next").addEventListener("click", callbacks.onNext);
  document.getElementById("result-replay").addEventListener("click", callbacks.onReplay);
  document.getElementById("result-map").addEventListener("click", callbacks.onMap);
}

export function showTimeUp(info, found, callbacks) {
  showOverlay(`
    <div class="screen-title">⏰ TIME UP!</div>
    <div class="screen-sub">Level ${info.number} · ${info.theme.name} — you found ${found} of ${info.diffs} differences.</div>
    <div>
      <button class="big-btn" id="lose-retry">↻ Try Again</button>
      <button class="ghost-btn" id="lose-map">🗺 Level Map</button>
    </div>
  `);
  document.getElementById("lose-retry").addEventListener("click", callbacks.onRetry);
  document.getElementById("lose-map").addEventListener("click", callbacks.onMap);
}

export function formatTime(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

let toastTimer = null;
export function showToast(text) {
  const toast = document.getElementById("toast");
  toast.textContent = text;
  toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("hidden"), 1600);
}
