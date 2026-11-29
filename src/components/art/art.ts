// Paper-cut illustrations as SVG strings, so they can be used both inline (2D)
// and rasterized onto canvas textures for the 3D pop-up planes.

export const C = {
  paper: '#f6f0e4',
  paper2: '#ece2cd',
  ink: '#1f2a44',
  ink2: '#2e3c5e',
  ever: '#2f4a3a',
  ever2: '#3f6150',
  gold: '#c9a45c',
  brick: '#8a3b2e',
  caboose: '#a23a2c',
  sky: '#d9e2ea',
  hill: '#9fb0c2',
  hill2: '#7f93aa',
  snow: '#ffffff',
};

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const wrap = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}">${body}</svg>`;

/** Deterministic pseudo-random so art is stable between renders. */
function rng(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

function windows(x: number, y: number, cols: number, rows: number, dx: number, dy: number, lit: number, seed: number) {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const on = r() < lit;
    s += `<rect x="${x + i * dx}" y="${y + j * dy}" width="${dx * 0.45}" height="${dy * 0.55}" rx="1" fill="${on ? C.gold : C.ink2}" opacity="${on ? 0.95 : 0.7}"/>`;
  }
  return s;
}

export function mountains() {
  return wrap(400, 120, `
    <path d="M0 120 L0 70 L40 48 L70 60 L110 28 L150 55 L185 40 L230 66 L270 34 L310 58 L350 42 L400 64 L400 120Z" fill="${C.hill}"/>
    <path d="M110 28 L122 38 L114 40 L104 34Z M270 34 L282 44 L272 46 L262 40Z" fill="${C.snow}" opacity=".9"/>
    <path d="M0 120 L0 88 L60 70 L120 86 L170 68 L240 90 L300 72 L360 88 L400 78 L400 120Z" fill="${C.hill2}"/>`);
}

export function river() {
  return wrap(400, 40, `
    <rect width="400" height="40" fill="#b9c9d8"/>
    ${[6, 16, 26].map((y, i) => `<path d="M${10 + i * 30} ${y} h60 M${150 + i * 40} ${y + 4} h80 M${300 - i * 20} ${y} h50" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>`).join('')}`);
}

export function town() {
  // Warren St row houses with a church spire.
  const houses = [
    [0, 70, 46], [46, 54, 38], [84, 78, 44], [128, 60, 36], [164, 86, 40], [204, 64, 42], [246, 74, 38], [284, 58, 44], [328, 80, 36], [364, 66, 36],
  ];
  const r = rng(7);
  let b = '';
  houses.forEach(([x, h, w], i) => {
    const y = 150 - h;
    const col = i % 3 === 0 ? C.ink : i % 3 === 1 ? C.ink2 : '#3a4a6e';
    b += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col}"/>`;
    b += `<rect x="${x - 2}" y="${y - 4}" width="${w + 4}" height="5" fill="${C.snow}"/>`;
    b += windows(x + 6, y + 10, Math.floor((w - 6) / 10), Math.floor((h - 16) / 14), 10, 14, 0.45 + r() * 0.2, i + 3);
  });
  // spire
  b += `<path d="M300 92 L312 30 L324 92Z" fill="${C.ink}"/><rect x="296" y="92" width="32" height="58" fill="${C.ink}"/>
        <path d="M312 30 v-12 M306 23 h12" stroke="${C.gold}" stroke-width="2.5"/>
        <circle cx="312" cy="70" r="6" fill="${C.gold}"/>`;
  return wrap(400, 150, b);
}

export function church() {
  // Church of Saint Mary: brick nave with a tall bell tower.
  return wrap(200, 240, `
    <rect x="20" y="110" width="130" height="130" fill="${C.brick}"/>
    <path d="M14 112 L85 62 L156 112Z" fill="#6f2c22"/>
    <path d="M14 112 L85 62 L156 112" fill="none" stroke="${C.snow}" stroke-width="5" stroke-linejoin="round"/>
    <rect x="140" y="70" width="44" height="170" fill="#7a3328"/>
    <path d="M134 72 L162 6 L190 72Z" fill="${C.ink}"/>
    <path d="M162 6 v-6" stroke="${C.gold}" stroke-width="3"/><path d="M156 0 h12" stroke="${C.gold}" stroke-width="3"/>
    <rect x="152" y="88" width="20" height="30" rx="10" fill="${C.gold}"/>
    ${[40, 72, 104].map((x) => `<rect x="${x}" y="140" width="16" height="44" rx="8" fill="${C.gold}" opacity=".9"/>`).join('')}
    <path d="M70 240 v-36 a15 15 0 0 1 30 0 v36Z" fill="${C.ink}"/>
    <circle cx="85" cy="104" r="10" fill="${C.gold}"/><circle cx="85" cy="104" r="10" fill="none" stroke="#6f2c22" stroke-width="2"/>`);
}

