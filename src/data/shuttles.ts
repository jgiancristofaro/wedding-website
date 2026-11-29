// Shuttle schedule ported from jgiancristofaro/wedding-shuttles (Coxsackie Transport, schedule of Oct 20, 2026).
// Guest service only: wedding-party runs and the private black car are intentionally left out.

export type DayKey = 'friday' | 'saturday';
export type PlaceId =
  | 'voco' | 'pocketbook' | 'navigator' | 'maker' | 'whaler' | 'warren'
  | 'stmarys' | 'caboose' | 'basilica' | 'hudson';
export type VehId = 's1' | 's2' | 's3';

export interface Place {
  name: string;
  short: string;
  addr?: string;
  kind?: 'stay' | 'venue';
  note?: string;
  near?: PlaceId;
  nearNote?: string;
}

export const PLACES: Record<PlaceId, Place> = {
  voco: { name: 'voco James Newbury Hotel', short: 'voco (Coxsackie)', addr: '60 S River St, Coxsackie', kind: 'stay', note: 'About 30 minutes from Hudson.' },
  pocketbook: { name: 'Pocketbook Hudson', short: 'Pocketbook', addr: '549 Washington St, Hudson', kind: 'stay' },
  navigator: { name: 'Hudson Navigator', short: 'Navigator', addr: '251 Allen St, Hudson', kind: 'stay' },
  maker: { name: 'The Maker Hotel', short: 'The Maker', addr: '302 Warren St, Hudson', kind: 'stay', near: 'warren', nearNote: 'The Warren St shuttle stops right outside.' },
  whaler: { name: 'Hudson Whaler', short: 'Hudson Whaler', addr: '542 Warren St, Hudson', kind: 'stay', near: 'warren', nearNote: 'The Warren St shuttle stops right outside.' },
  warren: { name: 'Warren St stops', short: 'Warren St', addr: 'Outside the Hudson Whaler (542 Warren St) and The Maker (302 Warren St)', kind: 'stay', note: 'For Airbnbs and other stays in town. Walk to whichever stop is closer.' },
  stmarys: { name: "St. Mary's Church", short: "St. Mary's", addr: '429 E Allen St, Hudson', kind: 'venue' },
  caboose: { name: 'The Caboose', short: 'The Caboose', addr: '60 S Front St, Hudson', kind: 'venue' },
  basilica: { name: 'Basilica Hudson', short: 'Basilica', addr: '110 S Front St, Hudson', kind: 'venue', note: 'Shuttles drop off on the north side of the building.' },
  hudson: { name: 'Hudson accommodations', short: 'Hudson stays' },
};

export const HUDSON_STAYS: PlaceId[] = ['pocketbook', 'navigator', 'maker', 'whaler', 'warren'];

export interface Veh { label: string; mark: string; seats: number; type: string; color: string }
export const VEH: Record<VehId, Veh> = {
  s1: { label: 'Shuttle 1', mark: '1', seats: 24, type: '24-passenger coach', color: 'var(--s1)' },
  s2: { label: 'Shuttle 2', mark: '2', seats: 24, type: '24-passenger coach', color: 'var(--s2)' },
  s3: { label: 'Shuttle 3', mark: '3', seats: 36, type: '36-passenger coach', color: 'var(--s3)' },
};

// from: [place, time?, departs?]   to: [place, time?]
export type Stop = [PlaceId, string?, string?];
export interface RawLeg {
  v: VehId;
  kind: 'ride' | 'loop' | 'hold';
  from?: Stop[];
  to?: Stop[];
  start?: string;
  end?: string;
  at?: PlaceId;
  note?: string;
  /** Latest it may actually leave (for rides that can run late). */
  until?: string;
}
export interface Leg extends RawLeg {
  id: string;
  day: DayKey;
  from: Stop[];
  to: Stop[];
  s: number; // minutes after midnight
  e: number;
}

export function mins(s: string): number {
  const [h, m] = s.split(':');
  return +h * 60 + +m;
}
export function fmt(m: number, ampm = true): string {
  m = Math.round(m);
  const h = Math.floor(m / 60) % 24, mm = m % 60, ap = h >= 12 ? 'PM' : 'AM', h12 = h % 12 || 12;
  return h12 + ':' + (mm < 10 ? '0' : '') + mm + (ampm ? ' ' + ap : '');
}

