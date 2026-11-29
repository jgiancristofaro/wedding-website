// @ts-nocheck
// Shuttle simulation shared by the 2D fold-out map and the 3D town.
// Ported from jgiancristofaro/wedding-shuttles (guest service only).
import { DAYS, PLACES, mins, fmt } from '../data/shuttles';

// ---- Map geometry (schematic; Hudson's grid straightened, Coxsackie drive compressed) ----
export const COLS = { F: 300, 1: 360, 2: 420, 3: 480, 4: 540, 5: 600, 6: 660, 7: 720 };
export const ROWS = { N: 180, C: 240, W: 300, U: 360, A: 420, Wa: 480 };
export const N = {};
Object.keys(COLS).forEach((c) => { Object.keys(ROWS).forEach((r) => { N[c + r] = [COLS[c], ROWS[r]]; }); });
Object.assign(N, {
  caboose: [300, 330], basilica: [300, 392], maker: [497, 300], navigator: [450, 420],
  stmarys: [570, 420], pocketbook: [640, 180], whaler: [632, 300],
  depot: [58, 60], voco: [110, 98], c1: [134, 150], c2: [144, 300], c3: [124, 450], wb: [142, 592], eb: [292, 604], e1: [334, 545],
});
export const STREETS = [
  ['FW', 'caboose', 'FU', 'basilica', 'FA'],
  ['FW', '1W', '2W', '3W', 'maker', '4W', '5W', 'whaler', '6W', '7W'],
  ['1C', '2C', '3C', '4C', '5C', '6C', '7C'],
  ['FU', '1U', '2U', '3U', '4U', '5U', '6U', '7U'],
  ['FA', '1A', '2A', 'navigator', '3A', '4A', 'stmarys', '5A', '6A', '7A'],
  ['1Wa', '2Wa', '3Wa', '4Wa', '5Wa', '6Wa', '7Wa'],
  ['4N', '5N', 'pocketbook', '6N', '7N'],
];
[1, 2, 3, 4, 5, 6, 7].forEach((c) => { STREETS.push((c >= 4 ? [c + 'N'] : []).concat([c + 'C', c + 'W', c + 'U', c + 'A', c + 'Wa'])); });
export const HIGHWAY = [['depot', 'voco', 2], ['voco', 'c1', 3], ['c1', 'c2', 6], ['c2', 'c3', 5], ['c3', 'wb', 5], ['wb', 'eb', 2], ['eb', 'e1', 2], ['e1', '1Wa', 2]];

const ADJ = {};
function link(a, b, w) { (ADJ[a] = ADJ[a] || []).push([b, w]); (ADJ[b] = ADJ[b] || []).push([a, w]); }
function dist(a, b) { return Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]); }
STREETS.forEach((s) => { for (let i = 1; i < s.length; i++) link(s[i - 1], s[i], dist(s[i - 1], s[i]) / 50); });
HIGHWAY.forEach((h) => link(h[0], h[1], h[2]));

const routeCache = {};
export function route(a, b) {
  const key = a + '>' + b;
  if (routeCache[key]) return routeCache[key];
  const d = {}, prev = {}, done = {};
  Object.keys(N).forEach((n) => { d[n] = Infinity; });
  d[a] = 0;
  for (;;) {
    let u = null;
    Object.keys(d).forEach((n) => { if (!done[n] && d[n] < Infinity && (u === null || d[n] < d[u])) u = n; });
    if (u === null || u === b) break;
    done[u] = 1;
    (ADJ[u] || []).forEach((e) => { if (d[u] + e[1] < d[e[0]]) { d[e[0]] = d[u] + e[1]; prev[e[0]] = u; } });
  }
  const nodes = [b];
  while (nodes[0] !== a) nodes.unshift(prev[nodes[0]]);
  const cum = [0];
  for (let i = 1; i < nodes.length; i++) {
    const w = (ADJ[nodes[i - 1]].filter((e) => e[0] === nodes[i])[0] || [0, 0])[1];
    cum.push(cum[i - 1] + w);
  }
  const r = { nodes, pts: nodes.map((n) => N[n]), cum, total: cum[cum.length - 1] };
  routeCache[key] = r;
  return r;
}
export function along(r, m) {
  if (r.total === 0) return r.pts[0].slice();
  m = Math.max(0, Math.min(r.total, m));
  for (let i = 1; i < r.cum.length; i++) {
    if (m <= r.cum[i]) {
      const seg = r.cum[i] - r.cum[i - 1] || 1, f = (m - r.cum[i - 1]) / seg;
      return [r.pts[i - 1][0] + (r.pts[i][0] - r.pts[i - 1][0]) * f, r.pts[i - 1][1] + (r.pts[i][1] - r.pts[i - 1][1]) * f];
    }
  }
  return r.pts[r.pts.length - 1].slice();
}

