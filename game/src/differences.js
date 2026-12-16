// differences.js — builds the changed panel from the original scene.
// Seven difference types, each applied to a well-spread target object so
// no two differences hide on top of each other.

import { Rng } from "./rng.js";
import { PATTERN_KINDS, COUNT_KINDS, SHAPE_SWAPS, PANEL_W, PANEL_H } from "./themes.js";
import { makeObject } from "./scene.js";

export const DIFFERENCE_TYPES = [
  "color",
  "missing",
  "extra",
  "shape",
  "moved",
  "count",
  "pattern",
];

export const TYPE_LABELS = {
  color: "Color change",
  missing: "Missing object",
  extra: "Extra object",
  shape: "Shape change",
  moved: "Moved object",
  count: "Count change",
  pattern: "Pattern change",
};

// Returns { changedObjects, differences } where each difference is
// { id, type, x, y, altX, altY, radius, found } in panel coordinates.
// (x, y) is where the player can click; (altX, altY) is the matching
// spot on the other panel (differs only for moved objects).
export function buildDifferences(info, scene) {
  const rng = new Rng((scene.seed ^ 0x51ab3) >>> 0);
  const originals = scene.objects;
  const changed = originals.map((o) => ({ ...o }));
  const byId = new Map(changed.map((o) => [o.id, o]));

  // Candidate targets: big enough to notice, shuffled, then greedily
  // filtered for spread so differences cover the whole scene.
  const candidates = rng.shuffle(originals.filter((o) => o.s >= 20));
  const chosen = [];
  for (const cand of candidates) {
    if (chosen.length >= info.diffs) break;
    if (chosen.some((o) => Math.hypot(o.x - cand.x, o.y - cand.y) < 105)) continue;
    chosen.push(cand);
  }
  for (const cand of candidates) {
    if (chosen.length >= info.diffs) break;
    if (!chosen.includes(cand)) chosen.push(cand);
  }

  // Deal types round-robin from a shuffled deck so a level mixes kinds
  // instead of rolling five color changes in a row.
  const deck = rng.shuffle(DIFFERENCE_TYPES.concat(DIFFERENCE_TYPES));
  const differences = [];
  let nextId = Math.max(...originals.map((o) => o.id)) + 1;

  // Pattern/count changes need objects that visibly carry those features.
  // If the dealt target cannot show the type, swap in a capable object
  // from the candidate pool (keeping the spread rule) instead of giving
  // up on the type — this keeps all 7 types in regular rotation.
  const usedIds = new Set(chosen.map((o) => o.id));
  const assignments = chosen.map((target, i) => {
    let type = deck[i % deck.length];
    const needs =
      type === "pattern" ? PATTERN_KINDS : type === "count" ? COUNT_KINDS : null;
    if (needs && !needs.has(target.kind)) {
      const swap = candidates.find(
        (cand) =>
          !usedIds.has(cand.id) &&
          needs.has(cand.kind) &&
          chosen.every(
            (o) => o === target || Math.hypot(o.x - cand.x, o.y - cand.y) >= 80
          )
      );
      if (swap) {
        usedIds.delete(target.id);
        usedIds.add(swap.id);
        target = swap;
      } else {
        type = feasibleType(type, target, rng);
      }
    }
    return { target, type };
  });

  assignments.forEach(({ target, type }, i) => {
    const twin = byId.get(target.id);
    const diff = {
      id: i,
      type,
      x: target.x,
      y: target.y,
      altX: target.x,
      altY: target.y,
      radius: Math.max(30, target.s + 12),
      found: false,
    };

    if (type === "color") {
      // Early levels swing the hue hard; late levels nudge it.
      const swing = Math.round(150 - info.subtlety * 105) * (rng.chance(0.5) ? 1 : -1);
      twin.hue = (twin.hue + swing + 360) % 360;
    } else if (type === "missing") {
      changed.splice(changed.indexOf(twin), 1);
    } else if (type === "extra") {
      // The chosen target stays; a brand-new object appears nearby on the
      // changed panel only. Its click point is its own position.
      const spot = findFreeSpot(rng, originals, chosen);
      const extra = makeObject(rng, info.theme, nextId++, spot.x, spot.y, rng.range(24, 34));
      extra.z = changed.length + 10;
      changed.push(extra);
      diff.x = spot.x;
      diff.y = spot.y;
      diff.altX = spot.x;
      diff.altY = spot.y;
      diff.radius = Math.max(32, extra.s + 12);
    } else if (type === "shape") {
      twin.kind = SHAPE_SWAPS[twin.kind] || "star";
      if (COUNT_KINDS.has(twin.kind)) twin.n = rng.int(3, 6);
    } else if (type === "moved") {
      const dist = 44 - info.subtlety * 14;
      const angle = rng.range(0, Math.PI * 2);
      twin.x = clamp(Math.round(twin.x + Math.cos(angle) * dist), 34, PANEL_W - 34);
      twin.y = clamp(Math.round(twin.y + Math.sin(angle) * dist * 0.8), 40, PANEL_H - 34);
      diff.altX = twin.x;
      diff.altY = twin.y;
      diff.radius = Math.max(34, target.s + 14);
    } else if (type === "count") {
      twin.n = twin.n >= 6 ? twin.n - rng.int(1, 2) : twin.n + rng.int(1, 2);
      twin.n = clamp(twin.n, 3, 7);
      if (twin.n === target.n) twin.n = target.n === 3 ? 5 : 3;
    } else if (type === "pattern") {
      let next = rng.int(0, 3);
      if (next === target.pattern) next = (next + 1) % 4;
      twin.pattern = next;
    }

    differences.push(diff);
  });

  changed.sort((a, b) => a.z - b.z);
  return { changedObjects: changed, differences };
}

// Pattern/count changes only read clearly on objects that show those
// features; fall back to a universally readable type otherwise.
function feasibleType(type, target, rng) {
  if (type === "pattern" && !PATTERN_KINDS.has(target.kind)) {
    return rng.pick(["color", "shape", "moved"]);
  }
  if (type === "count" && !COUNT_KINDS.has(target.kind)) {
    return rng.pick(["color", "missing", "shape"]);
  }
  if (type === "shape" && !SHAPE_SWAPS[target.kind]) return "color";
  return type;
}

function findFreeSpot(rng, objects, chosen) {
  for (let tries = 0; tries < 60; tries++) {
    const x = rng.range(48, PANEL_W - 48);
    const y = rng.range(58, PANEL_H - 48);
    const clearOfObjects = objects.every((o) => Math.hypot(o.x - x, o.y - y) > 58);
    const clearOfDiffs = chosen.every((o) => Math.hypot(o.x - x, o.y - y) > 95);
    if (clearOfObjects && clearOfDiffs) return { x: Math.round(x), y: Math.round(y) };
  }
  return { x: Math.round(rng.range(70, PANEL_W - 70)), y: Math.round(rng.range(80, PANEL_H - 80)) };
}

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}
