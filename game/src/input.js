// input.js — pointer and keyboard input. Converts screen clicks into
// panel coordinates and forwards intent to main.js callbacks.

import { PANEL_W, PANEL_H } from "./themes.js";

export function panelPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * PANEL_W,
    y: ((event.clientY - rect.top) / rect.height) * PANEL_H,
  };
}

export function attachInput(canvases, callbacks) {
  canvases.forEach((canvas, side) => {
    canvas.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      const point = panelPoint(canvas, event);
      callbacks.onPick(side, point.x, point.y);
    });
  });

  window.addEventListener("keydown", (event) => {
    const key = event.key;
    if (key === "h" || key === "H") callbacks.onHint();
    else if (key === "p" || key === "P" || key === "Escape") callbacks.onPauseToggle();
    else if (key === "Enter") callbacks.onConfirm();
    else if (key === "Tab") {
      event.preventDefault();
      callbacks.onSwitchPanel();
    } else if (key.startsWith("Arrow")) {
      event.preventDefault();
      const step = event.shiftKey ? 8 : 26;
      const dx = key === "ArrowLeft" ? -step : key === "ArrowRight" ? step : 0;
      const dy = key === "ArrowUp" ? -step : key === "ArrowDown" ? step : 0;
      callbacks.onAim(dx, dy);
    } else if (key === " ") {
      event.preventDefault();
      callbacks.onAimPick();
    }
  });
}