const NODE_NAMES = { depot: 'the depot' };
export function nodeName(n) { return NODE_NAMES[n] || (PLACES[n] ? PLACES[n].name : n); }
export function expand(p) {
  if (p === 'warren') return ['whaler', 'maker'];
  if (p === 'hudson') return ['navigator', 'maker', 'whaler', 'pocketbook'];
  return [p];
}

// Leave-depot windows from the Coxsackie Transport reservations (guest service only).
const DEPOT = {
  friday: { s1: [['17:15', '22:45']], s2: [['20:30', '22:30']], s3: [['17:30', '23:30']] },
  saturday: {
    s1: [['11:00', '16:30'], ['20:30', '23:59']],
    s2: [['11:00', '16:30'], ['20:30', '23:59']],
    s3: [['11:00', '16:30'], ['20:30', '23:59']],
  },
};
export const CAPTIONS = {
  friday: [['0:00', 'Shuttles are at the depot in Coxsackie'], ['17:30', 'Coxsackie guests board at voco'], ['18:00', 'Hudson guests head to The Caboose'],
    ['18:45', 'Welcome dinner at The Caboose'], ['21:00', 'Rides home from The Caboose'], ['22:30', 'Last rides home; shuttles head back to the depot']],
  saturday: [['0:00', 'Shuttles are at the depot in Coxsackie'], ['11:00', 'Shuttles leave the depot'], ['11:20', "Guests head to St. Mary's"], ['12:30', "Ceremony at St. Mary's"],
    ['14:00', 'Guests head to the Basilica or back to their hotels'], ['15:00', 'Final runs to the Basilica'], ['16:00', 'Reception. Shuttles off until evening'],
    ['20:30', 'Shuttles head back to Hudson'], ['21:00', 'Rides home from the Basilica'], ['23:00', 'Last rides home']],
};
export const MARKS = {
  friday: [['17:30', 'voco boards'], ['18:30', 'Dinner'], ['21:00', 'Rides home']],
  saturday: [['12:30', 'Ceremony'], ['14:00', 'Basilica'], ['21:00', 'Rides home']],
};

