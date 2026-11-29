import type { DayKey, PlaceId } from './shuttles';

export interface Venue {
  id: PlaceId;
  name: string;
  addr: string;
  lat: number;
  lng: number;
  parking: string;
}

export const VENUES: Record<'caboose' | 'stmarys' | 'basilica', Venue> = {
  caboose: { id: 'caboose', name: 'The Caboose', addr: '60 S Front St, Hudson, NY 12534', lat: 42.2536669, lng: -73.7974117, parking: 'The Caboose has a parking lot, and there’s another at the train station across the street.' },
  stmarys: { id: 'stmarys', name: 'Church of Saint Mary', addr: '429 East Allen Street, Hudson, NY 12534', lat: 42.2490862, lng: -73.7896292, parking: 'Street parking is available around the church.' },
  basilica: { id: 'basilica', name: 'Basilica Hudson', addr: '110 S Front St, Hudson, NY 12534', lat: 42.2543679, lng: -73.7972932, parking: 'There is a parking lot outside the Basilica.' },
};

export interface WeddingEvent {
  id: string;
  day: DayKey;
  title: string;
  start: string; // HH:MM, America/New_York
  end: string;
  venue: keyof typeof VENUES;
  attire?: string;
  optional?: boolean;
  blurb: string;
  details?: string[];
}

export const EVENTS: WeddingEvent[] = [
  {
    id: 'welcome-dinner', day: 'friday', title: 'Welcome Dinner', start: '18:30', end: '21:30', venue: 'caboose', attire: 'Cocktail',
    blurb: 'Kick off the weekend with us at The Caboose.',
    details: ['Women: midi or maxi dresses, jumpsuits or pantsuits, or an elevated skirt & blouse.', 'Men: jackets (no tie needed) and slacks.', 'It will be cold. Bring a warm coat for the walk in.'],
  },
  {
    id: 'ceremony', day: 'saturday', title: 'Ceremony', start: '12:30', end: '14:00', venue: 'stmarys',
    blurb: 'Please arrive by 12:15 PM. The ceremony begins at 12:30 PM sharp.',
    details: ['Due to church timing, the ceremony is earlier in the day than usual. Thank you for joining us early!', 'Shuttles will get you there on time, and transport is provided to the cocktail hour.'],
  },
  {
    id: 'intermission', day: 'saturday', title: 'Intermission', start: '14:00', end: '15:30', venue: 'basilica', optional: true,
    blurb: 'Free time before cocktail hour. Pick your own adventure.',
    details: ['Head straight to Basilica Hudson: doors open early for espresso & light bites.', 'Explore Hudson: boutiques, galleries and cafés on Warren St.', 'Return to your hotel to freshen up before the festivities.'],
  },
  { id: 'cocktails', day: 'saturday', title: 'Cocktail Hour', start: '15:30', end: '17:00', venue: 'basilica', attire: 'Black tie optional', blurb: 'Drinks and bites at Basilica Hudson.' },
  { id: 'reception', day: 'saturday', title: 'Reception', start: '17:00', end: '21:00', venue: 'basilica', attire: 'Black tie optional', blurb: 'Dinner, toasts and dancing.' },
  { id: 'after-party', day: 'saturday', title: 'After Party', start: '21:00', end: '23:00', venue: 'basilica', blurb: 'Keep the night going. Shuttles run home until 11:00 PM.' },
];

export const ATTIRE = {
  friday: {
    title: 'Friday · Cocktail',
    lines: ['Women: midi or maxi dresses, jumpsuits/pantsuits, or an elevated skirt & blouse.', 'Men: a jacket (no tie needed) and slacks.'],
  },
  saturday: {
    title: 'Saturday · Black tie optional',
    lines: ['Women: floor-length evening dresses (or an elevated jumpsuit/pantsuit).', 'Men: a tuxedo (or a dark suit).'],
  },
};

export const FAQ = [
  { q: 'What time should I arrive at the ceremony?', a: '12:15 PM. The ceremony starts at 12:30 PM sharp, and every shuttle arrives in time.' },
  { q: 'Will anything be outdoors?', a: 'No, every event is indoors. December in Hudson is chilly, so bring a warm coat for getting between places.' },
  { q: 'Is there parking?', a: 'Friday: The Caboose has a parking lot, plus another at the train station across the street. Saturday: street parking around St. Mary’s for the ceremony, and a parking lot outside Basilica Hudson for the reception.' },
  { q: 'Do I need to drive?', a: 'Nope. Free shuttles run between the hotels and every event on Friday and Saturday. Be at your pick-up spot about 5 minutes early.' },
  { q: 'What if I miss my shuttle?', a: 'Uber is also available in Hudson, but cars can be scarce, especially late at night and out to Coxsackie. Schedule your ride in advance if you can.' },
  { q: 'Staying at an Airbnb or another hotel in town?', a: 'Walk to the closest Warren St stop: outside the Hudson Whaler (542 Warren St) or The Maker (302 Warren St).' },
];

export const REGISTRY_URL = 'https://www.zola.com/wedding/josephandcarolinedecember5/registry';
export const SHUTTLE_SOURCE = 'Shuttles operated by Coxsackie Transport · schedule of October 20, 2026';
