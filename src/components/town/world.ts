// Layout of the miniature Hudson. Everything is derived from the shuttle map's schematic grid
// (src/lib/shuttleSim.ts) so the 3D town, the 2D map and the shuttle simulation agree.
import { N, COLS, ROWS, STREETS, HIGHWAY } from '../../lib/shuttleSim';

export const UNIT = 60; // schematic px per world unit (one city block)
const CX = 510, CY = 330; // schematic point at the world origin (middle of Hudson)

/** Schematic map point -> world [x, z]. North is -z, the river and Catskills are to the west (-x). */
export function w(p: [number, number]): [number, number] {
  return [(p[0] - CX) / UNIT, (p[1] - CY) / UNIT];
}
export function node(id: string): [number, number] {
  return w((N as Record<string, [number, number]>)[id]);
}

export const RIVER = { x0: w([186, 0])[0], x1: w([262, 0])[0] }; // west / east bank
export const GROUND_Y = 0;

export type Kind = 'venue' | 'hotel' | 'landmark';
export interface Building {
  id: string; // matches PLACES ids where relevant
  name: string;
  kind: Kind;
  model: 'church' | 'basilica' | 'caboose' | 'maker' | 'whaler' | 'pocketbook' | 'navigator' | 'voco' | 'depot';
  at: [number, number]; // world x,z of the building centre
  rot: number; // y rotation
  road: [number, number]; // where shuttles stop (world)
  scale?: number;
}

const off = (id: string, dx: number, dz: number): [number, number] => { const [x, z] = node(id); return [x + dx, z + dz]; };

export const BUILDINGS: Building[] = [
  // Venues. The Basilica and The Caboose sit on the river side of Front St, near the train station.
  { id: 'stmarys', name: "St. Mary's Church", kind: 'venue', model: 'church', at: off('stmarys', 0, 0.42), rot: Math.PI / 2, road: node('stmarys') },
  { id: 'basilica', name: 'Basilica Hudson', kind: 'venue', model: 'basilica', at: [-3.84, 1.25], scale: 0.9, rot: Math.PI / 2, road: node('basilica') },
  { id: 'caboose', name: 'The Caboose', kind: 'venue', model: 'caboose', at: [-3.86, -0.4], rot: 0, road: node('caboose') },
  // Shuttle hotels
  { id: 'maker', name: 'The Maker', kind: 'hotel', model: 'maker', at: off('maker', 0, -0.42), rot: Math.PI / 2, road: node('maker') },
  { id: 'whaler', name: 'Hudson Whaler', kind: 'hotel', model: 'whaler', at: off('whaler', 0, -0.4), rot: Math.PI / 2, road: node('whaler') },
  { id: 'pocketbook', name: 'Pocketbook', kind: 'hotel', model: 'pocketbook', at: off('pocketbook', 0, -0.4), rot: Math.PI / 2, road: node('pocketbook') },
  { id: 'navigator', name: 'Hudson Navigator', kind: 'hotel', model: 'navigator', at: off('navigator', 0, 0.42), rot: Math.PI / 2, road: node('navigator') },
  { id: 'voco', name: 'voco · Coxsackie', kind: 'hotel', model: 'voco', at: off('voco', 0.5, 0.05), rot: Math.PI / 2, road: node('voco') },
];

/** Polylines (world) for every street, and the highway to Coxsackie. */
export const STREET_LINES: [number, number][][] = (STREETS as string[][]).map((s) => s.map(node));
export const HIGHWAY_LINE: [number, number][] = ['depot', ...(HIGHWAY as [string, string, number][]).map((h) => h[1])].map(node);

/** City blocks (world rects) that get filler row houses, minus the ones holding a featured building. */
export interface Block { x0: number; z0: number; x1: number; z1: number; park?: boolean }
export const BLOCKS: Block[] = (() => {
  const cols = ['F', 1, 2, 3, 4, 5, 6, 7] as const, rows = ['C', 'W', 'U', 'A', 'Wa'] as const;
  const C = COLS as Record<string, number>, R = ROWS as Record<string, number>;
  const out: Block[] = [];
  for (let ci = 1; ci < cols.length; ci++) {
    for (let ri = 0; ri < rows.length - 1; ri++) {
      if (cols[ci - 1] === 'F' && (rows[ri] === 'C' || rows[ri] === 'A')) continue;
      const [x0, z0] = w([C[cols[ci - 1]] + 9, R[rows[ri]] + 9]);
      const [x1, z1] = w([C[cols[ci]] - 9, R[rows[ri + 1]] - 9]);
      out.push({ x0, z0, x1, z1 });
    }
  }
  // the band north of Columbia St (Washington St area)
  [[488, 188], [548, 188], [608, 188], [668, 188], [728, 188]].forEach(([x, y], i) => {
    const [x0, z0] = w([x, y]); const [x1, z1] = w([x + 44, y + 44]);
    out.push({ x0, z0, x1, z1, park: i === 1 });
  });
  return out;
})();

/** Overall diorama footprint (the clay slab everything sits on). */
export const SLAB = { x0: -9.6, x1: 5.1, z0: -6.0, z1: 5.6 };
