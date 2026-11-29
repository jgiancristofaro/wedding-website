import * as THREE from 'three';
import { fmt } from '../../data/shuttles';
import type { Item } from '../../lib/myDay';

export const PW = 1024; // page canvas size (portrait, matches 1.6 x 2.2 page)
export const PH = 1408;

const INK = '#1f2a44', EVER = '#2f4a3a', GOLD = '#b08d4f', MUTED = '#6b6458', PAPER = '#f6f0e4', LIVE = '#b3412f';
const SERIF = '"Cormorant Garamond", Georgia, serif';
const SANS = 'Inter, system-ui, sans-serif';

function rng(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

function paper(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, base = PAPER) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = `rgba(120,100,60,${r() * 0.06})`;
    ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
  // fibers
  ctx.strokeStyle = 'rgba(140,120,80,.06)';
  for (let i = 0; i < 140; i++) {
    const x = r() * w, y = r() * h;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + r() * 30, y + r() * 10, x + r() * 50, y + r() * 4); ctx.stroke();
  }
  // soft vignette toward the gutter/edges
  const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.9);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(90,70,40,.12)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left', spacing = 0) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = spacing + 'px';
  ctx.fillText(s, x, y);
  if ('letterSpacing' in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = '0px';
}

function wrapLines(ctx: CanvasRenderingContext2D, s: string, maxW: number, font: string): string[] {
  ctx.font = font;
  const words = s.split(' ');
  const out: string[] = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}

function para(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, maxW: number, font: string, color: string, lh: number) {
  const lines = wrapLines(ctx, s, maxW, font);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lh, font, color));
  return y + lines.length * lh;
}

function rule(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke();
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(x + w / 2, y, 7, 0, Math.PI * 2); ctx.fill();
}

function numeral(ctx: CanvasRenderingContext2D, n: string, x: number, y: number) {
  ctx.fillStyle = EVER; ctx.beginPath(); ctx.arc(x, y, 58, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 70, 0, Math.PI * 2); ctx.stroke();
  text(ctx, n, x, y + 22, `700 64px ${SERIF}`, PAPER, 'center');
}

function frame(ctx: CanvasRenderingContext2D, w: number, h: number, gutterLeft: boolean) {
  ctx.strokeStyle = 'rgba(176,141,79,.55)'; ctx.lineWidth = 3;
  ctx.strokeRect(46, 46, w - 92, h - 92);
  ctx.lineWidth = 1.2; ctx.strokeRect(60, 60, w - 120, h - 120);
  // gutter shadow
  const gx = gutterLeft ? 0 : w;
  const g = ctx.createLinearGradient(gx, 0, gutterLeft ? 120 : w - 120, 0);
  g.addColorStop(0, 'rgba(60,45,20,.28)'); g.addColorStop(1, 'rgba(60,45,20,0)');
  ctx.fillStyle = g; ctx.fillRect(gutterLeft ? 0 : w - 120, 0, 120, h);
}

function canvas(w = PW, h = PH) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!] as const;
}

function toTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Content of the left page of a spread: chapter header and short lede (drawn in the lower half). */
export function leftPage(n: string, eyebrow: string, title: string, lines: string[], seed: number) {
  const [c, ctx] = canvas();
  paper(ctx, PW, PH, seed);
  frame(ctx, PW, PH, false);
  numeral(ctx, n, 170, 760);
  text(ctx, eyebrow.toUpperCase(), 260, 742, `600 34px ${SANS}`, EVER, 'left', 5);
  text(ctx, title, 256, 830, `700 104px ${SERIF}`, INK);
  rule(ctx, 110, 892, PW - 220);
  let y = 970;
  for (const l of lines) y = para(ctx, l, 110, y, PW - 220, `500 46px ${SANS}`, INK, 60) + 18;
  return toTexture(c);
}

/** Right page: the guest's own timeline for a day. */
export function listPage(title: string, sub: string, items: Item[], seed: number, now?: number, isNow?: (i: Item) => boolean) {
  const [c, ctx] = canvas();
  paper(ctx, PW, PH, seed);
  frame(ctx, PW, PH, true);
  text(ctx, title, 120, 700, `700 84px ${SERIF}`, INK);
  text(ctx, sub.toUpperCase(), 124, 752, `600 30px ${SANS}`, EVER, 'left', 4);
  rule(ctx, 120, 790, PW - 240);
  const max = 8;
  const shown = items.slice(0, max);
  const lh = shown.length > 6 ? 70 : 84;
  let y = 862;
  shown.forEach((it) => {
    const ev = it.kind === 'event';
    const nowFlag = isNow?.(it);
    text(ctx, fmt(it.start), 120, y, `700 40px ${SANS}`, nowFlag ? LIVE : ev ? GOLD : MUTED);
    const label = it.kind === 'pickup' ? `Shuttle · ${it.title.replace('Shuttle from ', '')}` : it.title;
    let s = label;
    ctx.font = ev ? `700 52px ${SERIF}` : `500 38px ${SANS}`;
    while (ctx.measureText(s).width > PW - 420 && s.length > 4) s = s.slice(0, -2);
    if (s !== label) s = s.trimEnd() + '…';
    text(ctx, s, 330, y, ev ? `700 52px ${SERIF}` : `500 38px ${SANS}`, ev ? INK : '#3a4560');
    y += lh;
  });
  if (items.length > max) text(ctx, `+ ${items.length - max} more below`, 330, y, `italic 500 34px ${SANS}`, MUTED);
  void now;
  return toTexture(c);
}

