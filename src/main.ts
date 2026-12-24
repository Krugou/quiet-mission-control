import '@fontsource/ibm-plex-mono/100.css';
import '@fontsource/ibm-plex-mono/300.css';
import './style.css';
import { demoSystem, demoTrack } from './demo';
import { draw, type Shaft } from './field';
import { bindLively, inWebView2, type PropertyValue, type SystemInformation, type Track } from './lively';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

const canvas = $<HTMLCanvasElement>('#field');
const ctx = canvas.getContext('2d')!;
const statusEl = $('#status');
const trackEl = $('#track');
const titleEl = $('#title');
const artistEl = $('#artist');
const progressEl = $('#progress i');

const units = (['cpu', 'ram', 'gpu'] as const).map((id) => {
  const el = $(`#${id}`);
  return {
    id,
    el,
    shaftEl: el.querySelector<HTMLElement>('.shaft')!,
    valueEl: el.querySelector<HTMLElement>('.value')!,
    target: 0,
    shaft: { x: 0, y: 0, w: 0, h: 0, load: 0 } as Shaft,
  };
});
const [cpu, ram, gpu] = units;

const settings = { accent: '#aec2c9', opacity: 0.55, sensitivity: 1, nowPlaying: true };

/* ---------- layout ---------- */

let width = 0;
let height = 0;
let floor = 0;
let floorTarget = 0;

function layout(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  measureFloor();
  floor = floorTarget;
  for (const u of units) {
    const r = u.shaftEl.getBoundingClientRect();
    Object.assign(u.shaft, { x: r.left + 0.5, y: r.top, w: r.width, h: r.height });
  }
  render();
}

/** Contours stop above the track line, so they never cross its text. */
function measureFloor(): void {
  floorTarget = trackEl.hidden ? $('main').getBoundingClientRect().bottom : trackEl.getBoundingClientRect().top;
}

/* ---------- data ---------- */

const clamp01 = (n: number) => Math.min(1, Math.max(0, n || 0));

function showSystem(info: SystemInformation): void {
  cpu.target = clamp01(info.CurrentCpu / 100);
  gpu.target = clamp01(info.CurrentGpu3D / 100);
  ram.target = info.TotalRam > 0 ? clamp01(1 - info.CurrentRamAvail / info.TotalRam) : 0;
  for (const u of units) u.valueEl.textContent = String(Math.round(u.target * 100)).padStart(2, '0');
}

let trackKey = '';
let trackStart = 0;

function showTrack(track: Track | null): void {
  const title = track?.Title?.trim() ?? '';
  const artist = track?.Artist?.trim() ?? '';
  // Lively repeats the event when artwork loads and on resume; keep the elapsed time then.
  const key = title && `${title}\n${artist}`;
  if (key !== trackKey) {
    trackKey = key;
    trackStart = Date.now();
    titleEl.textContent = title;
    artistEl.textContent = artist;
  }
  updateTrack();
}

/**
 * Lively exposes no position or duration, so the line is driven by time since
 * the track appeared: halfway at two minutes, slowing and never quite full.
 */
function updateTrack(): void {
  const hidden = !trackKey || !settings.nowPlaying;
  if (trackEl.hidden !== hidden) {
    trackEl.hidden = hidden;
    measureFloor();
  }
  const elapsed = (Date.now() - trackStart) / 1000;
  progressEl.style.transform = `scaleX(${(1 - 2 ** (-elapsed / 120)).toFixed(5)})`;
}

/* ---------- properties ---------- */

function setProperty(name: string, value: PropertyValue): void {
  const on = value === true || value === 'true' || value === '1';
  const num = Number(value);
  switch (name) {
    case 'accentColor':
      if (/^#[0-9a-f]{6}$/i.test(String(value))) {
        settings.accent = String(value);
        document.documentElement.style.setProperty('--accent', settings.accent);
      }
      break;
    case 'lineOpacity':
      if (Number.isFinite(num)) settings.opacity = clamp01(num / 100);
      break;
    case 'sensitivity':
      if (Number.isFinite(num)) settings.sensitivity = Math.min(2, Math.max(0, num / 100));
      break;
    case 'showCpu':
      cpu.el.hidden = !on;
      break;
    case 'showRam':
      ram.el.hidden = !on;
      break;
    case 'showGpu':
      gpu.el.hidden = !on;
      break;
    case 'showNowPlaying':
      settings.nowPlaying = on;
      updateTrack();
      break;
    case 'bottomInset':
      if (Number.isFinite(num)) document.documentElement.style.setProperty('--inset', `${Math.max(0, num)}px`);
      break;
    default:
      return;
  }
  layout();
}

