import type { PlaceId } from './shuttles';

/** What a guest can pick in the "Where are you staying?" step. */
export type StayChoice = 'voco' | 'pocketbook' | 'navigator' | 'whaler' | 'maker' | 'warren' | 'driving';

export interface StayOption {
  id: StayChoice;
  label: string;
  sub: string;
  place?: PlaceId; // shuttle place id used for pickups
}

export const STAY_OPTIONS: StayOption[] = [
  { id: 'maker', label: 'The Maker', sub: '302 Warren St', place: 'maker' },
  { id: 'whaler', label: 'Hudson Whaler', sub: '542 Warren St', place: 'whaler' },
  { id: 'pocketbook', label: 'Pocketbook Hudson', sub: '549 Washington St', place: 'pocketbook' },
  { id: 'navigator', label: 'Hudson Navigator', sub: '251 Allen St', place: 'navigator' },
  { id: 'voco', label: 'voco James Newbury', sub: 'Coxsackie · about 30 min away', place: 'voco' },
  { id: 'warren', label: 'Airbnb / elsewhere in town', sub: 'Use the closest Warren St stop', place: 'warren' },
  { id: 'driving', label: 'I’m driving myself', sub: 'Parking tips instead of shuttles' },
];

export interface Hotel { name: string; addr: string; phone?: string; shuttle: boolean; note?: string }

export const HOTELS: Hotel[] = [
  { name: 'Pocketbook Hudson', addr: '549 Washington St, Hudson', shuttle: true },
  { name: 'Hudson Whaler', addr: '542 Warren St, Hudson', phone: '518-217-4334', shuttle: true },
  { name: 'Hudson Navigator', addr: '251 Allen St, Hudson', shuttle: true },
  { name: 'Hudson Mariner', addr: '26 Warren St, Hudson', phone: '518-751-6772', shuttle: false },
  { name: 'The Maker Hotel', addr: '302 Warren St, Hudson', shuttle: true },
  { name: 'voco James Newbury Hudson Valley', addr: '60 S River St, Coxsackie', shuttle: true, note: 'The one-night-friendly option.' },
  { name: 'Rivertown Lodge', addr: '731 Warren St, Hudson', shuttle: false },
  { name: 'Howard Hotel', addr: '216 Warren St, Hudson', phone: '518-303-6650', shuttle: false },
  { name: 'The Nest Hudson', addr: '330 Union St, Hudson', phone: '518-302-9400', shuttle: false },
  { name: 'Wm. Farmer and Sons', addr: '20 S Front St, Hudson', shuttle: false },
  { name: 'St. Charles Hotel', addr: '16 Park Pl, Hudson', phone: '518-822-9900', shuttle: false },
];