// ---- Simulation: turn each vehicle's legs into timed move/stay segments ----
function rideStops(l) {
  const st = [];
  function add(list, pu) {
    list.forEach((x) => {
      expand(x[0]).forEach((n, i) => {
        const t = i === 0 && x[1] ? mins(x[1]) : null, dep = i === 0 && x[2] ? mins(x[2]) : null;
        const last = st[st.length - 1];
        if (last && last.n === n) { if (t !== null && last.t === null) last.t = t; return; }
        st.push({ n, t, dep, pu, place: x[0] });
      });
    });
  }
  add(l.from, true); add(l.to, false);
  if (st[st.length - 1].t === null) st[st.length - 1].t = l.e;
  let i = 0;
  while (i < st.length - 1) {
    let j = i + 1;
    while (st[j].t === null) j++;
    if (j > i + 1) {
      const legs = []; let tot = 0;
      for (let k = i; k < j; k++) { const m = route(st[k].n, st[k + 1].n).total + 1; legs.push(m); tot += m; }
      let acc = 0;
      for (let k = i + 1; k < j; k++) { acc += legs[k - i - 1]; st[k].t = st[i].t + (st[j].t - st[i].t) * acc / tot; }
    }
    i = j;
  }
  return st;
}
function loopStops(l) {
  const st = [];
  [[l.from, true], [l.to, false]].forEach((g) => {
    g[0].forEach((x) => {
      expand(x[0]).forEach((n) => {
        if (st.length && st[st.length - 1].n === n) return;
        st.push({ n, pu: g[1], place: x[0] });
      });
    });
  });
  return st;
}
function buildVehicle(day, v) {
  const legs = DAYS[day].legs.filter((l) => l.v === v && l.kind !== 'hold');
  const segs = [];
  DEPOT[day][v].forEach((w) => {
    const w0 = mins(w[0]), w1 = mins(w[1]);
    let cur = { n: 'depot', t: w0 };
    legs.filter((l) => l.s >= w0 && l.s <= w1).forEach((l) => {
      const st = l.kind === 'ride' ? rideStops(l) : loopStops(l);
      cur = deadhead(segs, cur, st[0].n, l.s);
      cur = l.kind === 'ride' ? runRide(segs, st, l) : runLoop(segs, st, l, cur);
    });
    const r = route(cur.n, 'depot');
    segs.push({ kind: 'move', t0: cur.t, t1: cur.t + r.total, r, carrying: false, to: 'depot', back: true });
  });
  return segs;
}
function deadhead(segs, cur, n, t) {
  if (cur.n === n) {
    if (cur.t < t) segs.push({ kind: 'stay', n, t0: cur.t, t1: t });
    return { n, t: Math.max(cur.t, t) };
  }
  const r = route(cur.n, n);
  const dep = cur.n === 'depot' ? cur.t : Math.max(cur.t, t - r.total);
  const arr = Math.max(dep + 0.3, Math.min(dep + r.total, t));
  if (cur.t < dep) segs.push({ kind: 'stay', n: cur.n, t0: cur.t, t1: dep });
  segs.push({ kind: 'move', t0: dep, t1: arr, r, carrying: false, to: n });
  if (arr < t) segs.push({ kind: 'stay', n, t0: arr, t1: t, waitFor: true });
  return { n, t: Math.max(arr, t) };
}
function runRide(segs, st, l) {
  let end = st[0].t;
  for (let i = 0; i < st.length; i++) {
    const s = st[i], nx = st[i + 1];
    const dwellEnd = s.dep != null ? s.dep : nx ? s.t + Math.min(1.5, 0.35 * Math.max(0.2, nx.t - s.t)) : s.t + 1.5;
    segs.push({ kind: 'stay', n: s.n, t0: s.t, t1: dwellEnd, stop: s.pu ? 'pu' : 'do', leg: l });
    if (nx) {
      const t1 = Math.max(nx.t, dwellEnd + 0.3);
      segs.push({ kind: 'move', t0: dwellEnd, t1, r: route(s.n, nx.n), carrying: true, to: nx.n, leg: l });
      nx.t = t1;
    }
    end = dwellEnd;
  }
  return { n: st[st.length - 1].n, t: end };
}
function runLoop(segs, st, l, cur) {
  const dwell = 1.5; let out = 0;
  for (let i = 1; i < st.length; i++) out += route(st[i - 1].n, st[i].n).total;
  let anchor = null;
  l.to.forEach((x) => { if (x[1]) anchor = mins(x[1]); });
  const factor = anchor ? Math.max(1, Math.min(3, (anchor - l.s - dwell * (st.length - 1)) / (out || 1))) : 1.8;
  let t = Math.max(cur.t, l.s), at = st[0].n;
  for (;;) {
    for (let i = 0; i < st.length; i++) {
      segs.push({ kind: 'stay', n: st[i].n, t0: t, t1: t + dwell, stop: st[i].pu ? 'pu' : 'do', leg: l });
      t += dwell; at = st[i].n;
      if (i < st.length - 1) {
        const r = route(st[i].n, st[i + 1].n), d = r.total * factor;
        segs.push({ kind: 'move', t0: t, t1: t + d, r, carrying: true, to: st[i + 1].n, leg: l });
        t += d;
      }
    }
    const back = route(at, st[0].n), db = back.total * factor * 0.8;
    if (t + db > l.e) break;
    segs.push({ kind: 'move', t0: t, t1: t + db, r: back, carrying: false, to: st[0].n, leg: l, returning: true });
    t += db; at = st[0].n;
  }
  return { n: at, t };
}