/* ---------- render loop ---------- */

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let time = 0;
let energy = 0;
let last = 0;
let raf = 0;
let paused = false;

function render(): void {
  const visible = units.filter((u) => !u.el.hidden);
  draw(ctx, {
    width,
    height,
    floor,
    time,
    energy: energy * Math.min(1, settings.sensitivity),
    left: cpu.shaft.load * Math.min(1.5, settings.sensitivity),
    right: gpu.shaft.load * Math.min(1.5, settings.sensitivity),
    opacity: settings.opacity,
    accent: settings.accent,
    shafts: visible.map((u) => u.shaft),
  });
}

function tick(now: number): void {
  raf = requestAnimationFrame(tick);
  // 20 fps while calm, 30 while reacting: plenty for slow lines, light on the GPU.
  const moving = units.some((u) => Math.abs(u.target - u.shaft.load) > 0.004);
  if (now - last < 1000 / (moving ? 30 : 20) - 4) return;
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  const ease = 1 - Math.exp(-dt * (0.8 + 1.6 * settings.sensitivity));
  for (const u of units) u.shaft.load += (u.target - u.shaft.load) * ease;
  floor += (floorTarget - floor) * ease;
  const peak = Math.max(cpu.shaft.load, gpu.shaft.load);
  energy = clamp01((peak - 0.15) / 0.75);
  if (!reducedMotion.matches) time += dt * (1 + energy * settings.sensitivity * 0.6);
  if (trackKey) updateTrack();
  render();
}

function updateLoop(): void {
  cancelAnimationFrame(raf);
  raf = 0;
  if (paused || document.hidden) return;
  last = performance.now();
  raf = requestAnimationFrame(tick);
}

/* ---------- source: Lively, or a labelled demo ---------- */

let live = false;
let demoTimer = 0;

function setStatus(text: string): void {
  statusEl.textContent = text;
  statusEl.hidden = !text;
}

/** First contact from Lively: drop every trace of simulated data. */
function goLive(): void {
  if (live) return;
  live = true;
  window.clearInterval(demoTimer);
  if (demoTimer) {
    for (const u of units) {
      u.target = 0;
      u.valueEl.textContent = '––';
    }
    showTrack(null);
  }
  setStatus('');
}

function startDemo(): void {
  const began = performance.now();
  const step = () => {
    if (!document.hidden) showSystem(demoSystem((performance.now() - began) / 1000));
  };
  setStatus('Simulated data');
  showTrack(demoTrack);
  step();
  demoTimer = window.setInterval(step, 1000);
}

bindLively({
  system: (info) => {
    goLive();
    showSystem(info);
  },
  track: (track) => {
    goLive();
    showTrack(track);
  },
  property: (name, value) => {
    goLive();
    setProperty(name, value);
  },
  paused: (value) => {
    goLive();
    paused = value;
    updateLoop();
  },
});

// Wallpapers added by URL get no Customise panel, so accept the same names as query parameters.
if (inWebView2()) setProperty('bottomInset', 52);
new URLSearchParams(location.search).forEach((value, name) => setProperty(name, value));

window.addEventListener('resize', layout);
document.addEventListener('visibilitychange', updateLoop);
layout();
void document.fonts.ready.then(layout);
updateLoop();

if (inWebView2()) {
  // On a real desktop, never pass simulated numbers off as readings.
  window.setTimeout(() => {
    if (!live) setStatus('No system data. Install the Lively package to connect.');
  }, 8000);
} else {
  window.setTimeout(() => {
    if (!live) startDemo();
  }, 600);
}
