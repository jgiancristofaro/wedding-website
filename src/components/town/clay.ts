import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Toy/clay palette (Winter Hudson)
export const P = {
  snow: '#f3f1ec',
  snowShade: '#e4e6ea',
  road: '#c9c4bb',
  base: '#5b4231',
  water: '#7fa6c4',
  brick: '#a24b3a',
  brickDark: '#7c3529',
  roofDark: '#4a3a3a',
  navy: '#2a3656',
  ever: '#3c5e48',
  ever2: '#4f7458',
  cream: '#efe6d4',
  gold: '#e6b65c',
  slate: '#6c7a8c',
  mountain: '#7f97b3',
  mountain2: '#6a82a0',
  trunk: '#6b4b34',
  caboose: '#b8432f',
  dustyBlue: '#5f7fa3',
  sage: '#9bb29a',
  mustard: '#d1a54a',
  blush: '#d79a8a',
};

const geoCache = new Map<string, THREE.BufferGeometry>();
export function rbox(w: number, h: number, d: number, r = 0.035, seg = 2) {
  const k = `rb${w}|${h}|${d}|${r}|${seg}`;
  let g = geoCache.get(k);
  if (!g) { g = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)); geoCache.set(k, g); }
  return g;
}

/** Gable roof: a soft triangular prism, ridge along x. */
export function gable(w: number, h: number, d: number) {
  const k = `gable${w}|${h}|${d}`;
  let g = geoCache.get(k);
  if (!g) {
    const s = new THREE.Shape();
    s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
    const e = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2, curveSegments: 2 });
    e.translate(0, 0, -w / 2);
    e.rotateY(Math.PI / 2);
    e.computeVertexNormals();
    g = e; geoCache.set(k, g);
  }
  return g;
}

export function cyl(rt: number, rb: number, h: number, seg = 16) {
  const k = `cyl${rt}|${rb}|${h}|${seg}`;
  let g = geoCache.get(k);
  if (!g) { g = new THREE.CylinderGeometry(rt, rb, h, seg); geoCache.set(k, g); }
  return g;
}
export function sphere(r: number, seg = 16) {
  const k = `sph${r}|${seg}`;
  let g = geoCache.get(k);
  if (!g) { g = new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.75)); geoCache.set(k, g); }
  return g;
}

const matCache = new Map<string, THREE.MeshStandardMaterial>();
export function clay(color: string, opts: { rough?: number; emissive?: string; ei?: number } = {}) {
  const k = `${color}|${opts.rough ?? ''}|${opts.emissive ?? ''}|${opts.ei ?? ''}`;
  let m = matCache.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: opts.rough ?? 0.78, metalness: 0, emissive: opts.emissive ?? '#000000', emissiveIntensity: opts.ei ?? 1 });
    matCache.set(k, m);
  }
  return m;
}

/** Shared window glass: its glow is driven by the time of day (see Sky). */
export const windowMat = new THREE.MeshStandardMaterial({ color: '#f7d58a', emissive: '#ffc766', emissiveIntensity: 0.15, roughness: 0.4 });
export const lampMat = new THREE.MeshStandardMaterial({ color: '#fff1c9', emissive: '#ffd27a', emissiveIntensity: 0.1, roughness: 0.4 });

/** Text label texture (rounded paper tag). */
export function labelTexture(title: string, sub = '', accent = '#2f4a3a') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = sub ? 200 : 140;
  const x = c.getContext('2d')!;
  const r = 34;
  x.fillStyle = 'rgba(31,42,68,.18)';
  roundRect(x, 10, 16, 492, c.height - 22, r); x.fill();
  x.fillStyle = '#fbf7ef';
  roundRect(x, 6, 6, 492, c.height - 22, r); x.fill();
  x.strokeStyle = accent; x.lineWidth = 5;
  roundRect(x, 6, 6, 492, c.height - 22, r); x.stroke();
  x.textAlign = 'center';
  x.fillStyle = '#1f2a44';
  x.font = `700 ${sub ? 58 : 60}px "Cormorant Garamond", Georgia, serif`;
  x.fillText(title, 252, sub ? 78 : 88);
  if (sub) { x.fillStyle = accent; x.font = '600 40px Inter, system-ui, sans-serif'; x.fillText(sub, 252, 140); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function roundRect(x: CanvasRenderingContext2D, X: number, Y: number, W: number, H: number, r: number) {
  x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath();
}

/** Deterministic random. */
export function rng(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}
