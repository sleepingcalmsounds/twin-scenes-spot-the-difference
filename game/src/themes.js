// themes.js — the 6 worlds: palettes, backdrops, and every object painter.
// Objects are pure canvas vector drawings. An object is described by
// { kind, x, y, s, hue, pattern, n, flip } where s is its rough radius,
// pattern is 0 none / 1 stripes / 2 dots / 3 checks, and n is a countable
// feature (petals, star points, windows, candles...) used by count changes.

export const PANEL_W = 600;
export const PANEL_H = 470;

export function hsl(h, s, l, a = 1) {
  return `hsla(${((h % 360) + 360) % 360}, ${s}%, ${l}%, ${a})`;
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
}

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
  ctx.fill();
}

function poly(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

function strokeLine(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Pattern overlay clipped to a circle around the object. Used by the
// pattern-capable kinds so "pattern change" differences stay readable.
function applyPattern(ctx, o, clipRadius) {
  if (!o.pattern) return;
  ctx.save();
  ctx.beginPath();
  ctx.arc(o.x, o.y, clipRadius, 0, Math.PI * 2);
  ctx.clip();
  const r = clipRadius;
  if (o.pattern === 1) {
    // stripes
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    for (let i = -3; i <= 3; i += 2) {
      ctx.fillRect(o.x - r, o.y + (i * r) / 3.4 - r / 7, r * 2, r / 3.5);
    }
  } else if (o.pattern === 2) {
    // dots
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    const step = r / 1.9;
    for (let gx = -1; gx <= 1; gx++) {
      for (let gy = -1; gy <= 1; gy++) {
        circle(ctx, o.x + gx * step + (gy % 2 ? step / 2 : 0), o.y + gy * step, r / 6.5);
      }
    }
  } else if (o.pattern === 3) {
    // checks
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    const cell = r / 2.2;
    for (let gx = -2; gx < 2; gx++) {
      for (let gy = -2; gy < 2; gy++) {
        if ((gx + gy) % 2 === 0) ctx.fillRect(o.x + gx * cell, o.y + gy * cell, cell, cell);
      }
    }
  }
  ctx.restore();
}

function shadow(ctx, o) {
  ctx.fillStyle = "rgba(0,0,0,0.16)";
  ellipse(ctx, o.x, o.y + o.s * 0.92, o.s * 0.85, o.s * 0.2);
}

// ---------------------------------------------------------------------------
// Object painters. Each draws inside roughly a circle of radius o.s.
// ---------------------------------------------------------------------------

const PAINTERS = {
  ball(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = c.main;
    circle(ctx, o.x, o.y, o.s * 0.92);
    applyPattern(ctx, o, o.s * 0.92);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ellipse(ctx, o.x - o.s * 0.34, o.y - o.s * 0.38, o.s * 0.26, o.s * 0.16, -0.6);
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = Math.max(2, o.s * 0.07);
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.s * 0.92, 0, Math.PI * 2);
    ctx.stroke();
  },

  star(ctx, o, c) {
    const points = o.n; // countable: number of points
    ctx.fillStyle = c.main;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? o.s : o.s * 0.48;
      const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      const px = o.x + Math.cos(a) * r;
      const py = o.y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = Math.max(2, o.s * 0.06);
    ctx.stroke();
    ctx.fillStyle = c.light;
    circle(ctx, o.x, o.y, o.s * 0.2);
  },

  heart(ctx, o, c) {
    const s = o.s;
    ctx.fillStyle = c.main;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y + s * 0.85);
    ctx.bezierCurveTo(o.x - s * 1.25, o.y + s * 0.1, o.x - s * 0.72, o.y - s * 0.95, o.x, o.y - s * 0.32);
    ctx.bezierCurveTo(o.x + s * 0.72, o.y - s * 0.95, o.x + s * 1.25, o.y + s * 0.1, o.x, o.y + s * 0.85);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ellipse(ctx, o.x - s * 0.38, o.y - s * 0.34, s * 0.2, s * 0.13, -0.7);
  },

  flower(ctx, o, c) {
    strokeLine(ctx, o.x, o.y + o.s * 0.25, o.x, o.y + o.s * 1.0, o.s * 0.13, hsl(125, 55, 36));
    ctx.fillStyle = hsl(125, 60, 42);
    ellipse(ctx, o.x + o.s * 0.3, o.y + o.s * 0.72, o.s * 0.34, o.s * 0.15, -0.5);
    const petals = o.n; // countable
    ctx.fillStyle = c.main;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      ellipse(
        ctx,
        o.x + Math.cos(a) * o.s * 0.52,
        o.y - o.s * 0.12 + Math.sin(a) * o.s * 0.52,
        o.s * 0.42,
        o.s * 0.3,
        a
      );
    }
    ctx.fillStyle = hsl(46, 95, 56);
    circle(ctx, o.x, o.y - o.s * 0.12, o.s * 0.34);
    ctx.fillStyle = hsl(32, 90, 44);
    circle(ctx, o.x - o.s * 0.1, o.y - o.s * 0.2, o.s * 0.07);
    circle(ctx, o.x + o.s * 0.12, o.y - o.s * 0.04, o.s * 0.07);
  },

  tree(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = hsl(26, 45, 32);
    rr(ctx, o.x - o.s * 0.13, o.y + o.s * 0.25, o.s * 0.26, o.s * 0.75, o.s * 0.08);
    ctx.fillStyle = c.main;
    circle(ctx, o.x, o.y - o.s * 0.35, o.s * 0.72);
    circle(ctx, o.x - o.s * 0.5, o.y + o.s * 0.05, o.s * 0.5);
    circle(ctx, o.x + o.s * 0.5, o.y + o.s * 0.05, o.s * 0.5);
    ctx.fillStyle = c.light;
    circle(ctx, o.x - o.s * 0.28, o.y - o.s * 0.55, o.s * 0.3);
    // countable apples, placed on a fixed ring so counts compare cleanly
    ctx.fillStyle = hsl(4, 82, 52);
    for (let i = 0; i < o.n; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.5;
      circle(ctx, o.x + Math.cos(a) * o.s * 0.55, o.y - o.s * 0.18 + Math.sin(a) * o.s * 0.5, o.s * 0.13);
    }
  },

  mushroom(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = hsl(40, 55, 90);
    rr(ctx, o.x - o.s * 0.3, o.y - o.s * 0.05, o.s * 0.6, o.s * 0.95, o.s * 0.22);
    ctx.fillStyle = c.main;
    ctx.beginPath();
    ctx.arc(o.x, o.y - o.s * 0.02, o.s * 0.98, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    for (let i = 0; i < o.n; i++) {
      const a = Math.PI + (i + 0.5) * (Math.PI / 7);
      circle(
        ctx,
        o.x + Math.cos(a) * o.s * 0.62,
        o.y - o.s * 0.02 + Math.sin(a) * o.s * 0.62,
        o.s * 0.14
      );
    }
  },

  butterfly(ctx, o, c) {
    const f = o.flip ? -1 : 1;
    ctx.fillStyle = c.main;
    ellipse(ctx, o.x - o.s * 0.48, o.y - o.s * 0.3, o.s * 0.52, o.s * 0.36, -0.6 * f);
    ellipse(ctx, o.x + o.s * 0.48, o.y - o.s * 0.3, o.s * 0.52, o.s * 0.36, 0.6 * f);
    ctx.fillStyle = c.accent;
    ellipse(ctx, o.x - o.s * 0.42, o.y + o.s * 0.38, o.s * 0.42, o.s * 0.3, 0.55 * f);
    ellipse(ctx, o.x + o.s * 0.42, o.y + o.s * 0.38, o.s * 0.42, o.s * 0.3, -0.55 * f);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    circle(ctx, o.x - o.s * 0.55, o.y - o.s * 0.38, o.s * 0.13);
    circle(ctx, o.x + o.s * 0.55, o.y - o.s * 0.38, o.s * 0.13);
    ctx.fillStyle = hsl(260, 30, 22);
    ellipse(ctx, o.x, o.y, o.s * 0.15, o.s * 0.72);
    strokeLine(ctx, o.x, o.y - o.s * 0.66, o.x - o.s * 0.4, o.y - o.s * 1.05, o.s * 0.06, hsl(260, 30, 22));
    strokeLine(ctx, o.x, o.y - o.s * 0.66, o.x + o.s * 0.4, o.y - o.s * 1.05, o.s * 0.06, hsl(260, 30, 22));
  },

  bird(ctx, o, c) {
    const f = o.flip ? -1 : 1;
    ctx.fillStyle = c.main;
    ellipse(ctx, o.x, o.y + o.s * 0.12, o.s * 0.78, o.s * 0.58, -0.15 * f);
    circle(ctx, o.x + f * o.s * 0.62, o.y - o.s * 0.42, o.s * 0.42);
    ctx.fillStyle = c.accent;
    ellipse(ctx, o.x - f * o.s * 0.08, o.y + o.s * 0.08, o.s * 0.48, o.s * 0.3, -0.45 * f);
    poly(ctx, [
      [o.x - f * o.s * 0.72, o.y + o.s * 0.05],
      [o.x - f * o.s * 1.18, o.y - o.s * 0.28],
      [o.x - f * o.s * 1.05, o.y + o.s * 0.38],
    ]);
    ctx.fillStyle = hsl(38, 95, 55);
    poly(ctx, [
      [o.x + f * o.s * 0.98, o.y - o.s * 0.5],
      [o.x + f * o.s * 1.32, o.y - o.s * 0.36],
      [o.x + f * o.s * 0.98, o.y - o.s * 0.24],
    ]);
    ctx.fillStyle = "#1c2438";
    circle(ctx, o.x + f * o.s * 0.72, o.y - o.s * 0.52, o.s * 0.09);
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ellipse(ctx, o.x + f * o.s * 0.25, o.y + o.s * 0.38, o.s * 0.42, o.s * 0.26, -0.1 * f);
  },

  cloud(ctx, o, c) {
    ctx.fillStyle = c.light;
    circle(ctx, o.x - o.s * 0.5, o.y + o.s * 0.18, o.s * 0.48);
    circle(ctx, o.x + o.s * 0.5, o.y + o.s * 0.18, o.s * 0.48);
    circle(ctx, o.x, o.y - o.s * 0.18, o.s * 0.62);
    rr(ctx, o.x - o.s * 0.95, o.y + o.s * 0.05, o.s * 1.9, o.s * 0.55, o.s * 0.27);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ellipse(ctx, o.x - o.s * 0.2, o.y - o.s * 0.32, o.s * 0.4, o.s * 0.2, -0.2);
  },

  sun(ctx, o, c) {
    ctx.strokeStyle = c.main;
    ctx.lineWidth = o.s * 0.16;
    ctx.lineCap = "round";
    for (let i = 0; i < o.n; i++) {
      const a = (i / o.n) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(o.x + Math.cos(a) * o.s * 0.72, o.y + Math.sin(a) * o.s * 0.72);
      ctx.lineTo(o.x + Math.cos(a) * o.s * 1.08, o.y + Math.sin(a) * o.s * 1.08);
      ctx.stroke();
    }
    ctx.fillStyle = hsl(46, 96, 58);
    circle(ctx, o.x, o.y, o.s * 0.66);
    ctx.fillStyle = hsl(38, 95, 48);
    circle(ctx, o.x - o.s * 0.22, o.y - o.s * 0.1, o.s * 0.08);
    circle(ctx, o.x + o.s * 0.22, o.y - o.s * 0.1, o.s * 0.08);
    ctx.strokeStyle = hsl(38, 95, 42);
    ctx.lineWidth = o.s * 0.07;
    ctx.beginPath();
    ctx.arc(o.x, o.y + o.s * 0.08, o.s * 0.3, 0.25, Math.PI - 0.25);
    ctx.stroke();
  },

  moon(ctx, o, c) {
    ctx.fillStyle = c.main;
    circle(ctx, o.x, o.y, o.s * 0.88);
    ctx.fillStyle = c.cutout;
    circle(ctx, o.x + o.s * 0.42, o.y - o.s * 0.3, o.s * 0.74);
    ctx.fillStyle = c.light;
    circle(ctx, o.x - o.s * 0.42, o.y + o.s * 0.35, o.s * 0.12);
    circle(ctx, o.x - o.s * 0.55, o.y - o.s * 0.18, o.s * 0.09);
  },

  planet(ctx, o, c) {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(-0.32);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = o.s * 0.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, o.s * 1.25, o.s * 0.38, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = c.main;
    circle(ctx, o.x, o.y, o.s * 0.78);
    ctx.save();
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.s * 0.78, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = c.light;
    for (let i = 0; i < o.n; i++) {
      const yy = o.y - o.s * 0.55 + i * o.s * 0.3;
      ctx.fillRect(o.x - o.s, yy, o.s * 2, o.s * 0.14);
    }
    ctx.restore();
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(-0.32);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = o.s * 0.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, o.s * 1.25, o.s * 0.38, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  },

  rocket(ctx, o, c) {
    const f = o.flip ? -1 : 1;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(f * 0.5);
    ctx.fillStyle = c.accent;
    poly(ctx, [[-o.s * 0.34, o.s * 0.25], [-o.s * 0.78, o.s * 0.85], [-o.s * 0.2, o.s * 0.8]]);
    poly(ctx, [[o.s * 0.34, o.s * 0.25], [o.s * 0.78, o.s * 0.85], [o.s * 0.2, o.s * 0.8]]);
    ctx.fillStyle = hsl(210, 25, 92);
    ctx.beginPath();
    ctx.moveTo(0, -o.s * 1.1);
    ctx.bezierCurveTo(o.s * 0.55, -o.s * 0.5, o.s * 0.45, o.s * 0.45, o.s * 0.34, o.s * 0.82);
    ctx.lineTo(-o.s * 0.34, o.s * 0.82);
    ctx.bezierCurveTo(-o.s * 0.45, o.s * 0.45, -o.s * 0.55, -o.s * 0.5, 0, -o.s * 1.1);
    ctx.fill();
    ctx.fillStyle = c.main;
    ctx.beginPath();
    ctx.moveTo(0, -o.s * 1.1);
    ctx.bezierCurveTo(o.s * 0.34, -o.s * 0.72, o.s * 0.42, -o.s * 0.45, o.s * 0.44, -o.s * 0.3);
    ctx.lineTo(-o.s * 0.44, -o.s * 0.3);
    ctx.bezierCurveTo(-o.s * 0.42, -o.s * 0.45, -o.s * 0.34, -o.s * 0.72, 0, -o.s * 1.1);
    ctx.fill();
    ctx.fillStyle = hsl(200, 85, 62);
    circle(ctx, 0, o.s * 0.12, o.s * 0.27);
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = o.s * 0.08;
    ctx.beginPath();
    ctx.arc(0, o.s * 0.12, o.s * 0.27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = hsl(32, 96, 55);
    poly(ctx, [[-o.s * 0.2, o.s * 0.82], [o.s * 0.2, o.s * 0.82], [0, o.s * 1.25]]);
    ctx.fillStyle = hsl(48, 98, 62);
    poly(ctx, [[-o.s * 0.11, o.s * 0.82], [o.s * 0.11, o.s * 0.82], [0, o.s * 1.08]]);
    ctx.restore();
  },

  satellite(ctx, o, c) {
    const f = o.flip ? -1 : 1;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(f * -0.4);
    ctx.fillStyle = hsl(222, 65, 48);
    rr(ctx, -o.s * 1.25, -o.s * 0.34, o.s * 0.78, o.s * 0.68, o.s * 0.07);
    rr(ctx, o.s * 0.47, -o.s * 0.34, o.s * 0.78, o.s * 0.68, o.s * 0.07);
    ctx.strokeStyle = hsl(222, 70, 72);
    ctx.lineWidth = o.s * 0.05;
    for (const sx of [-1, 1]) {
      for (let i = 1; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(sx * (o.s * 0.47 + (i * o.s * 0.78) / 3), -o.s * 0.34);
        ctx.lineTo(sx * (o.s * 0.47 + (i * o.s * 0.78) / 3), o.s * 0.34);
        ctx.stroke();
      }
    }
    ctx.fillStyle = c.main;
    rr(ctx, -o.s * 0.42, -o.s * 0.55, o.s * 0.84, o.s * 1.1, o.s * 0.16);
    ctx.fillStyle = c.light;
    circle(ctx, 0, -o.s * 0.18, o.s * 0.2);
    ctx.fillStyle = c.accent;
    rr(ctx, -o.s * 0.42, o.s * 0.18, o.s * 0.84, o.s * 0.2, o.s * 0.06);
    strokeLine(ctx, 0, -o.s * 0.55, 0, -o.s * 0.95, o.s * 0.07, hsl(220, 20, 80));
    ctx.fillStyle = hsl(4, 85, 55);
    circle(ctx, 0, -o.s * 1.0, o.s * 0.12);
    ctx.restore();
  },

  robot(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = c.dark;
    rr(ctx, o.x - o.s * 0.95, o.y - o.s * 0.05, o.s * 0.3, o.s * 0.72, o.s * 0.14);
    rr(ctx, o.x + o.s * 0.65, o.y - o.s * 0.05, o.s * 0.3, o.s * 0.72, o.s * 0.14);
    ctx.fillStyle = c.main;
    rr(ctx, o.x - o.s * 0.62, o.y - o.s * 0.02, o.s * 1.24, o.s * 0.95, o.s * 0.18);
    ctx.fillStyle = c.light;
    rr(ctx, o.x - o.s * 0.4, o.y + o.s * 0.16, o.s * 0.8, o.s * 0.5, o.s * 0.1);
    ctx.fillStyle = hsl(4, 85, 55);
    circle(ctx, o.x - o.s * 0.18, o.y + o.s * 0.32, o.s * 0.1);
    ctx.fillStyle = hsl(140, 70, 45);
    circle(ctx, o.x + o.s * 0.18, o.y + o.s * 0.32, o.s * 0.1);
    ctx.fillStyle = c.main;
    rr(ctx, o.x - o.s * 0.58, o.y - o.s * 0.92, o.s * 1.16, o.s * 0.88, o.s * 0.22);
    ctx.fillStyle = hsl(222, 45, 16);
    rr(ctx, o.x - o.s * 0.44, o.y - o.s * 0.76, o.s * 0.88, o.s * 0.52, o.s * 0.16);
    ctx.fillStyle = hsl(190, 95, 65);
    circle(ctx, o.x - o.s * 0.2, o.y - o.s * 0.52, o.s * 0.11);
    circle(ctx, o.x + o.s * 0.2, o.y - o.s * 0.52, o.s * 0.11);
    ctx.strokeStyle = hsl(190, 95, 65);
    ctx.lineWidth = o.s * 0.06;
    ctx.beginPath();
    ctx.arc(o.x, o.y - o.s * 0.44, o.s * 0.18, 0.3, Math.PI - 0.3);
    ctx.stroke();
    strokeLine(ctx, o.x, o.y - o.s * 0.92, o.x, o.y - o.s * 1.2, o.s * 0.07, c.dark);
    ctx.fillStyle = c.accent;
    circle(ctx, o.x, o.y - o.s * 1.28, o.s * 0.14);
  },

  gear(ctx, o, c) {
    ctx.fillStyle = c.main;
    for (let i = 0; i < o.n; i++) {
      const a = (i / o.n) * Math.PI * 2;
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(a);
      rr(ctx, -o.s * 0.17, -o.s * 1.02, o.s * 0.34, o.s * 0.42, o.s * 0.08);
      ctx.restore();
    }
    circle(ctx, o.x, o.y, o.s * 0.78);
    ctx.fillStyle = c.cutout;
    circle(ctx, o.x, o.y, o.s * 0.36);
    ctx.fillStyle = c.dark;
    circle(ctx, o.x, o.y, o.s * 0.2);
  },

  house(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = c.light;
    rr(ctx, o.x - o.s * 0.72, o.y - o.s * 0.05, o.s * 1.44, o.s * 0.98, o.s * 0.06);
    ctx.fillStyle = c.main;
    poly(ctx, [
      [o.x - o.s * 0.95, o.y - o.s * 0.02],
      [o.x, o.y - o.s * 0.95],
      [o.x + o.s * 0.95, o.y - o.s * 0.02],
    ]);
    ctx.fillStyle = c.dark;
    rr(ctx, o.x + o.s * 0.38, o.y - o.s * 0.78, o.s * 0.26, o.s * 0.5, o.s * 0.04);
    ctx.fillStyle = hsl(26, 50, 34);
    rr(ctx, o.x - o.s * 0.2, o.y + o.s * 0.3, o.s * 0.4, o.s * 0.63, o.s * 0.16);
    ctx.fillStyle = hsl(48, 95, 60);
    circle(ctx, o.x + o.s * 0.1, o.y + o.s * 0.62, o.s * 0.055);
    ctx.fillStyle = hsl(200, 85, 72);
    rr(ctx, o.x - o.s * 0.58, o.y + o.s * 0.18, o.s * 0.34, o.s * 0.34, o.s * 0.05);
    rr(ctx, o.x + o.s * 0.26, o.y + o.s * 0.18, o.s * 0.34, o.s * 0.34, o.s * 0.05);
  },

  building(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = c.main;
    rr(ctx, o.x - o.s * 0.62, o.y - o.s * 1.05, o.s * 1.24, o.s * 2.0, o.s * 0.07);
    ctx.fillStyle = c.dark;
    rr(ctx, o.x - o.s * 0.72, o.y - o.s * 1.18, o.s * 1.44, o.s * 0.2, o.s * 0.06);
    // countable window rows
    for (let row = 0; row < o.n; row++) {
      for (let col = 0; col < 3; col++) {
        const lit = (row * 3 + col + Math.round(o.hue)) % 3 !== 0;
        ctx.fillStyle = lit ? hsl(48, 95, 66) : hsl(222, 40, 30);
        rr(
          ctx,
          o.x - o.s * 0.44 + col * o.s * 0.34,
          o.y - o.s * 0.82 + row * o.s * 0.34,
          o.s * 0.22,
          o.s * 0.24,
          o.s * 0.03
        );
      }
    }
    ctx.fillStyle = c.dark;
    rr(ctx, o.x - o.s * 0.18, o.y + o.s * 0.55, o.s * 0.36, o.s * 0.4, o.s * 0.05);
  },

  car(ctx, o, c) {
    shadow(ctx, o);
    const f = o.flip ? -1 : 1;
    ctx.fillStyle = c.main;
    rr(ctx, o.x - o.s * 1.05, o.y - o.s * 0.08, o.s * 2.1, o.s * 0.62, o.s * 0.24);
    ctx.beginPath();
    ctx.moveTo(o.x - o.s * 0.62, o.y - o.s * 0.05);
    ctx.lineTo(o.x - o.s * 0.34, o.y - o.s * 0.62);
    ctx.lineTo(o.x + o.s * 0.38, o.y - o.s * 0.62);
    ctx.lineTo(o.x + o.s * 0.72, o.y - o.s * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = hsl(200, 85, 76);
    rr(ctx, o.x - o.s * 0.42, o.y - o.s * 0.54, o.s * 0.42, o.s * 0.4, o.s * 0.07);
    rr(ctx, o.x + o.s * 0.08, o.y - o.s * 0.54, o.s * 0.42, o.s * 0.4, o.s * 0.07);
    ctx.fillStyle = hsl(48, 95, 62);
    circle(ctx, o.x + f * o.s * 0.98, o.y + o.s * 0.18, o.s * 0.11);
    for (const wx of [-0.62, 0.62]) {
      ctx.fillStyle = hsl(222, 25, 16);
      circle(ctx, o.x + wx * o.s, o.y + o.s * 0.52, o.s * 0.27);
      ctx.fillStyle = hsl(220, 15, 78);
      circle(ctx, o.x + wx * o.s, o.y + o.s * 0.52, o.s * 0.13);
    }
  },

  lamp(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = hsl(48, 95, 66, 0.35);
    circle(ctx, o.x, o.y - o.s * 0.55, o.s * 0.78);
    strokeLine(ctx, o.x, o.y - o.s * 0.25, o.x, o.y + o.s * 0.82, o.s * 0.11, c.dark);
    ctx.fillStyle = c.dark;
    ellipse(ctx, o.x, o.y + o.s * 0.88, o.s * 0.42, o.s * 0.13);
    ctx.fillStyle = c.main;
    poly(ctx, [
      [o.x - o.s * 0.34, o.y - o.s * 0.95],
      [o.x + o.s * 0.34, o.y - o.s * 0.95],
      [o.x + o.s * 0.62, o.y - o.s * 0.22],
      [o.x - o.s * 0.62, o.y - o.s * 0.22],
    ]);
    ctx.fillStyle = hsl(48, 98, 74);
    ellipse(ctx, o.x, o.y - o.s * 0.24, o.s * 0.5, o.s * 0.12);
  },

  chair(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = c.main;
    rr(ctx, o.x - o.s * 0.58, o.y - o.s * 0.95, o.s * 1.16, o.s * 0.95, o.s * 0.2);
    applyPattern(ctx, o, o.s * 0.62);
    ctx.fillStyle = c.dark;
    rr(ctx, o.x - o.s * 0.68, o.y - o.s * 0.08, o.s * 1.36, o.s * 0.34, o.s * 0.14);
    ctx.fillStyle = hsl(26, 45, 30);
    rr(ctx, o.x - o.s * 0.58, o.y + o.s * 0.26, o.s * 0.16, o.s * 0.66, o.s * 0.05);
    rr(ctx, o.x + o.s * 0.42, o.y + o.s * 0.26, o.s * 0.16, o.s * 0.66, o.s * 0.05);
    ctx.fillStyle = c.light;
    rr(ctx, o.x - o.s * 0.42, o.y - o.s * 0.78, o.s * 0.84, o.s * 0.6, o.s * 0.16);
  },

  clock(ctx, o, c) {
    ctx.fillStyle = c.main;
    circle(ctx, o.x, o.y, o.s * 0.95);
    ctx.fillStyle = hsl(45, 60, 96);
    circle(ctx, o.x, o.y, o.s * 0.8);
    ctx.fillStyle = hsl(222, 30, 28);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      circle(ctx, o.x + Math.cos(a) * o.s * 0.66, o.y + Math.sin(a) * o.s * 0.66, o.s * (i % 3 === 0 ? 0.07 : 0.04));
    }
    // hand positions derive from hue so a color change also moves the time
    const hourA = ((o.hue % 12) / 12) * Math.PI * 2 - Math.PI / 2;
    const minA = (((o.hue * 7) % 60) / 60) * Math.PI * 2 - Math.PI / 2;
    strokeLine(ctx, o.x, o.y, o.x + Math.cos(hourA) * o.s * 0.42, o.y + Math.sin(hourA) * o.s * 0.42, o.s * 0.11, hsl(222, 30, 22));
    strokeLine(ctx, o.x, o.y, o.x + Math.cos(minA) * o.s * 0.62, o.y + Math.sin(minA) * o.s * 0.62, o.s * 0.07, hsl(222, 30, 22));
    ctx.fillStyle = c.accent;
    circle(ctx, o.x, o.y, o.s * 0.1);
  },

  picture(ctx, o, c) {
    ctx.fillStyle = hsl(28, 48, 34);
    rr(ctx, o.x - o.s * 0.95, o.y - o.s * 0.78, o.s * 1.9, o.s * 1.56, o.s * 0.08);
    ctx.fillStyle = hsl(202, 75, 80);
    rr(ctx, o.x - o.s * 0.8, o.y - o.s * 0.63, o.s * 1.6, o.s * 1.26, o.s * 0.04);
    ctx.fillStyle = hsl(48, 96, 60);
    circle(ctx, o.x + o.s * 0.42, o.y - o.s * 0.32, o.s * 0.2);
    ctx.fillStyle = c.main;
    poly(ctx, [
      [o.x - o.s * 0.8, o.y + o.s * 0.63],
      [o.x - o.s * 0.25, o.y - o.s * 0.12],
      [o.x + o.s * 0.18, o.y + o.s * 0.63],
    ]);
    ctx.fillStyle = c.accent;
    poly(ctx, [
      [o.x - o.s * 0.05, o.y + o.s * 0.63],
      [o.x + o.s * 0.42, o.y + o.s * 0.02],
      [o.x + o.s * 0.8, o.y + o.s * 0.63],
    ]);
  },

  book(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = c.dark;
    rr(ctx, o.x - o.s * 0.62, o.y - o.s * 0.85, o.s * 1.3, o.s * 1.72, o.s * 0.1);
    ctx.fillStyle = c.main;
    rr(ctx, o.x - o.s * 0.55, o.y - o.s * 0.85, o.s * 1.16, o.s * 1.72, o.s * 0.09);
    applyPattern(ctx, o, o.s * 0.72);
    ctx.fillStyle = hsl(45, 55, 94);
    rr(ctx, o.x - o.s * 0.34, o.y - o.s * 0.58, o.s * 0.78, o.s * 0.52, o.s * 0.05);
    ctx.fillStyle = c.accent;
    circle(ctx, o.x + o.s * 0.05, o.y - o.s * 0.32, o.s * 0.16);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    rr(ctx, o.x - o.s * 0.34, o.y + o.s * 0.18, o.s * 0.78, o.s * 0.1, o.s * 0.05);
    rr(ctx, o.x - o.s * 0.34, o.y + o.s * 0.42, o.s * 0.6, o.s * 0.1, o.s * 0.05);
  },

  mug(ctx, o, c) {
    shadow(ctx, o);
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = o.s * 0.17;
    ctx.beginPath();
    ctx.arc(o.x + o.s * 0.66, o.y + o.s * 0.05, o.s * 0.36, -1.15, 1.15);
    ctx.stroke();
    ctx.fillStyle = c.main;
    rr(ctx, o.x - o.s * 0.62, o.y - o.s * 0.68, o.s * 1.24, o.s * 1.42, o.s * 0.16);
    applyPattern(ctx, o, o.s * 0.7);
    ctx.fillStyle = hsl(26, 55, 30);
    ellipse(ctx, o.x, o.y - o.s * 0.66, o.s * 0.55, o.s * 0.15);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ellipse(ctx, o.x - o.s * 0.18, o.y - o.s * 0.68, o.s * 0.2, o.s * 0.06);
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = o.s * 0.08;
    for (const dx of [-0.22, 0.18]) {
      ctx.beginPath();
      ctx.moveTo(o.x + dx * o.s, o.y - o.s * 0.95);
      ctx.bezierCurveTo(
        o.x + (dx - 0.14) * o.s, o.y - o.s * 1.12,
        o.x + (dx + 0.14) * o.s, o.y - o.s * 1.24,
        o.x + dx * o.s, o.y - o.s * 1.42
      );
      ctx.stroke();
    }
  },

  bottle(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = c.main;
    ctx.beginPath();
    ctx.moveTo(o.x - o.s * 0.2, o.y - o.s * 0.95);
    ctx.lineTo(o.x + o.s * 0.2, o.y - o.s * 0.95);
    ctx.bezierCurveTo(o.x + o.s * 0.22, o.y - o.s * 0.45, o.x + o.s * 0.58, o.y - o.s * 0.3, o.x + o.s * 0.58, o.y + o.s * 0.1);
    ctx.lineTo(o.x + o.s * 0.58, o.y + o.s * 0.82);
    ctx.quadraticCurveTo(o.x + o.s * 0.58, o.y + o.s * 0.95, o.x + o.s * 0.42, o.y + o.s * 0.95);
    ctx.lineTo(o.x - o.s * 0.42, o.y + o.s * 0.95);
    ctx.quadraticCurveTo(o.x - o.s * 0.58, o.y + o.s * 0.95, o.x - o.s * 0.58, o.y + o.s * 0.82);
    ctx.lineTo(o.x - o.s * 0.58, o.y + o.s * 0.1);
    ctx.bezierCurveTo(o.x - o.s * 0.58, o.y - o.s * 0.3, o.x - o.s * 0.22, o.y - o.s * 0.45, o.x - o.s * 0.2, o.y - o.s * 0.95);
    ctx.fill();
    ctx.fillStyle = c.accent;
    rr(ctx, o.x - o.s * 0.24, o.y - o.s * 1.14, o.s * 0.48, o.s * 0.24, o.s * 0.06);
    ctx.fillStyle = hsl(45, 60, 95);
    rr(ctx, o.x - o.s * 0.58, o.y + o.s * 0.08, o.s * 1.16, o.s * 0.52, o.s * 0.04);
    ctx.fillStyle = c.dark;
    circle(ctx, o.x, o.y + o.s * 0.34, o.s * 0.17);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    rr(ctx, o.x - o.s * 0.42, o.y - o.s * 0.15, o.s * 0.15, o.s * 0.95, o.s * 0.07);
  },

  plant(ctx, o, c) {
    shadow(ctx, o);
    ctx.strokeStyle = hsl(130, 45, 34);
    ctx.lineWidth = o.s * 0.09;
    for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(o.x, o.y + o.s * 0.35);
      ctx.quadraticCurveTo(
        o.x + Math.sin(a) * o.s * 0.7,
        o.y - o.s * 0.25,
        o.x + Math.sin(a) * o.s * 1.05,
        o.y - o.s * 0.85 + Math.abs(a) * o.s * 0.35
      );
      ctx.stroke();
      ctx.fillStyle = hsl(130 + a * 18, 58, 42);
      ellipse(
        ctx,
        o.x + Math.sin(a) * o.s * 1.05,
        o.y - o.s * 0.85 + Math.abs(a) * o.s * 0.35,
        o.s * 0.3,
        o.s * 0.17,
        a
      );
    }
    ctx.fillStyle = c.main;
    poly(ctx, [
      [o.x - o.s * 0.55, o.y + o.s * 0.28],
      [o.x + o.s * 0.55, o.y + o.s * 0.28],
      [o.x + o.s * 0.42, o.y + o.s * 0.95],
      [o.x - o.s * 0.42, o.y + o.s * 0.95],
    ]);
    ctx.fillStyle = c.dark;
    rr(ctx, o.x - o.s * 0.62, o.y + o.s * 0.18, o.s * 1.24, o.s * 0.24, o.s * 0.08);
  },

  tv(ctx, o, c) {
    shadow(ctx, o);
    strokeLine(ctx, o.x - o.s * 0.1, o.y - o.s * 0.72, o.x - o.s * 0.62, o.y - o.s * 1.18, o.s * 0.07, hsl(222, 20, 40));
    strokeLine(ctx, o.x + o.s * 0.1, o.y - o.s * 0.72, o.x + o.s * 0.62, o.y - o.s * 1.18, o.s * 0.07, hsl(222, 20, 40));
    ctx.fillStyle = hsl(222, 28, 20);
    rr(ctx, o.x - o.s * 1.05, o.y - o.s * 0.75, o.s * 2.1, o.s * 1.35, o.s * 0.14);
    ctx.fillStyle = c.main;
    rr(ctx, o.x - o.s * 0.92, o.y - o.s * 0.62, o.s * 1.84, o.s * 1.09, o.s * 0.08);
    ctx.fillStyle = hsl(48, 96, 62);
    circle(ctx, o.x + o.s * 0.5, o.y - o.s * 0.34, o.s * 0.17);
    ctx.fillStyle = c.accent;
    poly(ctx, [
      [o.x - o.s * 0.92, o.y + o.s * 0.47],
      [o.x - o.s * 0.3, o.y - o.s * 0.18],
      [o.x + o.s * 0.25, o.y + o.s * 0.47],
    ]);
    ctx.fillStyle = hsl(222, 28, 20);
    rr(ctx, o.x - o.s * 0.14, o.y + o.s * 0.6, o.s * 0.28, o.s * 0.3, o.s * 0.05);
    rr(ctx, o.x - o.s * 0.55, o.y + o.s * 0.88, o.s * 1.1, o.s * 0.14, o.s * 0.06);
  },

  sofa(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = c.dark;
    rr(ctx, o.x - o.s * 1.12, o.y - o.s * 0.55, o.s * 2.24, o.s * 0.95, o.s * 0.3);
    ctx.fillStyle = c.main;
    rr(ctx, o.x - o.s * 0.92, o.y - o.s * 0.42, o.s * 0.86, o.s * 0.78, o.s * 0.2);
    rr(ctx, o.x + o.s * 0.06, o.y - o.s * 0.42, o.s * 0.86, o.s * 0.78, o.s * 0.2);
    applyPattern(ctx, o, o.s * 0.85);
    ctx.fillStyle = c.dark;
    rr(ctx, o.x - o.s * 1.2, o.y - o.s * 0.18, o.s * 0.42, o.s * 0.85, o.s * 0.18);
    rr(ctx, o.x + o.s * 0.78, o.y - o.s * 0.18, o.s * 0.42, o.s * 0.85, o.s * 0.18);
    ctx.fillStyle = c.accent;
    rr(ctx, o.x - o.s * 0.34, o.y - o.s * 0.3, o.s * 0.62, o.s * 0.62, o.s * 0.16);
    ctx.fillStyle = hsl(26, 45, 28);
    rr(ctx, o.x - o.s * 0.95, o.y + o.s * 0.62, o.s * 0.16, o.s * 0.3, o.s * 0.05);
    rr(ctx, o.x + o.s * 0.79, o.y + o.s * 0.62, o.s * 0.16, o.s * 0.3, o.s * 0.05);
  },

  table(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = hsl(26, 45, 30);
    rr(ctx, o.x - o.s * 0.92, o.y + o.s * 0.12, o.s * 0.18, o.s * 0.82, o.s * 0.05);
    rr(ctx, o.x + o.s * 0.74, o.y + o.s * 0.12, o.s * 0.18, o.s * 0.82, o.s * 0.05);
    ctx.fillStyle = c.main;
    rr(ctx, o.x - o.s * 1.12, o.y - o.s * 0.14, o.s * 2.24, o.s * 0.3, o.s * 0.12);
    ctx.fillStyle = c.light;
    rr(ctx, o.x - o.s * 1.12, o.y - o.s * 0.14, o.s * 2.24, o.s * 0.13, o.s * 0.06);
    // a little vase with a flower sits on top
    ctx.fillStyle = c.accent;
    poly(ctx, [
      [o.x - o.s * 0.16, o.y - o.s * 0.14],
      [o.x + o.s * 0.16, o.y - o.s * 0.14],
      [o.x + o.s * 0.1, o.y - o.s * 0.52],
      [o.x - o.s * 0.1, o.y - o.s * 0.52],
    ]);
    strokeLine(ctx, o.x, o.y - o.s * 0.5, o.x, o.y - o.s * 0.78, o.s * 0.06, hsl(130, 50, 36));
    ctx.fillStyle = hsl(340, 80, 64);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      circle(ctx, o.x + Math.cos(a) * o.s * 0.17, o.y - o.s * 0.88 + Math.sin(a) * o.s * 0.17, o.s * 0.13);
    }
    ctx.fillStyle = hsl(48, 96, 58);
    circle(ctx, o.x, o.y - o.s * 0.88, o.s * 0.11);
  },

  cushion(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = c.main;
    rr(ctx, o.x - o.s * 0.85, o.y - o.s * 0.85, o.s * 1.7, o.s * 1.7, o.s * 0.42);
    applyPattern(ctx, o, o.s * 0.95);
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = o.s * 0.07;
    ctx.beginPath();
    ctx.roundRect(o.x - o.s * 0.85, o.y - o.s * 0.85, o.s * 1.7, o.s * 1.7, o.s * 0.42);
    ctx.stroke();
    ctx.fillStyle = c.dark;
    circle(ctx, o.x, o.y, o.s * 0.13);
  },

  gift(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = c.main;
    rr(ctx, o.x - o.s * 0.78, o.y - o.s * 0.35, o.s * 1.56, o.s * 1.25, o.s * 0.08);
    applyPattern(ctx, o, o.s * 0.8);
    ctx.fillStyle = c.dark;
    rr(ctx, o.x - o.s * 0.88, o.y - o.s * 0.62, o.s * 1.76, o.s * 0.34, o.s * 0.08);
    ctx.fillStyle = c.accent;
    rr(ctx, o.x - o.s * 0.13, o.y - o.s * 0.62, o.s * 0.26, o.s * 1.52, o.s * 0.04);
    ellipse(ctx, o.x - o.s * 0.3, o.y - o.s * 0.82, o.s * 0.32, o.s * 0.18, -0.55);
    ellipse(ctx, o.x + o.s * 0.3, o.y - o.s * 0.82, o.s * 0.32, o.s * 0.18, 0.55);
  },

  balloon(ctx, o, c) {
    ctx.strokeStyle = "rgba(40,48,80,0.65)";
    ctx.lineWidth = Math.max(1.6, o.s * 0.045);
    ctx.beginPath();
    ctx.moveTo(o.x, o.y + o.s * 0.78);
    ctx.bezierCurveTo(o.x - o.s * 0.3, o.y + o.s * 1.05, o.x + o.s * 0.3, o.y + o.s * 1.25, o.x, o.y + o.s * 1.5);
    ctx.stroke();
    ctx.fillStyle = c.main;
    ellipse(ctx, o.x, o.y - o.s * 0.12, o.s * 0.78, o.s * 0.92);
    applyPattern(ctx, o, o.s * 0.82);
    ctx.fillStyle = c.dark;
    poly(ctx, [
      [o.x - o.s * 0.13, o.y + o.s * 0.78],
      [o.x + o.s * 0.13, o.y + o.s * 0.78],
      [o.x, o.y + o.s * 0.98],
    ]);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ellipse(ctx, o.x - o.s * 0.3, o.y - o.s * 0.45, o.s * 0.2, o.s * 0.34, -0.35);
  },

  kite(ctx, o, c) {
    const f = o.flip ? -1 : 1;
    ctx.strokeStyle = "rgba(40,48,80,0.6)";
    ctx.lineWidth = Math.max(1.6, o.s * 0.045);
    ctx.beginPath();
    ctx.moveTo(o.x, o.y + o.s * 0.95);
    ctx.bezierCurveTo(o.x - f * o.s * 0.5, o.y + o.s * 1.3, o.x + f * o.s * 0.4, o.y + o.s * 1.55, o.x - f * o.s * 0.2, o.y + o.s * 1.85);
    ctx.stroke();
    ctx.fillStyle = c.accent;
    for (let i = 0; i < 3; i++) {
      const t = i / 2;
      const bx = o.x + f * Math.sin(t * 2.4) * o.s * 0.34;
      const by = o.y + o.s * (1.12 + t * 0.55);
      poly(ctx, [[bx - o.s * 0.16, by], [bx + o.s * 0.16, by], [bx, by + o.s * 0.2]]);
    }
    ctx.fillStyle = c.main;
    poly(ctx, [[o.x, o.y - o.s * 1.05], [o.x + o.s * 0.72, o.y], [o.x, o.y + o.s * 0.95], [o.x - o.s * 0.72, o.y]]);
    applyPattern(ctx, o, o.s * 0.72);
    ctx.fillStyle = c.accent;
    poly(ctx, [[o.x, o.y - o.s * 1.05], [o.x + o.s * 0.72, o.y], [o.x, o.y]]);
    ctx.fillStyle = c.light;
    poly(ctx, [[o.x, o.y + o.s * 0.95], [o.x - o.s * 0.72, o.y], [o.x, o.y]]);
  },

  fish(ctx, o, c) {
    const f = o.flip ? -1 : 1;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(f, 1);
    ctx.fillStyle = c.accent;
    poly(ctx, [[-o.s * 0.62, 0], [-o.s * 1.12, -o.s * 0.52], [-o.s * 1.12, o.s * 0.52]]);
    ctx.fillStyle = c.main;
    ellipse(ctx, 0, 0, o.s * 0.92, o.s * 0.58);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, o.s * 0.92, o.s * 0.58, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = c.light;
    for (let i = 0; i < o.n; i++) {
      const xx = -o.s * 0.55 + i * o.s * 0.34;
      ctx.fillRect(xx, -o.s * 0.6, o.s * 0.16, o.s * 1.2);
    }
    ctx.restore();
    ctx.fillStyle = c.accent;
    ellipse(ctx, -o.s * 0.05, -o.s * 0.52, o.s * 0.34, o.s * 0.18, -0.4);
    ctx.fillStyle = "#ffffff";
    circle(ctx, o.s * 0.52, -o.s * 0.14, o.s * 0.16);
    ctx.fillStyle = "#1c2438";
    circle(ctx, o.s * 0.56, -o.s * 0.14, o.s * 0.085);
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = o.s * 0.06;
    ctx.beginPath();
    ctx.arc(o.s * 0.72, o.s * 0.14, o.s * 0.14, 0.4, 2.2);
    ctx.stroke();
    ctx.restore();
  },

  shell(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = c.main;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y + o.s * 0.85);
    ctx.bezierCurveTo(o.x - o.s * 1.05, o.y + o.s * 0.55, o.x - o.s * 0.95, o.y - o.s * 0.75, o.x, o.y - o.s * 0.9);
    ctx.bezierCurveTo(o.x + o.s * 0.95, o.y - o.s * 0.75, o.x + o.s * 1.05, o.y + o.s * 0.55, o.x, o.y + o.s * 0.85);
    ctx.fill();
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = o.s * 0.07;
    for (const t of [-0.75, -0.38, 0, 0.38, 0.75]) {
      ctx.beginPath();
      ctx.moveTo(o.x, o.y + o.s * 0.82);
      ctx.quadraticCurveTo(o.x + t * o.s * 0.7, o.y - o.s * 0.1, o.x + t * o.s * 1.02, o.y - o.s * 0.62 + Math.abs(t) * o.s * 0.35);
      ctx.stroke();
    }
    ctx.fillStyle = c.light;
    ellipse(ctx, o.x, o.y + o.s * 0.82, o.s * 0.3, o.s * 0.16);
  },

  boat(ctx, o, c) {
    const f = o.flip ? -1 : 1;
    ctx.strokeStyle = hsl(26, 45, 32);
    ctx.lineWidth = o.s * 0.09;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y + o.s * 0.35);
    ctx.lineTo(o.x, o.y - o.s * 1.05);
    ctx.stroke();
    ctx.fillStyle = hsl(45, 60, 96);
    poly(ctx, [
      [o.x + f * o.s * 0.08, o.y - o.s * 1.02],
      [o.x + f * o.s * 0.08, o.y + o.s * 0.22],
      [o.x + f * o.s * 0.78, o.y + o.s * 0.22],
    ]);
    ctx.fillStyle = c.accent;
    poly(ctx, [
      [o.x - f * o.s * 0.08, o.y - o.s * 0.82],
      [o.x - f * o.s * 0.08, o.y + o.s * 0.22],
      [o.x - f * o.s * 0.6, o.y + o.s * 0.22],
    ]);
    ctx.fillStyle = c.main;
    poly(ctx, [
      [o.x - o.s * 1.05, o.y + o.s * 0.32],
      [o.x + o.s * 1.05, o.y + o.s * 0.32],
      [o.x + o.s * 0.72, o.y + o.s * 0.88],
      [o.x - o.s * 0.72, o.y + o.s * 0.88],
    ]);
    ctx.fillStyle = c.dark;
    rr(ctx, o.x - o.s * 1.05, o.y + o.s * 0.32, o.s * 2.1, o.s * 0.18, o.s * 0.06);
    ctx.fillStyle = hsl(4, 85, 55);
    poly(ctx, [
      [o.x, o.y - o.s * 1.05],
      [o.x + f * o.s * 0.42, o.y - o.s * 0.94],
      [o.x, o.y - o.s * 0.82],
    ]);
  },

  umbrella(ctx, o, c) {
    shadow(ctx, o);
    strokeLine(ctx, o.x, o.y - o.s * 0.55, o.x, o.y + o.s * 0.75, o.s * 0.09, hsl(26, 45, 32));
    ctx.strokeStyle = hsl(26, 45, 32);
    ctx.lineWidth = o.s * 0.09;
    ctx.beginPath();
    ctx.arc(o.x + o.s * 0.18, o.y + o.s * 0.75, o.s * 0.18, Math.PI, 0, true);
    ctx.stroke();
    ctx.fillStyle = c.main;
    ctx.beginPath();
    ctx.arc(o.x, o.y - o.s * 0.1, o.s * 1.05, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    applyPattern(ctx, { ...o, y: o.y - o.s * 0.1 }, o.s * 1.0);
    ctx.fillStyle = c.accent;
    for (const t of [-0.66, 0, 0.66]) {
      ctx.beginPath();
      ctx.moveTo(o.x, o.y - o.s * 1.12);
      ctx.quadraticCurveTo(o.x + t * o.s * 1.15, o.y - o.s * 0.55, o.x + t * o.s * 1.05, o.y - o.s * 0.1);
      ctx.lineTo(o.x + (t + 0.33) * o.s * 1.05, o.y - o.s * 0.1);
      ctx.quadraticCurveTo(o.x + (t + 0.2) * o.s, o.y - o.s * 0.6, o.x, o.y - o.s * 1.12);
      ctx.fill();
    }
    ctx.fillStyle = c.dark;
    circle(ctx, o.x, o.y - o.s * 1.16, o.s * 0.1);
  },

  apple(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = c.main;
    ctx.beginPath();
    ctx.moveTo(o.x, o.y - o.s * 0.55);
    ctx.bezierCurveTo(o.x - o.s * 0.85, o.y - o.s * 1.0, o.x - o.s * 1.0, o.y + o.s * 0.35, o.x - o.s * 0.45, o.y + o.s * 0.85);
    ctx.bezierCurveTo(o.x - o.s * 0.18, o.y + o.s * 1.0, o.x + o.s * 0.18, o.y + o.s * 1.0, o.x + o.s * 0.45, o.y + o.s * 0.85);
    ctx.bezierCurveTo(o.x + o.s * 1.0, o.y + o.s * 0.35, o.x + o.s * 0.85, o.y - o.s * 1.0, o.x, o.y - o.s * 0.55);
    ctx.fill();
    strokeLine(ctx, o.x, o.y - o.s * 0.6, o.x + o.s * 0.14, o.y - o.s * 1.0, o.s * 0.1, hsl(26, 50, 30));
    ctx.fillStyle = hsl(125, 58, 42);
    ellipse(ctx, o.x + o.s * 0.48, o.y - o.s * 0.88, o.s * 0.36, o.s * 0.17, -0.45);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ellipse(ctx, o.x - o.s * 0.42, o.y - o.s * 0.18, o.s * 0.18, o.s * 0.34, 0.25);
  },

  cake(ctx, o, c) {
    shadow(ctx, o);
    ctx.fillStyle = hsl(220, 18, 82);
    ellipse(ctx, o.x, o.y + o.s * 0.88, o.s * 1.05, o.s * 0.2);
    ctx.fillStyle = c.main;
    rr(ctx, o.x - o.s * 0.92, o.y + o.s * 0.08, o.s * 1.84, o.s * 0.78, o.s * 0.12);
    ctx.fillStyle = c.light;
    rr(ctx, o.x - o.s * 0.72, o.y - o.s * 0.42, o.s * 1.44, o.s * 0.56, o.s * 0.1);
    ctx.fillStyle = hsl(45, 65, 96);
    rr(ctx, o.x - o.s * 0.92, o.y + o.s * 0.08, o.s * 1.84, o.s * 0.24, o.s * 0.1);
    rr(ctx, o.x - o.s * 0.72, o.y - o.s * 0.42, o.s * 1.44, o.s * 0.2, o.s * 0.09);
    // countable candles
    for (let i = 0; i < o.n; i++) {
      const cx = o.n === 1 ? o.x : o.x - o.s * 0.5 + (i * o.s) / (o.n - 1);
      ctx.fillStyle = c.accent;
      rr(ctx, cx - o.s * 0.06, o.y - o.s * 0.82, o.s * 0.12, o.s * 0.42, o.s * 0.04);
      ctx.fillStyle = hsl(42, 98, 60);
      ellipse(ctx, cx, o.y - o.s * 0.95, o.s * 0.09, o.s * 0.15);
    }
    ctx.fillStyle = hsl(345, 82, 52);
    circle(ctx, o.x - o.s * 0.62, o.y + o.s * 0.42, o.s * 0.13);
    circle(ctx, o.x + o.s * 0.62, o.y + o.s * 0.42, o.s * 0.13);
    circle(ctx, o.x, o.y + o.s * 0.58, o.s * 0.13);
  },

  crab(ctx, o, c) {
    shadow(ctx, o);
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = o.s * 0.11;
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(o.x + side * o.s * 0.55, o.y + o.s * (0.05 + i * 0.22));
        ctx.lineTo(o.x + side * o.s * 1.05, o.y + o.s * (0.35 + i * 0.28));
        ctx.stroke();
      }
      // claw
      ctx.fillStyle = c.main;
      circle(ctx, o.x + side * o.s * 0.92, o.y - o.s * 0.55, o.s * 0.34);
      ctx.fillStyle = c.cutout;
      poly(ctx, [
        [o.x + side * o.s * 0.92, o.y - o.s * 0.55],
        [o.x + side * o.s * 1.3, o.y - o.s * 0.85],
        [o.x + side * o.s * 1.28, o.y - o.s * 0.3],
      ]);
    }
    ctx.fillStyle = c.main;
    ellipse(ctx, o.x, o.y + o.s * 0.1, o.s * 0.78, o.s * 0.58);
    ctx.fillStyle = c.light;
    ellipse(ctx, o.x, o.y + o.s * 0.32, o.s * 0.5, o.s * 0.3);
    strokeLine(ctx, o.x - o.s * 0.24, o.y - o.s * 0.35, o.x - o.s * 0.3, o.y - o.s * 0.68, o.s * 0.07, c.dark);
    strokeLine(ctx, o.x + o.s * 0.24, o.y - o.s * 0.35, o.x + o.s * 0.3, o.y - o.s * 0.68, o.s * 0.07, c.dark);
    ctx.fillStyle = "#ffffff";
    circle(ctx, o.x - o.s * 0.3, o.y - o.s * 0.74, o.s * 0.15);
    circle(ctx, o.x + o.s * 0.3, o.y - o.s * 0.74, o.s * 0.15);
    ctx.fillStyle = "#1c2438";
    circle(ctx, o.x - o.s * 0.3, o.y - o.s * 0.74, o.s * 0.075);
    circle(ctx, o.x + o.s * 0.3, o.y - o.s * 0.74, o.s * 0.075);
  },
};