interface RawDay {
  label: string;
  range: [number, number];
  vehicles: VehId[];
  legs: RawLeg[];
}

const RAW: Record<DayKey, RawDay> = {
  friday: {
    label: 'Friday, December 4',
    range: [17 * 60, 23 * 60],
    vehicles: ['s1', 's2', 's3'],
    legs: [
      { v: 's1', kind: 'ride', from: [['voco', '17:30', '17:45']], to: [['caboose', '18:15']], note: 'Boards at 5:30, departs 5:45 PM.' },
      { v: 's1', kind: 'ride', from: [['navigator', '18:20']], to: [['caboose', '18:30']] },
      { v: 's1', kind: 'hold', start: '18:30', end: '21:00', note: 'Between runs' },
      { v: 's1', kind: 'ride', from: [['caboose', '21:00']], to: [['navigator'], ['voco']], end: '22:15', until: '21:30', note: 'Leaves at 9:00 PM, possibly as late as 9:30. The only ride back to Coxsackie.' },

      { v: 's2', kind: 'loop', from: [['caboose', '21:00']], to: [['navigator'], ['maker'], ['pocketbook']], end: '22:30', note: 'Runs back and forth until 10:30 PM.' },

      { v: 's3', kind: 'ride', from: [['pocketbook', '18:00'], ['warren', '18:10']], to: [['caboose', '18:25']] },
      { v: 's3', kind: 'ride', from: [['warren', '18:35']], to: [['caboose', '18:45']], note: 'Second sweep of Warren St.' },
      { v: 's3', kind: 'hold', start: '18:45', end: '21:00', note: 'Between runs' },
      { v: 's3', kind: 'loop', from: [['caboose', '21:00']], to: [['hudson'], ['pocketbook']], end: '22:30', note: 'Runs back and forth to Hudson stays until 10:30 PM.' },
    ],
  },
  saturday: {
    label: 'Saturday, December 5',
    range: [11 * 60, 24 * 60],
    vehicles: ['s1', 's2', 's3'],
    legs: [
      { v: 's1', kind: 'loop', from: [['warren', '11:40']], to: [['stmarys']], end: '12:30', note: 'Loops until the ceremony begins. Board by 12:15 PM.' },
      { v: 's1', kind: 'hold', start: '12:30', end: '14:00', at: 'stmarys', note: 'Waits through the ceremony' },
      { v: 's1', kind: 'loop', from: [['stmarys', '14:00']], to: [['warren']], end: '15:00', note: '2–3 runs back to the Warren St stops.' },
      { v: 's1', kind: 'loop', from: [['warren', '15:00']], to: [['basilica', '15:20']], end: '16:00', note: 'First drop-off 3:20 PM, then loops until 4:00 PM.' },
      { v: 's1', kind: 'hold', start: '16:00', end: '21:00', note: 'Off until the evening' },
      { v: 's1', kind: 'loop', from: [['basilica', '21:00']], to: [['hudson']], end: '23:00', note: 'Runs back and forth to Hudson stays until 11:00 PM.' },

      { v: 's2', kind: 'ride', from: [['pocketbook', '11:40', '11:45'], ['navigator', '11:55']], to: [['stmarys', '12:05']], note: 'Departs the Pocketbook at 11:45 AM.' },
      { v: 's2', kind: 'ride', from: [['warren', '12:15']], to: [['stmarys', '12:25']] },
      { v: 's2', kind: 'hold', start: '12:25', end: '14:00', at: 'stmarys', note: 'Waits through the ceremony' },
      { v: 's2', kind: 'ride', from: [['stmarys', '14:00']], to: [['pocketbook']], end: '14:15' },
      { v: 's2', kind: 'ride', from: [['stmarys', '14:20']], to: [['hudson']], end: '14:40', note: 'Second run back to Hudson stays.' },
      { v: 's2', kind: 'loop', from: [['warren', '15:00']], to: [['basilica', '15:20']], end: '16:00', note: 'First drop-off 3:20 PM, then loops until 4:00 PM.' },
      { v: 's2', kind: 'hold', start: '16:00', end: '21:00', note: 'Off until the evening' },
      { v: 's2', kind: 'loop', from: [['basilica', '21:00']], to: [['hudson']], end: '23:00', note: 'Runs back and forth to Hudson stays until 11:00 PM.' },

      { v: 's3', kind: 'ride', from: [['voco', '11:20', '11:30']], to: [['stmarys', '12:00']], note: 'Boards at 11:20, departs 11:30 AM.' },
      { v: 's3', kind: 'ride', from: [['pocketbook', '12:10']], to: [['stmarys', '12:20']] },
      { v: 's3', kind: 'hold', start: '12:20', end: '14:00', at: 'stmarys', note: 'Waits through the ceremony' },
      { v: 's3', kind: 'ride', from: [['stmarys', '14:00']], to: [['basilica', '14:15']], note: 'Drops on the north side. Relax at the Basilica until cocktail hour. Coxsackie guests, this is your shuttle.' },
      { v: 's3', kind: 'ride', from: [['pocketbook', '15:00'], ['navigator', '15:10']], to: [['basilica', '15:25']], note: 'Stops at Hudson Navigator on the way.' },
      { v: 's3', kind: 'ride', from: [['pocketbook', '15:35']], to: [['basilica', '15:45']], note: 'Goes straight to the Basilica (no Navigator stop).' },
      { v: 's3', kind: 'hold', start: '15:45', end: '21:00', note: 'Off until the evening' },
      { v: 's3', kind: 'ride', from: [['basilica', '21:00']], to: [['voco', '21:30']], note: 'First ride back to Coxsackie.' },
      { v: 's3', kind: 'ride', from: [['basilica', '22:00']], to: [['voco', '22:30']] },
      { v: 's3', kind: 'ride', from: [['basilica', '22:30']], to: [['voco', '23:00']] },
      { v: 's3', kind: 'ride', from: [['basilica', '23:00']], to: [['voco', '23:30']], note: 'Last ride back to Coxsackie.' },
    ],
  },
};

