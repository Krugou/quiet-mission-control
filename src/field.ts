export interface Shaft {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Smoothed load, 0..1 */
  load: number;
}

export interface Frame {
  width: number;
  height: number;
  /** Bottom edge for the contours (above the taskbar and track line) */
  floor: number;
  time: number;
  /** Overall excitement, 0 idle .. 1 spiking */
  energy: number;
  /** Load at the left (CPU) and right (GPU) screen edges */
  left: number;
  right: number;
  opacity: number;
  accent: string;
  shafts: Shaft[];
}

const LOOPS = 11;
const TAU = Math.PI * 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Smooth, seamless pseudo-terrain sampled around the perimeter. */
function terrain(angle: number, depth: number, t: number): number {
  return (
    Math.sin(angle * 3 + t * 0.11 + depth * 0.35) * 0.5 +
    Math.sin(angle * 5 - t * 0.07 + depth * 0.22 + 1.7) * 0.32 +
    Math.sin(angle * 11 + t * 0.05 - depth * 0.3 + 4.2) * 0.18
  );
}

/** Nested contour lines hugging the screen edge. Load pulls them together. */
function drawContours(ctx: CanvasRenderingContext2D, f: Frame, breath: number): void {
  const { width: w, floor: h } = f;
  const unit = Math.min(w, h);
  const steps = 260;
  const exponent = 0.16; // superellipse: close to the rectangle, with soft corners

  for (let i = 0; i < LOOPS; i++) {
    const depth = i / (LOOPS - 1);
    ctx.beginPath();
    for (let s = 0; s < steps; s++) {
      const a = (s / steps) * TAU;
      const c = Math.cos(a);
      const n = Math.sin(a);
      const ux = Math.sign(c) * Math.abs(c) ** exponent;
      const uy = Math.sign(n) * Math.abs(n) ** exponent;
      const local = lerp(f.left, f.right, (ux + 1) / 2);
      const pull = 1 - 0.55 * local;
      const inset = unit * (0.012 + depth * 0.1 * pull);
      const swell = unit * 0.026 * depth * pull * terrain(a, i, f.time);
      const x = w / 2 + ux * (w / 2 - inset - swell);
      const y = h / 2 + uy * (h / 2 - inset - swell);
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    const fade = 1 - depth * 0.72;
    ctx.globalAlpha = Math.min(1, f.opacity * fade * (0.34 * breath + 0.75 * f.energy));
    ctx.stroke();
  }
}

/** A tall wireframe prism; rungs stack up to the load and pack tighter with it. */
function drawShaft(ctx: CanvasRenderingContext2D, f: Frame, s: Shaft, breath: number): void {
  const w = Math.min(s.w * 0.66, s.h * 0.2);
  const d = w * 0.34;
  const front = w - d;
  const x0 = s.x;
  const x1 = x0 + front;
  const x2 = x0 + w;
  const rise = d * 0.5;
  const base = s.y + s.h - 1;
  const top = s.y + rise + 1;
  const span = base - top;

  const cage = Math.min(1, f.opacity * (0.42 * breath + 0.3 * s.load));
  ctx.globalAlpha = cage;
  ctx.beginPath();
  ctx.moveTo(x0, base);
  ctx.lineTo(x0, top);
  ctx.lineTo(x0 + d, top - rise);
  ctx.lineTo(x2, top - rise);
  ctx.lineTo(x2, base - rise);
  ctx.lineTo(x1, base);
  ctx.closePath();
  ctx.moveTo(x0, top);
  ctx.lineTo(x1, top);
  ctx.lineTo(x2, top - rise);
  ctx.moveTo(x1, top);
  ctx.lineTo(x1, base);
  ctx.stroke();

  const rung = (y: number) => {
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.lineTo(x2, y - rise);
  };

  const filled = span * s.load;
  const gap = span * lerp(0.034, 0.013, s.load);
  ctx.globalAlpha = Math.min(1, f.opacity * (0.5 * breath + 0.85 * s.load));
  ctx.beginPath();
  for (let y = gap; y < filled; y += gap) rung(base - y);
  ctx.stroke();

  // The level itself: always the brightest line on the shaft.
  const y = base - filled;
  ctx.globalAlpha = Math.min(1, f.opacity * (1.15 * breath + 0.8 * s.load));
  ctx.beginPath();
  rung(y);
  ctx.lineTo(x0 + d, y - rise);
  ctx.lineTo(x0, y);
  ctx.stroke();
}

export function draw(ctx: CanvasRenderingContext2D, f: Frame): void {
  ctx.clearRect(0, 0, f.width, f.height);
  ctx.strokeStyle = f.accent;
  ctx.lineWidth = 1;
  ctx.lineJoin = 'round';
  // One breath every nine seconds; it settles as the machine gets busy.
  const breath = 0.82 + 0.18 * Math.sin((f.time * TAU) / 9) * (1 - f.energy);
  drawContours(ctx, f, breath);
  for (const s of f.shafts) drawShaft(ctx, f, s, breath);
  ctx.globalAlpha = 1;
}