export const PATTERN_KINDS = new Set([
  "ball", "cushion", "gift", "umbrella", "balloon", "mug", "sofa", "kite", "book", "chair",
]);
export const COUNT_KINDS = new Set([
  "star", "flower", "tree", "sun", "gear", "building", "cake", "fish", "planet", "mushroom",
]);
// Similar silhouettes used for shape-change differences.
export const SHAPE_SWAPS = {
  ball: "star", star: "heart", heart: "ball", flower: "mushroom", mushroom: "flower",
  tree: "plant", plant: "tree", cloud: "balloon", balloon: "cloud", sun: "moon",
  moon: "sun", planet: "ball", rocket: "satellite", satellite: "rocket",
  robot: "gear", gear: "robot", house: "building", building: "house",
  car: "boat", boat: "car", lamp: "plant", chair: "table", table: "chair",
  clock: "picture", picture: "clock", book: "gift", gift: "book",
  mug: "bottle", bottle: "mug", tv: "picture", sofa: "chair",
  cushion: "gift", kite: "balloon", fish: "bird", bird: "fish",
  shell: "star", umbrella: "mushroom", apple: "ball", cake: "gift",
  crab: "fish", butterfly: "bird",
};

export function drawObject(ctx, o, cutoutColor) {
  const painter = PAINTERS[o.kind];
  if (!painter) return;
  const colors = {
    main: hsl(o.hue, 72, 55),
    dark: hsl(o.hue, 65, 38),
    light: hsl(o.hue, 85, 74),
    accent: hsl(o.hue + 150, 78, 55),
    cutout: cutoutColor || hsl(210, 60, 82),
  };
  painter(ctx, o, colors);
}

