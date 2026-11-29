// Turns the guest's personal weekend (myDay) into a sequence of camera "steps" through the 3D town.
import { myDay, type Item } from '../../lib/myDay';
import { fmt, PLACES, VEH, type DayKey, type PlaceId, type VehId } from '../../data/shuttles';
import { STAY_OPTIONS, type StayChoice } from '../../data/hotels';
import { BUILDINGS, node } from './world';

export type StepKind = 'intro' | 'pickup' | 'ride' | 'event' | 'outro';

export interface Step {
  id: string;
  kind: StepKind;
  day: DayKey;
  t: number; // simulation clock (minutes after midnight) shown when the step opens
  tEnd?: number; // for rides: the clock plays from t to tEnd
  eyebrow: string;
  title: string;
  when: string;
  sub: string;
  focus: [number, number]; // world x,z the camera frames
  place?: PlaceId;
  follow?: VehId; // ride steps follow this shuttle
  item?: Item;
  span?: number;
}

const DAY = { friday: 'Friday', saturday: 'Saturday' } as const;

/** World position for a shuttle place; Warren St resolves to the stop nearest the guest. */
export function placePos(p: PlaceId, stay: StayChoice | null): [number, number] {
  if (p === 'warren') return placePos(stay === 'whaler' ? 'whaler' : 'maker', stay);
  const b = BUILDINGS.find((x) => x.id === p);
  if (b) return b.at;
  if (p === 'hudson') return node('4W');
  return node(p);
}

function stayLabel(stay: StayChoice | null) {
  return STAY_OPTIONS.find((o) => o.id === stay)?.label ?? 'Hudson';
}

export function buildSteps(stay: StayChoice | null): Step[] {
  const home = STAY_OPTIONS.find((o) => o.id === stay)?.place;
  const steps: Step[] = [];
  steps.push({
    id: 'intro', kind: 'intro', day: 'friday', t: 15 * 60 + 30,
    eyebrow: 'Welcome to Hudson', title: stay === 'driving' ? 'Your weekend in Hudson' : `You’re staying at ${stayLabel(stay)}`,
    when: 'December 4 – 5', sub: stay === 'driving' ? 'Swipe up to walk through the weekend. We’ll point out parking as we go.' : 'Swipe up to walk through your weekend, stop by stop. Your shuttles are already plotted.',
    focus: home ? placePos(home, stay) : node('4W'), place: home, span: 4.2,
  });

  // One recommended path per day; other shuttle options are mentioned on the cards instead of becoming steps.
  (['friday', 'saturday'] as DayKey[]).forEach((day) => {
    const items = myDay(day, stay);
    const events = items.filter((i) => i.kind === 'event');
    const rides = items.filter((i) => i.kind !== 'event');
    const alt = (list: Item[], used: Item) => list.filter((x) => x !== used && x.kind === used.kind && x.place === used.place);

    const addRide = (it: Item, eyebrow: string, title: string, extra?: string) => {
      const l = it.leg!;
      const dest = l.to[l.to.length - 1][0];
      steps.push({
        id: it.id, kind: 'pickup', day, t: it.start - 3, item: it, eyebrow, title,
        when: it.loop ? `${fmt(it.start)} – ${fmt(it.end)}` : fmt(it.start),
        sub: [it.sub.replace(/\.?$/, '.'), extra].filter(Boolean).join(' '), focus: placePos(it.place, stay), place: it.place,
      });
      steps.push({
        id: it.id + '-ride', kind: 'ride', day, t: it.start, tEnd: Math.min(l.kind === 'loop' ? it.start + 25 : l.e, it.start + 40), item: it,
        eyebrow: `${DAY[day]} · on board ${VEH[l.v].label}`, title: `To ${PLACES[dest].short}`,
        when: fmt(it.start), sub: l.note ?? `${VEH[l.v].type}. Sit back and enjoy the view of Hudson.`,
        focus: placePos(it.place, stay), follow: l.v, place: dest, span: 2.6,
      });
    };
    const altText = (alts: Item[]) => alts.length ? `Also: ${alts.map((x) => (x.loop ? `${fmt(x.start)}–${fmt(x.end)}` : fmt(x.start))).join(', ')}.` : '';

    let at: string = 'home';
    events.forEach((ev, ei) => {
      const e = ev.event!;
      if (at !== e.venue) {
        // getting to this event: a transfer from where you are, or a pickup from your hotel
        const transfer = rides.find((r) => r.kind === 'transfer' && r.place === at && r.leg!.to.some((x) => x[0] === e.venue));
        const pickup = rides.find((r) => r.kind === 'pickup' && r.leg!.to.some((x) => x[0] === e.venue) && r.start <= ev.start);
        if (transfer) {
          const back = rides.filter((r) => r.kind === 'home' && r.place === at && r.start < ev.start + 60);
          const backTxt = back.length ? `Prefer to rest first? Shuttles also run back to your hotel ${fmt(back[0].start)}${back.length > 1 || back[0].loop ? `–${fmt(Math.max(...back.map((b) => b.end)))}` : ''}, then on to the ${PLACES[e.venue].short} from 3:00.` : '';
          addRide(transfer, `${DAY[day]} · next stop`, `Shuttle to ${PLACES[e.venue].short}`, backTxt);
        } else if (pickup && at === 'home') {
          addRide(pickup, `${DAY[day]} · your shuttle`, `Board at ${PLACES[pickup.place].short}`, altText(alt(rides.filter((r) => r.kind === 'pickup' && r.leg!.to.some((x) => x[0] === e.venue)), pickup)));
        }
      }
      steps.push({
        id: ev.id, kind: 'event', day, t: ev.start, item: ev,
        eyebrow: `${DAY[day]}${e.optional ? ' · optional' : ''}`, title: e.title,
        when: `${fmt(ev.start)} – ${fmt(ev.end)}`, sub: e.blurb, focus: placePos(e.venue, stay), place: e.venue,
      });
      at = e.venue;
      // after the day's last event: the ride home
      if (ei === events.length - 1) {
        const homes = rides.filter((r) => r.kind === 'home' && r.place === at);
        if (homes.length) {
          const h = homes[0];
          addRide(h, `${DAY[day]} · ride home`, 'Heading home', homes.length > 1 ? `Later rides: ${homes.slice(1).map((x) => fmt(x.start)).join(', ')}.` : '');
        } else if (stay === 'driving') {
          // nothing: drivers make their own way
        }
      }
    });
  });

  steps.push({
    id: 'outro', kind: 'outro', day: 'saturday', t: 22 * 60 + 15,
    eyebrow: 'Good to know', title: 'See you in Hudson', when: 'Black tie optional · bring a coat',
    sub: 'Everything is indoors, and it’ll be chilly between stops. Tap any building or shuttle to explore, or open the full schedule.',
    focus: [-1.2, 0.3], span: 7.2,
  });
  return steps;
}

/** Index of the step that matches "now" (or the next upcoming one). */
export function stepForNow(steps: Step[], day: DayKey | null, minute: number): number {
  if (!day) return 0;
  let best = 0;
  steps.forEach((s, i) => {
    if (s.kind === 'intro' || s.kind === 'outro') return;
    if (s.day === day && s.t <= minute) best = i;
    if (s.day === 'friday' && day === 'saturday') best = Math.max(best, i);
  });
  return best;
}
