import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { Scene, SPREADS, type PinDef, type PopDef, type Textures } from './Scene';
import { coverTexture, endpaperTexture, grainTexture, imageTexture, leftPage, listPage, notesPage, svgTexture } from './pageTextures';
import { basilica, caboose, church, mountains, pinTag, titleCard, town, trees } from '../art/art';
import { myDay, type Item } from '../../lib/myDay';
import { abs } from '../../lib/time';
import { REGISTRY_URL } from '../../data/events';
import type { StayChoice } from '../../data/hotels';
import { ItemRow } from '../cards/ItemRow';
import { fmt } from '../../data/shuttles';

export const CHAPTER_NAMES = ['Cover', 'Friday', 'Saturday', 'Getting Around', 'Good to Know'];

const roundel = (n: string, c: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128"><circle cx="32" cy="32" r="30" fill="${c}" stroke="#f6f0e4" stroke-width="4"/><text x="32" y="43" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="30" fill="#fff">${n}</text></svg>`;

function useBookTextures(stay: StayChoice | null, t: number) {
  const [tex, setTex] = useState<Textures | null>(null);
  const [art, setArt] = useState<Textures | null>(null);
  const [pct, setPct] = useState(0);

  // Pop-up art and photos (independent of the guest's hotel).
  useEffect(() => {
    let alive = true;
    const jobs: [string, Promise<THREE.Texture>][] = [
      ['mtn', svgTexture(mountains())], ['town', svgTexture(town())], ['trees', svgTexture(trees(3, 7))], ['trees2', svgTexture(trees(9, 5))],
      ['church', svgTexture(church())], ['basilica', svgTexture(basilica())], ['caboose', svgTexture(caboose())],
      ['t1', svgTexture(titleCard('Friday · Dec 4', 'Welcome Dinner', '6:30 PM · The Caboose'))],
      ['t2', svgTexture(titleCard('Saturday · Dec 5', 'The Big Day', 'Ceremony 12:30 PM sharp'))],
      ['t3', svgTexture(titleCard('Free shuttles', 'Getting Around', 'Be there 5 min early'))],
      ['t4', svgTexture(titleCard('Black tie optional · bring a coat', 'Good to Know', 'All events are indoors'))],
      ['pinDinner', svgTexture(pinTag('Welcome Dinner', '6:30 PM'))],
      ['pinCeremony', svgTexture(pinTag('Ceremony', '12:30 PM'))],
      ['pinBreak', svgTexture(pinTag('Intermission', '2:00 PM'))],
      ['pinCocktails', svgTexture(pinTag('Cocktails', '3:30 PM'))],
      ['pinReception', svgTexture(pinTag('Reception', '5:00 PM'))],
      ['pinAfter', svgTexture(pinTag('After Party', '9:00 PM'))],
      ['pinMap', svgTexture(pinTag('Shuttle map', 'Tap to unfold'))],
      ['pinRegistry', svgTexture(pinTag('Registry', 'Opens Zola'))],
      ['pinFaq', svgTexture(pinTag('Weather & FAQ', 'Tap for details'))],
      ['r1', svgTexture(roundel('1', '#0d7a70'))], ['r2', svgTexture(roundel('2', '#8b3a77'))], ['r3', svgTexture(roundel('3', '#a8670a'))],
      ...[1, 4, 6].map((n, i) => [`ph${i}`, imageTexture(`${import.meta.env.BASE_URL}photos/p${n}.jpg`)] as [string, Promise<THREE.Texture>]),
    ];
    let done = 0;
    // Each texture loads independently; a failed one falls back to a blank paper card instead of breaking the book.
    const blank = new THREE.Texture();
    Promise.all(jobs.map(([k, p]) => p.catch(() => blank).then((v) => { done++; if (alive) setPct(done / jobs.length); return [k, v] as const; })))
      .then((kv) => { if (alive) setArt(Object.fromEntries(kv)); });
    return () => { alive = false; };
  }, []);

  // Printed pages (re-drawn when the guest's hotel changes).
  useEffect(() => {
    let alive = true;
    const fonts = Promise.all([
      document.fonts.load('600 80px "Cormorant Garamond"'), document.fonts.load('italic 600 80px "Cormorant Garamond"'),
      document.fonts.load('700 80px "Cormorant Garamond"'), document.fonts.load('600 40px Inter'), document.fonts.load('500 40px Inter'),
    ]).catch(() => null);
    const timeout = new Promise((r) => setTimeout(r, 2500));
    Promise.race([fonts, timeout]).then(() => {
      if (!alive) return;
      const fri = myDay('friday', stay);
      const sat = myDay('saturday', stay);
      const isNow = (i: Item) => t >= abs(i.day, i.start) && t < abs(i.day, i.end);
      const pickups = [...fri, ...sat].filter((i) => i.kind !== 'event');
      setTex({
        grain: grainTexture(),
        cover: coverTexture(),
        p1l: leftPage('I', 'Friday · December 4', 'Welcome Dinner', ['6:30 – 9:30 PM at The Caboose, 60 S Front St.', 'Cocktail attire. Bring a warm coat for the walk in.'], 1),
        p1r: listPage('Your Friday', 'Tap the pins for details', fri, 2, t, isNow),
        p2l: leftPage('II', 'Saturday · December 5', 'The Big Day', ['Ceremony at 12:30 PM sharp at St. Mary’s, 429 E Allen St. Please arrive by 12:15.', 'Then Basilica Hudson for cocktails, dinner and dancing. Black tie optional.'], 3),
        p2r: listPage('Your Saturday', 'Every stop, in order', sat, 4, t, isNow),
        p3l: leftPage('III', 'Free shuttles all weekend', 'Getting Around', ['Shuttles run between the hotels and every event. Be at your stop 5 minutes early.', 'Airbnb or elsewhere in town? Use the Warren St stops outside the Whaler (542) and The Maker (302).'], 5),
        p3r: stay === 'driving'
          ? notesPage('Driving?', 'Parking tips', [['Ceremony', 'Street parking around St. Mary’s.'], ['Reception', 'A parking lot right outside Basilica Hudson.'], ['Friday', 'Parking lot at The Caboose, plus the train station lot across the street.']], 6)
          : listPage('Your shuttles', 'Pick-ups & rides home', pickups.map((i) => ({ ...i, title: `${i.day === 'friday' ? 'Fri' : 'Sat'} · ${i.title}` })), 6, t, isNow),
        p4l: notesPage('Attire', 'Dress for the season', [['Friday · Cocktail', 'Midi or maxi dresses, jumpsuits; jackets, no tie needed.'], ['Saturday · Black tie optional', 'Floor-length gowns; tuxedo or a dark suit.'], ['It’s December', 'Everything is indoors, but bring a warm coat for the rides.']], 7),
        p4r: notesPage('With love', 'Caroline & Joe', [['Registry', 'Your presence is the best gift. If you’d like, our registry is on Zola.'], ['Questions?', 'Tap “Schedule” up top for every detail, the full shuttle map and FAQ.']], 8),
        end: endpaperTexture(''),
      });
    });
    return () => { alive = false; };
    // Re-draw at most every 5 minutes so "now" highlighting stays fresh without churn.
  }, [stay, Math.floor(t / 300000)]); // eslint-disable-line react-hooks/exhaustive-deps

  return { tex: tex && art ? { ...art, ...tex } : null, pct };
}

export default function Book({
  t, stay, initialSpread, onOpen, onShowCards,
}: {
  t: number; stay: StayChoice | null; initialSpread: number; onOpen: (i: Item) => void; onShowCards: (anchor: string) => void;
}) {
  const { tex, pct } = useBookTextures(stay, t);
  const [spread, setSpread] = useState(initialSpread);
  const progress = useRef(initialSpread);
  const [focus, setFocus] = useState<THREE.Vector3 | null>(null);
  const [drawer, setDrawer] = useState(false);
  const reduce = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  const go = useCallback((n: number) => {
    const k = Math.max(0, Math.min(SPREADS - 1, n));
    setSpread(k);
    setFocus(null);
    gsap.to(progress, { current: k, duration: reduce ? 0 : 0.9 + Math.abs(k - progress.current) * 0.25, ease: 'power2.inOut', overwrite: true });
  }, [reduce]);

  // keyboard + wheel
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,select,textarea')) return;
      if (e.key === 'ArrowRight') go(spread + 1);
      if (e.key === 'ArrowLeft') go(spread - 1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [go, spread]);
  const wheelLock = useRef(0);
  const onWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaY) < 30 || Date.now() < wheelLock.current) return;
    wheelLock.current = Date.now() + 900;
    go(spread + (e.deltaY > 0 ? 1 : -1));
  };
  // swipe
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => { touch.current = { x: e.clientX, y: e.clientY }; };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = touch.current; touch.current = null;
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) go(spread + (dx < 0 ? 1 : -1));
  };

  const events = useMemo(() => {
    const all = [...myDay('friday', stay), ...myDay('saturday', stay)];
    return Object.fromEntries(all.filter((i) => i.kind === 'event').map((i) => [i.id, i]));
  }, [stay]);

  const pinClick = useCallback((item: Item) => (p: THREE.Vector3) => {
    setFocus(p);
    setTimeout(() => onOpen(item), reduce ? 0 : 650);
  }, [onOpen, reduce]);

  const { pops, pins } = useMemo(() => {
    if (!tex) return { pops: [] as PopDef[], pins: [] as PinDef[] };
    const pops: PopDef[] = [
      // Friday: mountains, trees, the Caboose, title card
      { spread: 1, tex: tex.mtn, w: 3.0, h: 0.9, x: 0, z: -1.0 },
      { spread: 1, tex: tex.trees, w: 3.0, h: 1.23, x: 0, z: -0.82, delay: 0.1 },
      { spread: 1, tex: tex.caboose, w: 1.5, h: 0.87, x: 0.55, z: -0.4, delay: 0.25 },
      { spread: 1, tex: tex.t1, w: 1.1, h: 0.44, x: -0.85, z: -0.25, delay: 0.35 },
      // Saturday: church and Basilica
      { spread: 2, tex: tex.mtn, w: 3.0, h: 0.9, x: 0, z: -1.0 },
      { spread: 2, tex: tex.trees2, w: 3.0, h: 1.23, x: 0, z: -0.86, delay: 0.1 },
      { spread: 2, tex: tex.church, w: 0.8, h: 0.96, x: -0.95, z: -0.48, delay: 0.2 },
      { spread: 2, tex: tex.basilica, w: 1.6, h: 1.0, x: 0.6, z: -0.52, delay: 0.25 },
      { spread: 2, tex: tex.t2, w: 1.0, h: 0.4, x: -0.25, z: -0.12, delay: 0.4 },
      // Getting Around: Hudson skyline
      { spread: 3, tex: tex.mtn, w: 3.0, h: 0.9, x: 0, z: -1.0 },
      { spread: 3, tex: tex.town, w: 3.0, h: 1.13, x: 0, z: -0.72, delay: 0.15 },
      { spread: 3, tex: tex.t3, w: 1.0, h: 0.4, x: 0.85, z: -0.3, delay: 0.4 },
      // Good to Know: photos
      { spread: 4, tex: tex.trees, w: 3.0, h: 1.23, x: 0, z: -0.9 },
      { spread: 4, tex: tex.ph0, w: 0.62, h: 0.72, x: -1.0, z: -0.45, delay: 0.15, tilt: 0.25 },
      { spread: 4, tex: tex.ph1, w: 0.62, h: 0.72, x: -0.25, z: -0.55, delay: 0.25, tilt: 0.05 },
      { spread: 4, tex: tex.ph2, w: 0.62, h: 0.72, x: 0.5, z: -0.45, delay: 0.35, tilt: -0.2 },
      { spread: 4, tex: tex.t4, w: 1.0, h: 0.4, x: 1.0, z: -0.02, delay: 0.45 },
    ];
    const ev = (id: string) => events[id];
    const pins: PinDef[] = [
      { id: 'dinner', spread: 1, label: 'Welcome Dinner', pos: [0.55, 1.15, -0.4], tag: tex.pinDinner, onClick: pinClick(ev('welcome-dinner')) },
      { id: 'ceremony', spread: 2, label: 'Ceremony', pos: [-0.95, 1.2, -0.48], tag: tex.pinCeremony, onClick: pinClick(ev('ceremony')) },
      { id: 'break', spread: 2, label: 'Intermission', pos: [-0.2, 0.72, -0.3], tag: tex.pinBreak, color: '#cfd8e3', onClick: pinClick(ev('intermission')) },
      { id: 'cocktails', spread: 2, label: 'Cocktails', pos: [0.2, 1.38, -0.52], tag: tex.pinCocktails, onClick: pinClick(ev('cocktails')) },
      { id: 'reception', spread: 2, label: 'Reception', pos: [0.62, 1.66, -0.52], tag: tex.pinReception, onClick: pinClick(ev('reception')) },
      { id: 'after', spread: 2, label: 'After Party', pos: [1.0, 1.22, -0.52], tag: tex.pinAfter, onClick: pinClick(ev('after-party')) },
      { id: 'map', spread: 3, label: 'Shuttle map', pos: [-0.6, 0.85, -0.2], tag: tex.pinMap, color: '#7fd3c7', onClick: () => onShowCards('getting-around') },
      { id: 'registry', spread: 4, label: 'Registry', pos: [1.0, 0.9, -0.02], tag: tex.pinRegistry, onClick: () => window.open(REGISTRY_URL, '_blank', 'noopener') },
      { id: 'faq', spread: 4, label: 'Weather & FAQ', pos: [-0.25, 1.35, -0.55], tag: tex.pinFaq, color: '#cfd8e3', onClick: () => onShowCards('good-to-know') },
    ];
    return { pops, pins };
  }, [tex, events, pinClick, onShowCards]);

  // Drawer content for the current spread
  const panelItems: Item[] = spread === 1 ? myDay('friday', stay) : spread === 2 ? myDay('saturday', stay)
    : spread === 3 ? [...myDay('friday', stay), ...myDay('saturday', stay)].filter((i) => i.kind !== 'event') : [];
  const nextItem = panelItems.find((i) => abs(i.day, i.end) > t);

  return (
    <div className="book-wrap" onWheel={onWheel} onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
      {!tex && (
        <div className="book-loading" role="status">
          <div style={{ textAlign: 'center' }}>
            Opening the storybook…
            <div className="bar"><i style={{ width: `${Math.round(pct * 100)}%` }} /></div>
          </div>
        </div>
      )}
      {tex && (
        <Canvas
          className="book-canvas" shadows dpr={[1, 2]}
          camera={{ fov: 38, near: 0.1, far: 60, position: [0.8, 7, 2.5] }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => { gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; }}
        >
          <Suspense fallback={null}>
            <Scene tex={tex} pops={pops} pins={pins} spread={spread} progress={progress} focus={focus} onBackground={() => setFocus(null)} />
          </Suspense>
        </Canvas>
      )}

      {spread === 0 && tex && (
        <button className="open-invite btn btn-primary" onClick={() => go(1)}>Open the invitation</button>
      )}
      {spread > 0 && spread < 4 && (
        <div className={`book-drawer paper ${drawer ? 'open' : ''}`}>
          <button className="drawer-handle" onClick={() => setDrawer(!drawer)} aria-expanded={drawer}>
            <span>
              <strong>{spread === 3 ? 'Your shuttles' : `Your ${CHAPTER_NAMES[spread]}`}</strong>
              {nextItem && <span className="muted"> · next {fmt(nextItem.start)} {nextItem.title}</span>}
            </span>
            <span aria-hidden="true">{drawer ? '▾' : '▴'}</span>
          </button>
          {drawer && (
            <ol className="items">
              {panelItems.length ? panelItems.map((i) => <ItemRow key={i.id} item={i} t={t} onOpen={onOpen} />) : <li className="empty">No shuttles needed. Parking tips are in Good to Know.</li>}
            </ol>
          )}
        </div>
      )}

      <nav className="book-nav" aria-label="Book pages">
        <button className="navbtn" onClick={() => go(spread - 1)} disabled={spread === 0} aria-label="Previous page">‹</button>
        <div className="chapters">
          {CHAPTER_NAMES.map((c, i) => (
            <button key={c} aria-current={spread === i} onClick={() => go(i)}>{c}</button>
          ))}
        </div>
        <button className="navbtn" onClick={() => go(spread + 1)} disabled={spread === SPREADS - 1} aria-label="Next page">›</button>
      </nav>
      {spread > 0 && <p className="book-hint">Swipe to turn · tap a glowing pin</p>}
    </div>
  );
}