// ---------------------------------------------------------------------------
// Worlds
// ---------------------------------------------------------------------------

export const THEMES = [
  {
    id: "room",
    name: "Cozy Room",
    accent: "#e2703a",
    kinds: ["lamp", "chair", "clock", "picture", "book", "mug", "plant", "tv", "sofa", "table", "bottle", "cushion", "ball", "gift", "balloon", "heart"],
    hues: [16, 36, 95, 150, 195, 265, 330, 48],
    cutout: hsl(34, 62, 84),
  },
  {
    id: "garden",
    name: "Garden",
    accent: "#3da35d",
    kinds: ["flower", "tree", "mushroom", "butterfly", "bird", "sun", "cloud", "plant", "apple", "kite", "balloon", "heart", "star", "ball"],
    hues: [340, 18, 46, 95, 140, 195, 275, 315],
    cutout: hsl(205, 80, 84),
  },
  {
    id: "seaside",
    name: "Seaside",
    accent: "#1d8fb8",
    kinds: ["boat", "fish", "shell", "umbrella", "sun", "cloud", "bird", "ball", "star", "heart", "bottle", "kite", "crab", "flower"],
    hues: [4, 28, 48, 165, 198, 225, 290, 335],
    cutout: hsl(200, 82, 84),
  },
  {
    id: "space",
    name: "Space Station",
    accent: "#7c5cd6",
    kinds: ["planet", "rocket", "satellite", "robot", "gear", "star", "moon", "sun", "ball", "tv", "bottle", "mug", "book", "heart"],
    hues: [205, 258, 290, 330, 16, 46, 150, 185],
    cutout: hsl(252, 45, 20),
  },
  {
    id: "city",
    name: "City Street",
    accent: "#d64570",
    kinds: ["building", "house", "car", "lamp", "tree", "cloud", "sun", "bird", "balloon", "gift", "umbrella", "clock", "star", "heart"],
    hues: [355, 24, 48, 120, 200, 245, 300, 175],
    cutout: hsl(258, 55, 72),
  },
  {
    id: "kitchen",
    name: "Kitchen",
    accent: "#c9930a",
    kinds: ["mug", "bottle", "apple", "cake", "clock", "plant", "book", "chair", "table", "lamp", "heart", "star", "flower", "gift", "ball"],
    hues: [8, 32, 52, 105, 160, 200, 280, 335],
    cutout: hsl(42, 70, 88),
  },
];