export function basilica() {
  // Basilica Hudson: long 1880s brick factory hall with clerestory and a tall chimney.
  return wrap(320, 200, `
    <rect x="250" y="20" width="18" height="180" fill="#6f2c22"/>
    <rect x="246" y="16" width="26" height="8" fill="${C.ink}"/>
    <rect x="10" y="90" width="300" height="110" fill="${C.brick}"/>
    <path d="M4 92 L160 50 L316 92Z" fill="#5f2a22"/>
    <path d="M4 92 L160 50 L316 92" fill="none" stroke="${C.snow}" stroke-width="5" stroke-linejoin="round"/>
    <rect x="90" y="62" width="140" height="18" fill="#5f2a22"/>
    ${Array.from({ length: 9 }, (_, i) => `<rect x="${96 + i * 15}" y="65" width="9" height="12" fill="${C.gold}"/>`).join('')}
    ${Array.from({ length: 8 }, (_, i) => `<path d="M${24 + i * 36} 190 v-62 a10 10 0 0 1 20 0 v62Z" fill="${C.gold}" opacity="${i === 3 || i === 4 ? 1 : 0.85}"/>`).join('')}
    <rect x="128" y="150" width="64" height="50" fill="${C.ink}"/>
    <text x="160" y="116" text-anchor="middle" font-family="Georgia,serif" font-size="11" letter-spacing="3" fill="${C.paper}">BASILICA</text>`);
}

export function caboose() {
  // The Caboose: a red train caboose with a cupola.
  return wrap(260, 150, `
    <rect x="0" y="132" width="260" height="6" fill="${C.ink}"/>
    ${[10, 40, 70, 100, 130, 160, 190, 220, 250].map((x) => `<rect x="${x}" y="136" width="10" height="8" fill="#5b4632"/>`).join('')}
    <rect x="40" y="56" width="180" height="62" rx="4" fill="${C.caboose}"/>
    <rect x="96" y="22" width="68" height="36" rx="3" fill="${C.caboose}"/>
    <rect x="90" y="16" width="80" height="8" rx="2" fill="${C.ink}"/>
    <rect x="34" y="48" width="192" height="9" rx="2" fill="${C.ink}"/>
    <rect x="34" y="47" width="192" height="4" rx="2" fill="${C.snow}"/>
    <rect x="88" y="12" width="84" height="5" rx="2" fill="${C.snow}"/>
    ${[106, 138].map((x) => `<rect x="${x}" y="30" width="16" height="18" fill="${C.gold}"/>`).join('')}
    ${[58, 92, 150, 184].map((x) => `<rect x="${x}" y="70" width="20" height="22" rx="2" fill="${C.gold}"/>`).join('')}
    <rect x="118" y="66" width="24" height="52" fill="${C.ink}"/>
    <rect x="30" y="116" width="200" height="8" fill="${C.ink}"/>
    ${[70, 100, 160, 190].map((x) => `<circle cx="${x}" cy="128" r="10" fill="${C.ink}"/><circle cx="${x}" cy="128" r="4" fill="${C.gold}"/>`).join('')}
    <text x="130" y="110" text-anchor="middle" font-family="Georgia,serif" font-size="9" letter-spacing="2" fill="${C.paper}">HUDSON</text>`);
}

export function trees(seed = 3, count = 7) {
  const r = rng(seed);
  let b = '';
  for (let i = 0; i < count; i++) {
    const x = 16 + i * (368 / count) + r() * 14, h = 70 + r() * 60, w = h * 0.5, y = 160 - h;
    const col = r() < 0.5 ? C.ever : C.ever2;
    b += `<rect x="${x - 3}" y="150" width="6" height="12" fill="#4a3a2a"/>`;
    for (let k = 0; k < 3; k++) {
      const ty = y + k * h * 0.26, tw = w * (0.55 + k * 0.25);
      b += `<path d="M${x} ${ty} L${x + tw / 2} ${ty + h * 0.42} L${x - tw / 2} ${ty + h * 0.42}Z" fill="${col}"/>`;
      b += `<path d="M${x} ${ty} L${x + tw * 0.18} ${ty + h * 0.15} L${x - tw * 0.18} ${ty + h * 0.15}Z" fill="${C.snow}"/>`;
    }
  }
  return wrap(400, 165, b);
}

export function pinTag(label: string, sub: string) {
  return wrap(220, 90, `
    <rect x="4" y="4" width="212" height="70" rx="8" fill="${C.paper}" stroke="${C.ink}" stroke-width="2"/>
    <path d="M100 74 L110 88 L120 74Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="2"/>
    <rect x="96" y="70" width="28" height="6" fill="${C.paper}"/>
    <text x="110" y="36" text-anchor="middle" font-family="Georgia,serif" font-size="22" font-style="italic" fill="${C.ink}">${xml(label)}</text>
    <text x="110" y="60" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="14" font-weight="600" fill="${C.ever}">${xml(sub)}</text>`);
}

export function titleCard(eyebrow: string, title: string, sub: string) {
  return wrap(300, 120, `
    <rect x="2" y="2" width="296" height="116" rx="6" fill="${C.paper}" stroke="${C.gold}" stroke-width="2"/>
    <rect x="9" y="9" width="282" height="102" rx="4" fill="none" stroke="${C.gold}" stroke-width=".8"/>
    <text x="150" y="36" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="11" letter-spacing="3" fill="${C.ever}">${xml(eyebrow.toUpperCase())}</text>
    <text x="150" y="72" text-anchor="middle" font-family="Georgia,serif" font-size="30" font-style="italic" fill="${C.ink}">${xml(title)}</text>
    <text x="150" y="98" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="13" fill="${C.ink2}">${xml(sub)}</text>`);
}

export function svgUrl(svg: string) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