export const SIM = {};
Object.keys(DAYS).forEach((d) => {
  const vs = {};
  DAYS[d].vehicles.forEach((v) => { vs[v] = buildVehicle(d, v); });
  let t0 = Infinity, t1 = 0;
  Object.keys(vs).forEach((v) => { vs[v].forEach((s) => { t0 = Math.min(t0, s.t0); t1 = Math.max(t1, s.t1); }); });
  const here = {};
  Object.keys(vs).forEach((v) => {
    vs[v].forEach((s) => {
      if (s.kind !== 'stay' || !s.stop || !PLACES[s.n] || PLACES[s.n].kind !== 'venue') return;
      const h = here[s.n] = here[s.n] || [Infinity, 0];
      if (s.stop === 'do') h[0] = Math.min(h[0], s.t0);
      if (s.stop === 'pu') h[1] = Math.max(h[1], s.t1);
    });
  });
  SIM[d] = { vs, start: Math.floor((t0 - 10) / 15) * 15, end: Math.ceil((t1 + 5) / 15) * 15, here };
});
export const SIM_RANGE = { friday: [SIM.friday.start, SIM.friday.end], saturday: [SIM.saturday.start, SIM.saturday.end] };

export function ease(f) { return f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f); }
export function stateAt(segs, t) {
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (t >= s.t0 && t < s.t1) {
      if (s.kind === 'stay') return { seg: s, i, pos: N[s.n].slice(), moving: false };
      const f = ease((t - s.t0) / (s.t1 - s.t0));
      const p = along(s.r, f * s.r.total); let p2 = along(s.r, Math.min(s.r.total, f * s.r.total + 0.15));
      if (p2[0] === p[0] && p2[1] === p[1]) p2 = along(s.r, s.r.total);
      return { seg: s, i, pos: p, moving: true, ang: Math.atan2(p2[1] - p[1], p2[0] - p[0]), m: f * s.r.total };
    }
  }
  return null;
}


const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function holdNote(day, v, t) {
  const h = DAYS[day].legs.filter((l) => l.v === v && l.kind === 'hold' && t >= l.s && t < l.e)[0];
  return h ? h.note : null;
}

/** Human status for a vehicle at time t (HTML-escaped; may contain a <span class="pill">). */
export function vehicleStatus(day, v, st, t) {
  const segs = SIM[day].vs[v];
  if (!st) {
    const nextLeave = segs.filter((s) => s.t0 > t)[0];
    const any = segs.some((s) => s.t1 <= t);
    if (nextLeave) return { off: true, text: any ? 'Off duty at the depot' : 'At the depot in Coxsackie', next: 'Leaves at ' + fmt(Math.round(nextLeave.t0)) };
    return { off: true, text: 'Done for the day', next: '' };
  }
  const s = st.seg; let text;
  if (s.kind === 'move') {
    if (s.back) text = 'Heading back to the depot';
    else if (s.carrying) text = '<span class="pill">On board</span>Taking guests to ' + esc(nodeName(s.to));
    else if (s.returning) text = 'Heading back to ' + esc(nodeName(s.to)) + ' for more guests';
    else text = 'Driving to ' + esc(nodeName(s.to));
  } else if (s.stop === 'pu') text = 'Picking up guests at ' + esc(nodeName(s.n));
  else if (s.stop === 'do') text = 'Dropping off at ' + esc(nodeName(s.n));
  else text = esc(holdNote(day, v, t) || 'Waiting') + ' · ' + esc(nodeName(s.n));
  let nx = null;
  for (let i = st.i + 1; i < segs.length; i++) if (segs[i].kind === 'stay' && segs[i].stop) { nx = segs[i]; break; }
  const next = nx ? 'Next: ' + (nx.stop === 'pu' ? 'pick up at ' : 'drop off at ') + nodeName(nx.n) + ' · ' + fmt(Math.round(nx.t0)) : '';
  return { off: false, text, next };
}