function vGradient(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}

// Deterministic backdrop per world. rng is seeded from the level so both
// panels share the exact same backdrop.
export function drawBackground(ctx, theme, rng) {
  const W = PANEL_W;
  const H = PANEL_H;
  if (theme.id === "room") {
    vGradient(ctx, [[0, hsl(34, 68, 86)], [0.72, hsl(30, 62, 76)], [0.72, hsl(26, 48, 52)], [1, hsl(24, 45, 42)]]);
    ctx.fillStyle = "rgba(190,120,60,0.20)";
    for (let x = 24; x < W; x += 48) {
      for (let y = 22; y < H * 0.7; y += 48) circle(ctx, x + ((y / 48) % 2) * 24, y, 5);
    }
    // window
    ctx.fillStyle = hsl(28, 50, 38);
    rr(ctx, W * 0.36, 26, W * 0.28, 150, 10);
    ctx.fillStyle = hsl(202, 82, 82);
    rr(ctx, W * 0.36 + 9, 35, W * 0.28 - 18, 132, 6);
    ctx.fillStyle = hsl(48, 96, 64);
    circle(ctx, W * 0.56, 72, 21);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ellipse(ctx, W * 0.45, 92, 30, 13);
    ellipse(ctx, W * 0.5, 84, 24, 15);
    ctx.strokeStyle = hsl(28, 50, 38);
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(W * 0.5, 35);
    ctx.lineTo(W * 0.5, 167);
    ctx.moveTo(W * 0.36 + 9, 101);
    ctx.lineTo(W * 0.64 - 9, 101);
    ctx.stroke();
    // curtains
    ctx.fillStyle = hsl(348, 62, 52);
    rr(ctx, W * 0.335, 18, 30, 172, 12);
    rr(ctx, W * 0.64 - 6, 18, 30, 172, 12);
    // floor boards + rug
    ctx.strokeStyle = "rgba(90,50,20,0.35)";
    ctx.lineWidth = 3;
    for (let y = H * 0.76; y < H; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.fillStyle = hsl(200, 55, 58, 0.75);
    ellipse(ctx, W / 2, H * 0.9, W * 0.36, 44);
    ctx.fillStyle = hsl(200, 60, 68, 0.8);
    ellipse(ctx, W / 2, H * 0.9, W * 0.27, 31);
  } else if (theme.id === "garden") {
    vGradient(ctx, [[0, hsl(205, 85, 80)], [0.55, hsl(200, 80, 88)], [0.55, hsl(110, 52, 62)], [1, hsl(115, 55, 42)]]);
    ctx.fillStyle = hsl(105, 50, 58);
    ellipse(ctx, W * 0.12, H * 0.62, W * 0.42, 74);
    ellipse(ctx, W * 0.92, H * 0.6, W * 0.4, 84);
    ctx.fillStyle = hsl(115, 55, 46);
    ellipse(ctx, W * 0.5, H * 0.78, W * 0.62, 92);
    // path
    ctx.fillStyle = hsl(40, 45, 78);
    poly(ctx, [[W * 0.44, H], [W * 0.485, H * 0.66], [W * 0.525, H * 0.66], [W * 0.58, H]]);
    // grass speckles + tiny flowers
    for (let i = 0; i < 130; i++) {
      const x = rng.range(6, W - 6);
      const y = rng.range(H * 0.6, H - 6);
      ctx.fillStyle = rng.chance(0.24)
        ? hsl(rng.pick([340, 48, 280, 0]), 85, 70)
        : hsl(120, 55, rng.range(34, 52));
      circle(ctx, x, y, rng.range(2, 4.2));
    }
    // fence
    ctx.fillStyle = hsl(32, 45, 72);
    for (let x = 8; x < W; x += 42) {
      rr(ctx, x, H * 0.545, 15, 52, 5);
    }
    ctx.fillRect(0, H * 0.565, W, 9);
    ctx.fillRect(0, H * 0.615, W, 9);
  } else if (theme.id === "seaside") {
    vGradient(ctx, [[0, hsl(200, 88, 80)], [0.42, hsl(195, 85, 86)], [0.42, hsl(198, 80, 56)], [0.72, hsl(205, 82, 46)], [0.72, hsl(44, 78, 80)], [1, hsl(40, 72, 68)]]);
    // sun glitter + waves
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    for (let i = 0; i < 26; i++) {
      const y = rng.range(H * 0.45, H * 0.7);
      const x = rng.range(10, W - 70);
      const len = rng.range(26, 62);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + len / 2, y - 6, x + len, y);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ellipse(ctx, W / 2, H * 0.725, W * 0.52, 13);
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = hsl(38, 60, rng.range(58, 76));
      circle(ctx, rng.range(6, W - 6), rng.range(H * 0.76, H - 6), rng.range(1.8, 3.6));
    }
  } else if (theme.id === "space") {
    vGradient(ctx, [[0, hsl(252, 52, 16)], [0.78, hsl(258, 48, 24)], [0.78, hsl(240, 28, 34)], [1, hsl(240, 26, 26)]]);
    for (let i = 0; i < 150; i++) {
      const x = rng.range(4, W - 4);
      const y = rng.range(4, H * 0.76);
      ctx.fillStyle = `rgba(255,255,255,${rng.range(0.35, 1)})`;
      circle(ctx, x, y, rng.range(1, 2.6));
    }
    // distant planet + nebula wash
    ctx.fillStyle = hsl(285, 60, 55, 0.32);
    ellipse(ctx, W * 0.82, H * 0.2, 120, 52, -0.4);
    ctx.fillStyle = hsl(205, 70, 52, 0.3);
    ellipse(ctx, W * 0.14, H * 0.34, 105, 44, 0.3);
    // deck plates
    ctx.strokeStyle = "rgba(160,170,220,0.4)";
    ctx.lineWidth = 3;
    for (let x = 0; x <= W; x += 100) {
      ctx.beginPath();
      ctx.moveTo(x, H * 0.78);
      ctx.lineTo(x - 26, H);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, H * 0.78);
    ctx.lineTo(W, H * 0.78);
    ctx.stroke();
    ctx.fillStyle = hsl(48, 90, 58);
    for (let x = 26; x < W; x += 100) circle(ctx, x, H * 0.83, 4);
  } else if (theme.id === "city") {
    vGradient(ctx, [[0, hsl(258, 60, 66)], [0.5, hsl(330, 62, 74)], [0.72, hsl(28, 80, 76)], [0.72, hsl(240, 22, 42)], [1, hsl(240, 24, 32)]]);
    // skyline silhouette
    let x = -8;
    while (x < W + 10) {
      const bw = rng.range(46, 86);
      const bh = rng.range(90, 215);
      ctx.fillStyle = hsl(262, 38, rng.range(30, 42));
      ctx.fillRect(x, H * 0.72 - bh, bw, bh);
      ctx.fillStyle = hsl(48, 95, 68, 0.9);
      for (let wy = H * 0.72 - bh + 12; wy < H * 0.72 - 14; wy += 22) {
        for (let wx = x + 8; wx < x + bw - 10; wx += 18) {
          if (rng.chance(0.55)) ctx.fillRect(wx, wy, 9, 12);
        }
      }
      x += bw + rng.range(2, 10);
    }
    // sidewalk + road dashes
    ctx.fillStyle = hsl(240, 16, 58);
    ctx.fillRect(0, H * 0.72, W, 26);
    ctx.fillStyle = hsl(48, 92, 60);
    for (let dx = 14; dx < W; dx += 74) rr(ctx, dx, H * 0.885, 42, 8, 4);
  } else {
    // kitchen
    vGradient(ctx, [[0, hsl(42, 72, 90)], [0.74, hsl(40, 66, 84)], [0.74, hsl(28, 42, 52)], [1, hsl(26, 40, 44)]]);
    // wall tiles
    ctx.strokeStyle = "rgba(180,140,80,0.35)";
    ctx.lineWidth = 2.5;
    for (let x = 0; x <= W; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H * 0.74);
      ctx.stroke();
    }
    for (let y = 0; y <= H * 0.74; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    // window with checkered curtain tops
    ctx.fillStyle = hsl(28, 45, 40);
    rr(ctx, W * 0.38, 22, W * 0.24, 138, 9);
    ctx.fillStyle = hsl(200, 82, 84);
    rr(ctx, W * 0.38 + 8, 30, W * 0.24 - 16, 122, 5);
    ctx.fillStyle = hsl(4, 70, 58);
    rr(ctx, W * 0.38, 22, W * 0.24, 30, 8);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (let cx = W * 0.38 + 8; cx < W * 0.62 - 8; cx += 22) circle(ctx, cx, 37, 5);
    // shelves
    ctx.fillStyle = hsl(28, 48, 44);
    rr(ctx, 26, 118, 168, 12, 5);
    rr(ctx, W - 194, 118, 168, 12, 5);
    rr(ctx, 26, 222, 140, 12, 5);
    rr(ctx, W - 166, 222, 140, 12, 5);
    // counter front
    ctx.fillStyle = hsl(30, 38, 60);
    ctx.fillRect(0, H * 0.74, W, 16);
    ctx.strokeStyle = "rgba(70,45,25,0.5)";
    ctx.lineWidth = 3;
    for (let x = 60; x < W; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, H * 0.74 + 16);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
  }
}