function legStart(l: RawLeg) { return mins(l.start || (l.from![0][1] as string)); }
function legEnd(l: RawLeg) {
  if (l.end) return mins(l.end);
  const last = l.to![l.to!.length - 1];
  return last[1] ? mins(last[1]) : legStart(l) + 15;
}

export interface Day { key: DayKey; label: string; range: [number, number]; vehicles: VehId[]; legs: Leg[] }

export const DAYS: Record<DayKey, Day> = (Object.keys(RAW) as DayKey[]).reduce((acc, d) => {
  const r = RAW[d];
  acc[d] = {
    key: d,
    label: r.label,
    range: r.range,
    vehicles: r.vehicles,
    legs: r.legs.map((l, i) => ({ ...l, id: d + '-' + i, day: d, from: l.from || [], to: l.to || [], s: legStart(l), e: legEnd(l) })),
  };
  return acc;
}, {} as Record<DayKey, Day>);

export function names(list: Stop[]) { return list.map((x) => PLACES[x[0]].short).join(', '); }

export function pickupTime(l: Leg, p: PlaceId): number {
  for (const x of l.from) if (x[0] === p && x[1]) return mins(x[1]);
  return l.s;
}

export function mapsUrl(p: PlaceId): string {
  const P = PLACES[p];
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(P.name + ', ' + (P.addr || 'Hudson, NY'));
}

/** Legs that pick up at place p (or its nearby alias), sorted by pickup time. */
export function pickupsAt(day: DayKey, p: PlaceId): Leg[] {
  const alias = PLACES[p].near;
  return DAYS[day].legs
    .filter((l) => l.kind !== 'hold' && l.from.some((x) => x[0] === p || x[0] === alias))
    .sort((a, b) => pickupTime(a, p) - pickupTime(b, p));
}

/** Legs that drop off at place p (including generic "Hudson stays" runs). */
export function dropoffsAt(day: DayKey, p: PlaceId): Leg[] {
  const alias = PLACES[p].near;
  return DAYS[day].legs
    .filter((l) => l.kind !== 'hold' && l.to.some((x) => x[0] === p || x[0] === alias || (x[0] === 'hudson' && HUDSON_STAYS.includes(p))))
    .sort((a, b) => a.s - b.s);
}
