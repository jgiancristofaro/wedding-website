// @ts-nocheck
// Animated schematic shuttle map, ported from jgiancristofaro/wedding-shuttles (index.html, second script).
// Changes from the original: guest service only (no wedding-party runs, no black car), mounted
// into React-owned elements, and listeners scoped to the map instead of the whole document.
import { DAYS, VEH, mins, fmt } from '../../data/shuttles';
import { N, COLS, ROWS, STREETS, SIM, CAPTIONS, MARKS, stateAt, vehicleStatus } from '../../lib/shuttleSim';
export { SIM_RANGE } from '../../lib/shuttleSim';

const NS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function roundelHtml(v) {
  const V = VEH[v];
  return `<span class="roundel" style="--vc:${V.color}" aria-label="${V.label}">${V.mark}</span>`;
}

export interface MapEls {
  svg: SVGSVGElement; box: HTMLElement; scrub: HTMLInputElement; clock: HTMLElement; caption: HTMLElement;
  playBtn: HTMLButtonElement; fleetLive: HTMLElement; marks: HTMLElement; startLbl: HTMLElement; endLbl: HTMLElement;
}

export function createShuttleMap(E: MapEls, opts: { day: 'friday' | 'saturday'; t?: number | null; onState?: (s) => void }) {
  const { svg, box, scrub, clock, caption, playBtn, fleetLive } = E;
  function el(tag, attrs, parent, text?) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  svg.innerHTML = '';
  const world = el('g', {}, svg);
  el('rect', { x: -2000, y: -2000, width: 5000, height: 5000, fill: 'var(--m-land)' }, world);
  el('path', { class: 'water', d: 'M190,-2000 L262,-2000 C262,0 268,80 258,180 C246,300 270,380 262,480 C254,580 266,640 262,2000 L178,2000 C178,640 190,560 196,470 C204,360 176,280 186,180 C196,80 190,0 190,-2000 Z' }, world);
  const blocks = el('g', {}, world);
  const cols = ['F', 1, 2, 3, 4, 5, 6, 7], rows = ['C', 'W', 'U', 'A', 'Wa'];
  for (let ci = 1; ci < cols.length; ci++) {
    for (let ri = 0; ri < rows.length - 1; ri++) {
      const x0 = COLS[cols[ci - 1]], x1 = COLS[cols[ci]], y0 = ROWS[rows[ri]], y1 = ROWS[rows[ri + 1]];
      if (cols[ci - 1] === 'F' && (rows[ri] === 'C' || rows[ri] === 'A')) continue;
      el('rect', { class: 'block', x: x0 + 8, y: y0 + 8, width: x1 - x0 - 16, height: y1 - y0 - 16, rx: 3 }, blocks);
    }
  }
  [[488, 188, 44, 44], [548, 188, 44, 44], [608, 188, 44, 44], [668, 188, 44, 44], [728, 188, 46, 44], [728, 248, 46, 44], [728, 308, 46, 44], [728, 368, 46, 44], [728, 428, 46, 44]].forEach((b, i) => {
    el('rect', { class: i === 1 ? 'park' : 'block', x: b[0], y: b[1], width: b[2], height: b[3], rx: 3 }, blocks);
  });
  [[20, 76, 70, 14], [70, 112, 30, 40], [22, 112, 40, 40], [150, 70, 30, 60]].forEach((b) => {
    el('rect', { class: 'block', x: b[0], y: b[1], width: b[2], height: b[3], rx: 3 }, blocks);
  });
  const roadsCase = el('g', {}, world), roads = el('g', {}, world);
  const poly = (ids) => ids.map((n, i) => (i ? 'L' : 'M') + N[n][0] + ',' + N[n][1]).join(' ');
  const hwyD = poly(['depot', 'voco', 'c1', 'c2', 'c3', 'wb', 'eb', 'e1', '1Wa']);
  el('path', { class: 'hwy-case', d: hwyD, 'stroke-width': 15 }, roadsCase);
  el('path', { class: 'hwy', d: hwyD, 'stroke-width': 11 }, roads);
  STREETS.forEach((s) => {
    const d = poly(s);
    el('path', { class: 'road-case', d, 'stroke-width': 11 }, roadsCase);
    el('path', { class: 'road', d, 'stroke-width': 8 }, roads);
  });
  ['M18,98 L180,98', 'M66,60 L66,170'].forEach((p) => {
    el('path', { class: 'road-case', d: p, 'stroke-width': 9 }, roadsCase);
    el('path', { class: 'road', d: p, 'stroke-width': 6 }, roads);
  });
  const labels = el('g', {}, world);
  [['Warren St', 690, 294], ['Union St', 690, 354], ['Allen St', 390, 414], ['Columbia St', 690, 234], ['Washington St', 700, 174]].forEach((l) => {
    el('text', { class: 'lbl-street', x: l[1], y: l[2], 'text-anchor': 'middle' }, labels, l[0]);
  });
  ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th'].forEach((s, i) => {
    el('text', { class: 'lbl-street', x: COLS[i + 1], y: 504, 'text-anchor': 'middle' }, labels, s);
  });
  el('text', { class: 'lbl-street', x: 0, y: 0, transform: 'translate(292,370) rotate(-90)', 'text-anchor': 'middle' }, labels, 'Front St');
  el('text', { class: 'lbl-water', x: 0, y: 0, transform: 'translate(226,340) rotate(-86)', 'text-anchor': 'middle' }, labels, 'HUDSON RIVER');
  el('text', { class: 'lbl-town', x: 400, y: 206, 'text-anchor': 'middle' }, labels, 'HUDSON');
  el('text', { class: 'lbl-town', x: 100, y: 34, 'text-anchor': 'middle' }, labels, 'COXSACKIE');
  el('text', { class: 'lbl-town', x: 70, y: 600, 'text-anchor': 'middle' }, labels, 'CATSKILL');
  el('text', { class: 'lbl-note', x: 220, y: 632, 'text-anchor': 'middle' }, labels, 'Rip Van Winkle Bridge');
  el('text', { class: 'lbl-note', x: 0, y: 0, transform: 'translate(160,380) rotate(-90)', 'text-anchor': 'middle' }, labels, 'Route 9W · about 30 min');
  el('text', { class: 'lbl-street', x: 744, y: 324, 'text-anchor': 'middle' }, labels, 'Park');

  const routesLayer = el('g', {}, world);
  const pinsLayer = el('g', {}, world);
  const vehLayer = el('g', {}, world);

  const PIN_DEFS = [
    ['depot', 'Depot', 'stay', 'above'], ['voco', 'voco', 'stay', 'right'],
    ['pocketbook', 'Pocketbook', 'stay', 'above'], ['navigator', 'Navigator', 'stay', 'below'], ['maker', 'The Maker', 'stay', 'above'],
    ['whaler', 'Hudson Whaler', 'stay', 'above'],
    ['stmarys', "St. Mary's", 'venue', 'below'], ['caboose', 'The Caboose', 'venue', 'right'], ['basilica', 'Basilica Hudson', 'venue', 'right'],
  ];
  const pins = {};
  PIN_DEFS.forEach((p) => {
    const g = el('g', { class: 'pin pin-' + p[2] }, pinsLayer);
    const color = p[2] === 'venue' ? 'var(--m-pin-venue)' : 'var(--m-pin-stay)';
    el('circle', { class: 'pin-here', r: 15, fill: color, 'fill-opacity': 0.22 }, g);
    el('circle', { class: 'pin-ring', r: 12, stroke: color, 'stroke-width': 2.5, style: 'transform-box: fill-box; transform-origin: center' }, g);
    el('circle', { class: 'pin-dot', r: 7, fill: p[0] === 'depot' ? 'var(--m-label)' : color, 'stroke-width': 2 }, g);
    const pos = { right: [12, 4, 'start'], left: [-12, 4, 'end'], below: [0, 22, 'middle'], above: [0, -13, 'middle'] }[p[3]];
    const lbl = el('text', { class: 'pin-lbl', x: pos[0], y: pos[1], 'text-anchor': pos[2] }, g, p[1]);
    const sub = el('text', { class: 'pin-sub', x: pos[0], y: pos[1] + 13, 'text-anchor': pos[2], style: 'fill:' + color }, g, '');
    pins[p[0]] = { g, lbl, sub, kind: p[2] };
  });

  const vehEls = {};
  Object.keys(VEH).forEach((v) => {
    const V = VEH[v];
    const g = el('g', { class: 'veh', 'data-follow': v, opacity: 0 }, vehLayer);
    const rt = el('path', { class: 'route-line', stroke: V.color, 'stroke-width': 4 }, routesLayer);
    el('ellipse', { class: 'veh-shadow', cx: 0, cy: 3, rx: 12, ry: 6 }, g);
    const ring = el('circle', { class: 'veh-ring', r: 16.5, stroke: V.color, 'stroke-width': 3.5, opacity: 0 }, g);
    const arrow = el('path', { d: 'M17,0 L10,-6 L10,6 Z', fill: V.color, opacity: 0 }, g);
    el('circle', { class: 'veh-body', r: 11.5, fill: V.color, 'stroke-width': 2.5 }, g);
    el('text', { class: 'veh-num', x: 0, y: 0.5 }, g, V.mark);
    vehEls[v] = { g, ring, arrow, route: rt, x: null, y: null };
  });

  // ---- UI state ----
  const START_T = { friday: mins('17:25'), saturday: mins('11:50') };
  const ui = { day: opts.day, t: START_T[opts.day], playing: false, speed: 6, cam: 'auto', follow: null, box: null, last: 0 };
  let rowEls = {};
  let raf = 0, alive = true;

  function emit() { opts.onState && opts.onState({ day: ui.day, playing: ui.playing, cam: ui.cam, follow: ui.follow, speed: ui.speed }); }

  function setDay(d, t?) {
    ui.day = d;
    const S = SIM[d];
    scrub.min = S.start; scrub.max = S.end;
    ui.t = t != null && t >= S.start && t <= S.end ? t : START_T[d];
    E.startLbl.textContent = fmt(S.start);
    E.endLbl.textContent = fmt(S.end);
    let lastP = -100, row = 0;
    E.marks.innerHTML = MARKS[d].map((m) => {
      const p = (mins(m[0]) - S.start) / (S.end - S.start) * 100;
      row = p - lastP < 20 ? 1 - row : 0;
      lastP = p;
      return '<button class="scrub-mark' + (row ? ' up' : '') + '" data-jump="' + mins(m[0]) + '" style="left:' + p + '%">' + esc(m[1]) + '</button>';
    }).join('');
    Object.keys(vehEls).forEach((v) => { vehEls[v].x = null; });
    if (ui.follow && DAYS[d].vehicles.indexOf(ui.follow) < 0) ui.follow = null;
    fleetLive.innerHTML = DAYS[d].vehicles.map((v) => {
      const V = VEH[v];
      return '<button class="lv" data-follow="' + v + '" style="--vc:' + V.color + '" aria-pressed="false">' + roundelHtml(v) +
        '<span><span class="lv-name">' + V.label + '<small>' + V.seats + ' seats</small></span><span class="lv-status"></span><span class="lv-next"></span></span></button>';
    }).join('');
    rowEls = {};
    fleetLive.querySelectorAll('.lv').forEach((b) => {
      rowEls[b.dataset.follow] = { b, st: b.querySelector('.lv-status'), nx: b.querySelector('.lv-next'), cache: '' };
    });
    emit();
  }

  function status(v, st, t) { return vehicleStatus(ui.day, v, st, t); }
  function captionAt(t) {
    let c = '';
    CAPTIONS[ui.day].forEach((x) => { if (mins(x[0]) <= t) c = x[1]; });
    return c;
  }

  const BOX = { hudson: [262, 112, 506, 408], all: [-10, -70, 810, 720] };
  function fit(b) {
    const W = box.clientWidth || 800, H = box.clientHeight || 500, A = W / H;
    let w = b[2], h = b[3]; const cx = b[0] + w / 2, cy = b[1] + h / 2;
    if (w / h < A) w = h * A; else h = w / A;
    return [cx - w / 2, cy - h / 2, w, h];
  }

  function frame(now) {
    if (!alive) return;
    const dt = ui.last ? Math.min(0.1, (now - ui.last) / 1000) : 0;
    ui.last = now;
    const S = SIM[ui.day];
    if (ui.playing) {
      ui.t += dt * ui.speed;
      const anyOn = DAYS[ui.day].vehicles.some((v) => stateAt(S.vs[v], ui.t));
      if (!anyOn) {
        let nxt = Infinity;
        DAYS[ui.day].vehicles.forEach((v) => { S.vs[v].forEach((s) => { if (s.t0 > ui.t) nxt = Math.min(nxt, s.t0); }); });
        if (nxt < Infinity) ui.t = nxt;
      }
      if (ui.t >= S.end) { ui.t = S.end; setPlaying(false); }
    }
    // Skip work when the map is off-screen and nothing is playing.
    if (ui.playing || visible || !dt) render(dt);
    raf = requestAnimationFrame(frame);
  }

  function render(dt) {
    const S = SIM[ui.day], t = ui.t;
    if (!scrub.matches(':active')) scrub.value = String(t);
    clock.textContent = fmt(Math.floor(t));
    const cap = captionAt(t);
    if (caption.textContent !== cap) caption.textContent = cap;

    const states = {}, vis = [];
    Object.keys(vehEls).forEach((v) => {
      const on = DAYS[ui.day].vehicles.indexOf(v) >= 0;
      states[v] = on ? stateAt(S.vs[v], t) : null;
      if (states[v]) vis.push(v);
    });

    let target;
    if (ui.follow && states[ui.follow]) {
      const fp = states[ui.follow].pos;
      target = fp[0] < 250 ? [fp[0] - 260, fp[1] - 200, 520, 400] : [fp[0] - 250, fp[1] - 160, 500, 320];
    } else if (ui.cam === 'all') target = BOX.all;
    else if (ui.cam === 'hudson') target = BOX.hudson;
    else target = vis.some((v) => states[v].pos[0] < 262 || states[v].pos[1] > 540) ? BOX.all : BOX.hudson;
    target = fit(target);
    if (!ui.box) ui.box = target.slice();
    const k = dt ? 1 - Math.pow(0.02, dt) : 1;
    for (let i = 0; i < 4; i++) ui.box[i] += (target[i] - ui.box[i]) * k;
    svg.setAttribute('viewBox', ui.box.map((n) => n.toFixed(2)).join(' '));
    const sc = ui.box[2] / (box.clientWidth || 800);
    world.style.fontSize = (12 * sc) + 'px';
    const far = sc > 1.4;

    const waiting = {};
    Object.keys(S.vs).forEach((v) => {
      S.vs[v].forEach((s) => { if (s.kind === 'stay' && s.stop === 'pu' && t >= s.t0 - 12 && t < s.t1) waiting[s.n] = 1; });
    });
    Object.keys(pins).forEach((n) => {
      const p = pins[n], P = N[n];
      p.g.setAttribute('transform', 'translate(' + P[0] + ',' + P[1] + ') scale(' + sc + ')');
      p.g.classList.toggle('waiting', !!waiting[n]);
      const h = S.here[n], isHere = h && t >= h[0] && t < h[1];
      p.g.classList.toggle('here', !!isHere);
      const subText = isHere ? 'Guests here' : waiting[n] && p.kind !== 'venue' ? 'Guests waiting' : '';
      if (p.sub.textContent !== subText) p.sub.textContent = subText;
      const hide = far && n !== 'voco' && n !== 'depot';
      p.lbl.style.display = hide ? 'none' : '';
      p.sub.style.display = hide ? 'none' : '';
    });

    const pos = {};
    vis.forEach((v) => { pos[v] = states[v].pos.slice(); });
    const minD = 22 * sc;
    for (let a = 0; a < vis.length; a++) {
      const cluster = [vis[a]];
      for (let b = a + 1; b < vis.length; b++) {
        const pa = states[vis[a]].pos, pb = states[vis[b]].pos;
        if (Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) < minD) cluster.push(vis[b]);
      }
      if (cluster.length > 1 && !cluster.some((c) => pos[c].spread)) {
        let cx = 0, cy = 0;
        cluster.forEach((c) => { cx += states[c].pos[0]; cy += states[c].pos[1]; });
        cx /= cluster.length; cy /= cluster.length;
        cluster.forEach((c, i) => {
          const ang = -Math.PI / 2 + i * 2 * Math.PI / cluster.length;
          pos[c] = [cx + Math.cos(ang) * 15 * sc, cy + Math.sin(ang) * 15 * sc];
          pos[c].spread = true;
        });
      }
    }
    Object.keys(vehEls).forEach((v) => {
      const V = vehEls[v], st = states[v];
      if (!st) {
        V.g.setAttribute('opacity', 0); V.g.style.pointerEvents = 'none'; V.route.setAttribute('d', ''); V.x = null;
        return;
      }
      const p = pos[v];
      if (V.x === null || !dt) { V.x = p[0]; V.y = p[1]; }
      else { const kk = 1 - Math.pow(0.0005, dt); V.x += (p[0] - V.x) * kk; V.y += (p[1] - V.y) * kk; }
      V.g.setAttribute('opacity', 1);
      V.g.style.pointerEvents = '';
      V.g.setAttribute('transform', 'translate(' + V.x.toFixed(2) + ',' + V.y.toFixed(2) + ') scale(' + sc + ')');
      V.arrow.setAttribute('opacity', st.moving ? 1 : 0);
      if (st.moving) V.arrow.setAttribute('transform', 'rotate(' + (st.ang * 180 / Math.PI).toFixed(1) + ')');
      V.ring.setAttribute('opacity', st.moving && st.seg.carrying ? 0.55 : 0);
      if (st.moving && !st.seg.back) {
        const r = st.seg.r, pts = [st.pos];
        for (let j = 0; j < r.cum.length; j++) if (r.cum[j] > st.m) pts.push(r.pts[j]);
        V.route.setAttribute('d', pts.map((q, j) => (j ? 'L' : 'M') + q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' '));
        V.route.setAttribute('stroke-width', 5 * sc);
        V.route.setAttribute('stroke-dasharray', st.seg.carrying ? 'none' : (6 * sc) + ' ' + (6 * sc));
        V.route.style.opacity = ui.follow && ui.follow !== v ? 0.2 : 0.75;
      } else V.route.setAttribute('d', '');
      V.g.style.opacity = ui.follow && ui.follow !== v ? 0.45 : 1;
    });
    if (ui.follow && vehEls[ui.follow]) vehLayer.appendChild(vehEls[ui.follow].g);

    DAYS[ui.day].vehicles.forEach((v) => {
      const R = rowEls[v];
      if (!R) return;
      const s = status(v, states[v], t), key = s.text + '|' + s.next + '|' + s.off + '|' + (ui.follow === v);
      if (R.cache === key) return;
      R.cache = key;
      R.st.innerHTML = s.text;
      R.nx.textContent = s.next;
      R.b.classList.toggle('off', s.off);
      R.b.setAttribute('aria-pressed', ui.follow === v ? 'true' : 'false');
    });
  }

  function setPlaying(on) {
    ui.playing = on;
    playBtn.classList.toggle('on', on);
    playBtn.setAttribute('aria-label', on ? 'Pause' : 'Play');
    emit();
  }
  function setCam(c) { ui.cam = c; ui.follow = null; emit(); }

  const onPlay = () => {
    if (!ui.playing && ui.t >= SIM[ui.day].end - 0.5) ui.t = SIM[ui.day].start;
    setPlaying(!ui.playing);
  };
  const onScrub = () => { ui.t = +scrub.value; };
  const onClick = (ev) => {
    const tg = ev.target.closest('[data-jump],[data-follow]');
    if (!tg) {
      if (ev.currentTarget === svg && ui.follow) { ui.follow = null; emit(); }
      return;
    }
    if (tg.dataset.jump) ui.t = +tg.dataset.jump;
    else if (tg.dataset.follow) { ui.follow = ui.follow === tg.dataset.follow ? null : tg.dataset.follow; emit(); }
  };
  playBtn.addEventListener('click', onPlay);
  scrub.addEventListener('input', onScrub);
  svg.addEventListener('click', onClick);
  fleetLive.addEventListener('click', onClick);
  E.marks.addEventListener('click', onClick);

  let visible = true;
  const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { rootMargin: '100px' });
  io.observe(box);

  setDay(opts.day, opts.t);
  render(0);
  raf = requestAnimationFrame(frame);

  return {
    setDay: (d, t?) => setDay(d, t),
    setCam,
    setSpeed: (s) => { ui.speed = s; emit(); },
    jump: (t) => { ui.t = t; },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      playBtn.removeEventListener('click', onPlay);
      scrub.removeEventListener('input', onScrub);
      svg.removeEventListener('click', onClick);
      fleetLive.removeEventListener('click', onClick);
      E.marks.removeEventListener('click', onClick);
    },
  };
}
