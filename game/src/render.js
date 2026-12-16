// render.js — panel rendering. Each scene is pre-rendered once to an
// offscreen canvas; every frame blits it and draws live overlays
// (found rings, hint pulse, miss marks, crosshair, score popups).

import { Rng } from "./rng.js";
import { PANEL_W, PANEL_H, drawBackground, drawObject } from "./themes.js";

export const SCALE = 1.5; // canvas pixels per logical unit (900×705 backing)

const popups = []; // { panel, x, y, text, born }

export function addPopup(panel, x, y, text) {
  popups.push({ panel, x, y, text, born: performance.now() });
}

export function clearPopups() {
  popups.length = 0;
}

// Pre-render one panel (backdrop + objects) at backing-store resolution.
export function prerenderPanel(info, scene, objects) {
  const canvas = document.createElement("canvas");
  canvas.width = PANEL_W * SCALE;
  canvas.height = PANEL_H * SCALE;
  const ctx = canvas.getContext("2d");
  ctx.scale(SCALE, SCALE);
  // Backdrop rng is re-seeded identically for both panels.
  drawBackground(ctx, info.theme, new Rng((scene.seed ^ 0xbeef) >>> 0));
  for (const obj of objects) drawObject(ctx, obj, info.theme.cutout);
  return canvas;
}

// Draw one frame of one panel. side 0 = original, 1 = changed.
export function drawPanel(canvas, prerendered, run, side, nowMs) {
  const ctx = canvas.getContext("2d");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Screen shake after a miss click.
  let shakeX = 0;
  let shakeY = 0;
  if (!run.frozen && nowMs < run.shakeUntil) {
    const strength = 7 * ((run.shakeUntil - nowMs) / 320);
    shakeX = (Math.random() * 2 - 1) * strength;
    shakeY = (Math.random() * 2 - 1) * strength;
  }
  ctx.drawImage(prerendered, shakeX * SCALE, shakeY * SCALE);
  ctx.setTransform(SCALE, 0, 0, SCALE, shakeX * SCALE, shakeY * SCALE);

  // Found rings on both panels (moved objects ring both positions).
  for (const diff of run.differences) {
    if (!diff.found) continue;
    const x = side === 0 ? diff.x : diff.altX;
    const y = side === 0 ? diff.y : diff.altY;
    drawFoundRing(ctx, x, y, Math.max(30, diff.radius - 4));
  }

  // Hint pulse around the hinted difference.
  if (run.hintTarget && (run.frozen || nowMs < run.hintUntil)) {
    const diff = run.hintTarget;
    const x = side === 0 ? diff.x : diff.altX;
    const y = side === 0 ? diff.y : diff.altY;
    const phase = run.frozen ? 0.45 : ((nowMs / 450) % 1);
    for (let i = 0; i < 2; i++) {
      const p = (phase + i * 0.5) % 1;
      ctx.strokeStyle = `rgba(255, 176, 0, ${0.95 - p * 0.8})`;
      ctx.lineWidth = 6 - p * 3;
      ctx.beginPath();
      ctx.arc(x, y, 26 + p * 34, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#ffb000";
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Miss marks: bold red X that fades out.
  for (const mark of run.missMarks) {
    if (mark.panel !== side) continue;
    const life = run.frozen ? 1 : Math.max(0, (mark.until - nowMs) / 650);
    if (life <= 0) continue;
    ctx.strokeStyle = `rgba(230, 30, 40, ${0.35 + life * 0.65})`;
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    const r = 17;
    ctx.beginPath();
    ctx.moveTo(mark.x - r, mark.y - r);
    ctx.lineTo(mark.x + r, mark.y + r);
    ctx.moveTo(mark.x + r, mark.y - r);
    ctx.lineTo(mark.x - r, mark.y + r);
    ctx.stroke();
  }

  // Keyboard crosshair.
  const cross = run.crosshair;
  if (cross.visible && cross.panel === side && run.phase === "playing") {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cross.x, cross.y, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#ff2d78";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cross.x, cross.y, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#ff2d78";
    ctx.beginPath();
    ctx.arc(cross.x, cross.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Floating score popups.
  for (let i = popups.length - 1; i >= 0; i--) {
    const pop = popups[i];
    const age = run.frozen ? 260 : nowMs - pop.born;
    if (age > 950) {
      popups.splice(i, 1);
      continue;
    }
    if (pop.panel !== side) continue;
    const rise = (age / 950) * 44;
    const alpha = 1 - age / 950;
    ctx.font = "900 30px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 6;
    ctx.strokeStyle = `rgba(20, 60, 30, ${alpha})`;
    ctx.strokeText(pop.text, pop.x, pop.y - 34 - rise);
    ctx.fillStyle = `rgba(140, 255, 170, ${alpha})`;
    ctx.fillText(pop.text, pop.x, pop.y - 34 - rise);
  }
}

// Thick green ring + check badge: must read clearly at thumbnail size.
function drawFoundRing(ctx, x, y, radius) {
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#16c94e";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();

  const bx = x + radius * 0.72;
  const by = y - radius * 0.72;
  ctx.fillStyle = "#16c94e";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(bx, by, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(bx - 7, by);
  ctx.lineTo(bx - 2, by + 6);
  ctx.lineTo(bx + 8, by - 6);
  ctx.stroke();
}