export function notesPage(title: string, sub: string, blocks: [string, string][], seed: number) {
  const [c, ctx] = canvas();
  paper(ctx, PW, PH, seed);
  frame(ctx, PW, PH, true);
  text(ctx, title, 120, 700, `700 84px ${SERIF}`, INK);
  text(ctx, sub.toUpperCase(), 124, 752, `600 30px ${SANS}`, EVER, 'left', 4);
  rule(ctx, 120, 790, PW - 240);
  let y = 870;
  for (const [h, b] of blocks) {
    text(ctx, h, 120, y, `700 44px ${SERIF}`, EVER);
    y = para(ctx, b, 120, y + 50, PW - 240, `500 36px ${SANS}`, INK, 48) + 26;
  }
  return toTexture(c);
}

export function coverTexture() {
  const [c, ctx] = canvas();
  ctx.fillStyle = '#1f2a44'; ctx.fillRect(0, 0, PW, PH);
  // cloth weave
  const r = rng(11);
  for (let y = 0; y < PH; y += 4) { ctx.fillStyle = `rgba(255,255,255,${0.015 + r() * 0.02})`; ctx.fillRect(0, y, PW, 1); }
  for (let x = 0; x < PW; x += 4) { ctx.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.03})`; ctx.fillRect(x, 0, 1, PH); }
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 4; ctx.strokeRect(60, 60, PW - 120, PH - 120);
  ctx.lineWidth = 1.5; ctx.strokeRect(80, 80, PW - 160, PH - 160);
  // monogram
  ctx.beginPath(); ctx.arc(PW / 2, 380, 120, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([4, 10]); ctx.beginPath(); ctx.arc(PW / 2, 380, 104, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  text(ctx, 'C&J', PW / 2, 412, `italic 600 96px ${SERIF}`, '#d9c08a', 'center');
  text(ctx, 'THE WEDDING WEEKEND OF', PW / 2, 640, `600 32px ${SANS}`, '#c9a45c', 'center', 8);
  text(ctx, 'Caroline', PW / 2, 790, `600 150px ${SERIF}`, '#f6f0e4', 'center');
  text(ctx, '&', PW / 2, 900, `italic 500 110px ${SERIF}`, '#c9a45c', 'center');
  text(ctx, 'Joe', PW / 2, 1040, `600 150px ${SERIF}`, '#f6f0e4', 'center');
  text(ctx, 'HUDSON, NEW YORK', PW / 2, 1180, `600 34px ${SANS}`, '#c9a45c', 'center', 8);
  text(ctx, 'December 4 – 5, 2026', PW / 2, 1240, `italic 500 54px ${SERIF}`, '#f6f0e4', 'center');
  return toTexture(c);
}

export function endpaperTexture(label: string) {
  const [c, ctx] = canvas();
  ctx.fillStyle = '#26345a'; ctx.fillRect(0, 0, PW, PH);
  ctx.strokeStyle = 'rgba(201,164,92,.35)'; ctx.lineWidth = 2;
  for (let y = -PH; y < PH * 2; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(PW, y + PW * 0.6); ctx.stroke(); }
  for (let y = -PH; y < PH * 2; y += 60) { ctx.beginPath(); ctx.moveTo(PW, y); ctx.lineTo(0, y + PW * 0.6); ctx.stroke(); }
  if (label) text(ctx, label, PW / 2, PH / 2, `italic 600 80px ${SERIF}`, '#d9c08a', 'center');
  return toTexture(c);
}

/** Procedural paper grain used as a bump map on every page. */
export function grainTexture() {
  const [c, ctx] = canvas(512, 512);
  const img = ctx.createImageData(512, 512);
  const r = rng(99);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (r() - 0.5) * 70;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 4);
  return t;
}

/** Load an SVG string as a texture (for paper-cut pop-up art). */
export function svgTexture(svg: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const [c, ctx] = canvas(img.width, img.height);
      ctx.drawImage(img, 0, 0);
      const t = toTexture(c);
      resolve(t);
    };
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

export function imageTexture(url: string, frameColor = '#fffdf8'): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // polaroid: white frame with a thicker bottom
      const [c, ctx] = canvas(520, 600);
      ctx.fillStyle = frameColor; ctx.fillRect(0, 0, 520, 600);
      ctx.drawImage(img, 26, 26, 468, 468);
      resolve(toTexture(c));
    };
    img.onerror = reject;
    img.src = url;
  });
}
