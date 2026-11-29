import { DAYS, PLACES, HUDSON_STAYS, fmt, mins, names, pickupTime, type DayKey, type Leg, type PlaceId } from '../data/shuttles';
import { EVENTS, VENUES, type WeddingEvent } from '../data/events';
import type { StayChoice } from '../data/hotels';
import { STAY_OPTIONS } from '../data/hotels';
import { abs } from './time';

export type ItemKind = 'event' | 'pickup' | 'transfer' | 'home';

export interface Item {
  id: string;
  day: DayKey;
  kind: ItemKind;
  start: number; // minutes after midnight (NY)
  end: number;
  title: string;
  sub: string;
  note?: string;
  place: PlaceId; // where to be
  loop?: boolean;
  event?: WeddingEvent;
  leg?: Leg;
}

const VENUE_IDS: PlaceId[] = ['stmarys', 'caboose', 'basilica'];

function stayPlace(choice: StayChoice | null): PlaceId | null {
  return STAY_OPTIONS.find((o) => o.id === choice)?.place ?? null;
}

function pickupItem(l: Leg, p: PlaceId): Item {
  const alias = PLACES[p].near;
  const own = l.from.find((x) => x[0] === p) || l.from.find((x) => x[0] === alias)!;
  const at = own[0];
  const t = pickupTime(l, at);
  const dep = own[2] ? mins(own[2]) : null;
  const loop = l.kind === 'loop';
  const dest = names(l.to);
  let sub: string;
  if (loop) sub = `Shuttles loop ${fmt(l.s)}–${fmt(l.e)} to ${dest}. Catch any one.`;
  else if (dep != null) sub = `Board ${fmt(t)} · departs ${fmt(dep)} · to ${dest}`;
  else sub = `Pick-up ${fmt(t)} · to ${dest}`;
  return {
    id: `${l.id}-pu`,
    day: l.day,
    kind: 'pickup',
    start: t,
    end: loop ? l.e : dep ?? t + 5,
    title: `Shuttle from ${PLACES[at].short}`,
    sub,
    note: [at !== p ? PLACES[p].nearNote : undefined, l.note].filter(Boolean).join(' ') || undefined,
    place: at,
    loop,
    leg: l,
  };
}

function rideFromVenue(l: Leg, kind: 'home' | 'transfer'): Item {
  const from = l.from[0][0];
  const loop = l.kind === 'loop';
  const dest = names(l.to);
  return {
    id: `${l.id}-${kind}`,
    day: l.day,
    kind,
    start: l.s,
    end: loop ? l.e : l.until ? mins(l.until) : l.s + 10,
    title: kind === 'home' ? `Ride back from ${PLACES[from].short}` : `Shuttle ${PLACES[from].short} → ${dest}`,
    sub: loop ? `Back and forth ${fmt(l.s)}–${fmt(l.e)} to ${dest}` : `Leaves ${fmt(l.s)} · to ${dest}`,
    note: l.note,
    place: from,
    loop,
    leg: l,
  };
}

/** The guest's personal timeline for one day. */
export function myDay(day: DayKey, choice: StayChoice | null): Item[] {
  const p = stayPlace(choice);
  const items: Item[] = EVENTS.filter((e) => e.day === day).map((e) => ({
    id: e.id, day, kind: 'event' as const, start: mins(e.start), end: mins(e.end), title: e.title,
    sub: `${fmt(mins(e.start))}–${fmt(mins(e.end))} · ${VENUES[e.venue].name}`, place: e.venue, event: e,
  }));
  const legs = DAYS[day].legs.filter((l) => l.kind !== 'hold');
  const seen = new Set<string>();
  const push = (it: Item) => {
    // Two shuttles running the same loop home are one thing to the guest.
    const k = it.kind === 'home' ? it.kind + it.start + it.end + it.title : it.kind + it.start + it.end + it.sub;
    if (seen.has(k)) return;
    seen.add(k);
    items.push(it);
  };
  if (p) {
    const alias = PLACES[p].near;
    const isMine = (x: PlaceId) => x === p || x === alias || (x === 'hudson' && HUDSON_STAYS.includes(p));
    for (const l of legs) {
      if (l.from.some((x) => x[0] === p || x[0] === alias)) push(pickupItem(l, p));
      else if (VENUE_IDS.includes(l.from[0][0]) && l.to.some((x) => isMine(x[0]))) push(rideFromVenue(l, 'home'));
      else if (VENUE_IDS.includes(l.from[0][0]) && l.to.every((x) => VENUE_IDS.includes(x[0]))) push(rideFromVenue(l, 'transfer'));
    }
  }
  return items.sort((a, b) => a.start - b.start || order(a) - order(b));
}

function order(i: Item) { return i.kind === 'pickup' ? 0 : i.kind === 'event' ? 1 : 2; }

export function weekend(choice: StayChoice | null): Item[] {
  return [...myDay('friday', choice), ...myDay('saturday', choice)];
}

export interface NowNext {
  phase: 'before' | 'during' | 'after';
  now: Item[];
  next: Item | null;
  nextAt: number | null;
}

export function nowNext(t: number, choice: StayChoice | null): NowNext {
  const all = weekend(choice);
  const first = abs('friday', 0);
  const last = abs('saturday', 23 * 60 + 45);
  if (t >= last) return { phase: 'after', now: [], next: null, nextAt: null };
  const nowItems = all.filter((i) => abs(i.day, i.start) <= t && t < abs(i.day, i.end));
  // While a shuttle loop from your stop is running, later pickups at that same stop are just
  // more of the same, so "next" skips ahead to whatever comes after (usually the event).
  const loopingAt = new Set(nowItems.filter((i) => i.kind === 'pickup' && i.loop).map((i) => i.place + i.day));
  const loopEnd = Math.max(0, ...nowItems.filter((i) => i.kind === 'pickup' && i.loop).map((i) => abs(i.day, i.end)));
  const upcoming = all.filter((i) => abs(i.day, i.start) > t && !(i.kind === 'pickup' && loopingAt.has(i.place + i.day) && abs(i.day, i.start) < loopEnd));
  // Your next pickup beats an event that starts a little earlier: catching the shuttle is the actionable thing.
  const nextPickup = upcoming.find((i) => i.kind === 'pickup');
  const nextEvent = upcoming.find((i) => i.kind === 'event');
  let next = upcoming[0] ?? null;
  if (next && next.kind === 'event' && nextPickup && (!nextEvent || abs(nextPickup.day, nextPickup.start) < abs(nextEvent.day, nextEvent.start) + 60 * 60000)) next = nextPickup;
  return { phase: t < first ? 'before' : 'during', now: nowItems, next, nextAt: next ? abs(next.day, next.start) : null };
}

/** Build an .ics data URL for an event. */
export function icsFor(e: WeddingEvent): string {
  const v = VENUES[e.venue];
  const stamp = (m: number) => {
    const d = new Date(abs(e.day, m));
    return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  };
  const body = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Caroline & Joe//Wedding//EN', 'BEGIN:VEVENT',
    `UID:${e.id}@caroline-and-joe`, `DTSTAMP:${stamp(0)}`, `DTSTART:${stamp(mins(e.start))}`, `DTEND:${stamp(mins(e.end))}`,
    `SUMMARY:${e.title} · Caroline & Joe`, `LOCATION:${v.name}\\, ${v.addr.replace(/,/g, '\\,')}`,
    `DESCRIPTION:${e.blurb.replace(/,/g, '\\,')}`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(body);
}
