import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { Diorama } from './Diorama';
import { Sky } from './Sky';
import { Shuttles3D, shuttlePose, routePoints, type Clock } from './Shuttles3D';
import { buildSteps, type Step } from './steps';
import { BUILDINGS, type Building } from './world';
import { mapsUrl, VEH, type VehId } from '../../data/shuttles';
import { VENUES } from '../../data/events';
import { STAY_OPTIONS, type StayChoice } from '../../data/hotels';
import type { Item } from '../../lib/myDay';
import { nyParts, weddingDay } from '../../lib/time';
import { SIM, SIM_RANGE, stateAt, vehicleStatus } from '../../lib/shuttleSim';
import { TiltShift, PerfGuard } from './TiltShift';
import { REGISTRY_URL } from '../../data/events';
import { fmt } from '../../data/shuttles';

const DIR = new THREE.Vector3(1, 0.62, 0.32).normalize();
const DIR_WIDE = new THREE.Vector3(1, 0.78, 0.25).normalize();

interface View { yaw: number; zoom: number; lastTouch: number }

function Director({ step, clock, follow, view, overview }: { step: Step; clock: MutableRefObject<Clock>; follow: VehId | null; view: MutableRefObject<View>; overview?: boolean }) {
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3(step.focus[0], 0.3, step.focus[1]));
  const tgt = useMemo(() => new THREE.Vector3(), []);
  const want = useMemo(() => new THREE.Vector3(), []);
  // Shift the picture up so the focus sits above the step card at the bottom of the screen.
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.setViewOffset(size.width, size.height, 0, size.height * 0.16, size.width, size.height);
    cam.updateProjectionMatrix();
    return () => { cam.clearViewOffset(); };
  }, [camera, size]);
  useFrame((_, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const v = view.current;
    // spring back to the default angle a few seconds after the guest stops touching
    if (performance.now() - v.lastTouch > 4000) { v.yaw *= Math.pow(0.15, dt); v.zoom += (1 - v.zoom) * (1 - Math.pow(0.15, dt)); }
    const fv = follow ?? (overview ? null : step.follow) ?? null;
    const pose = fv ? shuttlePose(clock.current.day, fv, clock.current.t) : null;
    if (pose) tgt.set(pose.x, 0.2, pose.z); else if (overview) tgt.set(-0.9, 0, 0.3); else tgt.set(step.focus[0], step.kind === 'outro' || step.kind === 'intro' ? 0 : 0.35, step.focus[1]);
    const aspect = size.width / size.height;
    const vfov = (cam.fov * Math.PI) / 180;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    // landscape screens (desktop) frame a little wider so the scene isn't cropped top and bottom
    const span = (overview && !pose ? 6.0 : step.span ?? (pose ? 2.4 : 2.6)) * v.zoom * (aspect > 1 ? 1.6 : 1);
    const dist = span / 2 / Math.tan(Math.min(hfov, vfov) / 2);
    const dir = (overview || step.kind === 'outro' || step.kind === 'intro' ? DIR_WIDE : DIR).clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), v.yaw);
    want.copy(tgt).addScaledVector(dir, dist);
    // fly in an arc: lift the camera while it still has far to go
    const far = cam.position.distanceTo(want);
    want.y += Math.min(2.5, far * 0.35);
    const k = 1 - Math.pow(pose ? 0.02 : 0.09, dt);
    cam.position.lerp(want, k);
    look.current.lerp(tgt, 1 - Math.pow(pose ? 0.01 : 0.06, dt));
    cam.lookAt(look.current);
  });
  return null;
}

function Ribbon({ points }: { points: THREE.Vector3[] }) {
  const geo = useMemo(() => {
    if (points.length < 2) return null;
    const path = new THREE.CurvePath<THREE.Vector3>();
    for (let i = 1; i < points.length; i++) if (points[i].distanceTo(points[i - 1]) > 0.001) path.add(new THREE.LineCurve3(points[i - 1], points[i]));
    if (!path.curves.length) return null;
    return new THREE.TubeGeometry(path, Math.max(8, path.curves.length * 2), 0.03, 6, false);
  }, [points]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffb84d', emissiveIntensity: 1.2, transparent: true, opacity: 0.9 }), []);
  useFrame(({ clock }) => { mat.emissiveIntensity = 0.9 + Math.sin(clock.elapsedTime * 3) * 0.4; });
  return geo ? <mesh geometry={geo} material={mat} /> : null;
}

interface Pop { title: string; sub: string; href?: string; item?: Item }

export default function Town({ now, stay, onOpen, onShowSchedule }: { now: number; stay: StayChoice | null; onOpen: (i: Item) => void; onShowSchedule?: () => void }) {
  const steps = useMemo(() => buildSteps(stay), [stay]);
  const initial = useMemo(() => {
    const d = weddingDay(now);
    if (!d) return 0;
    const m = nyParts(now).min;
    let best = steps.findIndex((s) => s.day === d && s.kind !== 'intro');
    steps.forEach((s, i) => { if (s.day === d && s.kind !== 'intro' && s.kind !== 'outro' && s.t <= m) best = i; });
    return Math.max(0, best);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [idx, setIdx] = useState(initial);
  const step = steps[Math.min(idx, steps.length - 1)];
  const clock = useRef<Clock>({ day: step.day, t: step.t });
  const view = useRef<View>({ yaw: 0, zoom: 1, lastTouch: 0 });
  const [follow, setFollow] = useState<VehId | null>(null);
  const [pop, setPop] = useState<Pop | null>(null);
  const [status, setStatus] = useState('');
  const reduce = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const [playing, setPlaying] = useState(false);
  const [clockText, setClockText] = useState('');
  const [fancy, setFancy] = useState(() => !reduce && !new URLSearchParams(location.search).has('notilt'));
  const [popId, setPopId] = useState<string | null>(null);

  // Drive the clock for each step: rides play out as a time-lapse, other steps ease to their moment.
  useEffect(() => {
    gsap.killTweensOf(clock.current);
    if (clock.current.day !== step.day) { clock.current.day = step.day; clock.current.t = step.t; }
    if (step.kind === 'ride' && step.tEnd) {
      clock.current.t = step.t;
      gsap.to(clock.current, { t: step.tEnd, duration: reduce ? 0 : Math.min(9, Math.max(4, (step.tEnd - step.t) * 0.35)), ease: 'none', delay: reduce ? 0 : 0.6 });
    } else {
      gsap.to(clock.current, { t: step.t, duration: reduce ? 0 : 1.2, ease: 'power2.inOut' });
    }
    setFollow(null); setPop(null); setPlaying(false);
    setPopId(null);
    const pt = step.kind === 'event' || step.kind === 'pickup' || step.kind === 'intro' ? setTimeout(() => setPopId(step.place ?? null), reduce ? 0 : 900) : undefined;
    return () => { if (pt) clearTimeout(pt); };
  }, [step, reduce]);

  // Watch the day: run the whole day's shuttle schedule as a time-lapse over the town.
  useEffect(() => {
    if (!playing) return;
    const day = clock.current.day;
    const [a, b] = (SIM_RANGE as unknown as Record<string, [number, number]>)[day];
    gsap.killTweensOf(clock.current);
    clock.current.t = a;
    const tw = gsap.to(clock.current, { t: b, duration: 48, ease: 'none', onComplete: () => setPlaying(false) });
    const id = setInterval(() => setClockText(fmt(Math.floor(clock.current.t))), 200);
    return () => { tw.kill(); clearInterval(id); };
  }, [playing]);

  // Live status text for a followed shuttle
  useEffect(() => {
    if (!follow) return;
    const id = setInterval(() => {
      const { day, t } = clock.current;
      const st = stateAt((SIM as Record<string, { vs: Record<string, unknown[]> }>)[day].vs[follow], t);
      const s = vehicleStatus(day, follow, st, t) as { text: string; next: string };
      setStatus(s.text.replace(/<[^>]+>/g, '') + (s.next ? ' · ' + s.next : ''));
    }, 400);
    return () => clearInterval(id);
  }, [follow]);

  const go = useCallback((d: number) => setIdx((i) => Math.max(0, Math.min(steps.length - 1, i + d))), [steps.length]);

  // Keyboard + wheel
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,select,textarea')) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(-1); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [go]);
  const wheelLock = useRef(0);
  const onWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaY) < 25 || Date.now() < wheelLock.current) return;
    wheelLock.current = Date.now() + 850;
    go(e.deltaY > 0 ? 1 : -1);
  };

  // Gestures: vertical swipe = next/previous step; horizontal drag = orbit; pinch = zoom.
  const pts = useRef(new Map<number, { x: number; y: number; x0: number; y0: number; t0: number }>());
  const pinch0 = useRef<{ d: number; zoom: number } | null>(null);
  const orbit0 = useRef(0);
  const onDown = (e: React.PointerEvent) => {
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now() });
    view.current.lastTouch = performance.now();
    orbit0.current = view.current.yaw;
    if (pts.current.size === 2) {
      const [a, b] = [...pts.current.values()];
      pinch0.current = { d: Math.hypot(a.x - b.x, a.y - b.y), zoom: view.current.zoom };
    }
  };
  const onMove = (e: React.PointerEvent) => {
    const p = pts.current.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    view.current.lastTouch = performance.now();
    if (pts.current.size === 2 && pinch0.current) {
      const [a, b] = [...pts.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      view.current.zoom = THREE.MathUtils.clamp(pinch0.current.zoom * (pinch0.current.d / Math.max(20, d)), 0.45, 2.2);
      return;
    }
    const dx = p.x - p.x0, dy = p.y - p.y0;
    if (Math.abs(dx) > Math.abs(dy) * 1.2 && Math.abs(dx) > 10) view.current.yaw = THREE.MathUtils.clamp(orbit0.current - dx * 0.006, -1.3, 1.3);
  };
  const onUp = (e: React.PointerEvent) => {
    const p = pts.current.get(e.pointerId);
    pts.current.delete(e.pointerId);
    if (pts.current.size < 2) pinch0.current = null;
    if (!p) return;
    const dx = p.x - p.x0, dy = p.y - p.y0;
    if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx) * 1.2) go(dy < 0 ? 1 : -1);
  };
  const onDouble = () => { view.current.zoom = view.current.zoom > 0.8 ? 0.6 : 1; view.current.lastTouch = performance.now(); };

  // Taps on buildings and shuttles
  const pickBuilding = useCallback((b: Building) => {
    const ev = steps.find((s) => s.kind === 'event' && s.place === b.id && s.day === step.day) ?? steps.find((s) => s.kind === 'event' && s.place === b.id);
    if (ev?.item) { onOpen(ev.item); return; }
    const isHome = STAY_OPTIONS.find((o) => o.id === stay)?.place === b.id;
    const venue = (VENUES as Record<string, { addr: string }>)[b.id];
    setPop({ title: b.name, sub: isHome ? 'You’re staying here · shuttle stop' : b.kind === 'hotel' ? 'Hotel · shuttle stop' : venue?.addr ?? '', href: mapsUrl(b.id as never) });
  }, [steps, step.day, stay, onOpen]);
  const pickShuttle = useCallback((v: VehId) => { setPop(null); setFollow((f) => (f === v ? null : v)); }, []);

  // Route ribbon: the ride you're on, or the ride you're about to board
  const ribbon = useMemo(() => {
    const r = step.kind === 'ride' ? step : steps[idx + 1]?.kind === 'ride' && step.kind === 'pickup' ? steps[idx + 1] : null;
    return r && r.follow && r.tEnd ? routePoints(r.day, r.follow, r.t, r.tEnd) : [];
  }, [step, steps, idx]);

  const home = STAY_OPTIONS.find((o) => o.id === stay)?.place;
  const labelIds = useMemo(() => new Set([step.place, home].filter(Boolean) as string[]), [step.place, home]);
  const dirHref = step.place ? (step.place in VENUES ? `https://www.google.com/maps/search/?api=1&query=${(VENUES as Record<string, { lat: number; lng: number }>)[step.place].lat},${(VENUES as Record<string, { lat: number; lng: number }>)[step.place].lng}` : mapsUrl(step.place)) : null;

  return (
    <div className="town-wrap" onWheel={onWheel} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onDoubleClick={onDouble}>
      <Canvas shadows dpr={[1, 2]} camera={{ fov: 40, near: 0.1, far: 80, position: [12, 10, 4] }}
        onCreated={({ gl }) => { gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.0; }}>
        <Sky clock={clock} />
        <Diorama labelIds={playing ? null : labelIds} popId={popId} bell={step.id === 'ceremony'} homeId={home ?? null} snow={!reduce}
          onPick={(b) => pickBuilding(b)} onBackground={() => { setPop(null); }} />
        <Shuttles3D clock={clock} onPick={pickShuttle} followed={follow ?? (playing ? null : step.follow) ?? null} />
        {!playing && <Ribbon points={ribbon} />}
        <Director step={step} clock={clock} follow={follow} view={view} overview={playing} />
        {fancy && <TiltShift focus={0.62} amount={2.2} />}
        {fancy && <PerfGuard onSlow={() => setFancy(false)} />}
      </Canvas>

      <div className="town-dots" aria-hidden="true">
        {steps.map((s, i) => <i key={s.id} className={i === idx ? 'on' : s.day === 'saturday' && s.kind !== 'outro' ? 'sat' : ''} />)}
      </div>

      {follow && (
        <div className="follow-chip" style={{ '--vc': `var(--${follow})` } as React.CSSProperties}>
          <span className="roundel sm">{VEH[follow].mark}</span>
          <span><strong>Following {VEH[follow].label}</strong><small>{status}</small></span>
          <button onClick={() => setFollow(null)} aria-label="Stop following">×</button>
        </div>
      )}
      {pop && (
        <div className="town-pop paper">
          <strong>{pop.title}</strong><span className="muted">{pop.sub}</span>
          {pop.href && <a href={pop.href} target="_blank" rel="noopener">Directions</a>}
          <button onClick={() => setPop(null)} aria-label="Close">×</button>
        </div>
      )}

      {!playing && (
        <button className="watch-day" onClick={() => { setPlaying(true); setFollow(null); }} aria-label="Watch the whole day play out">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z" /></svg>
          Watch {step.day === 'friday' ? 'Friday' : 'Saturday'}
        </button>
      )}
      {playing && (
        <div className="play-hud paper">
          <span className="eyebrow">{step.day === 'friday' ? 'Friday' : 'Saturday'} · every shuttle</span>
          <strong className="play-clock">{clockText}</strong>
          <span className="muted small">Tap a shuttle to follow it</span>
          <button className="btn" onClick={() => { setPlaying(false); setIdx((i) => i); clock.current.t = step.t; }}>Back to my day</button>
        </div>
      )}
      <section className={`town-card paper k-${step.kind}${playing ? ' hidden' : ''}`} aria-live="polite">
        <button className="tc-nav up" onClick={() => go(-1)} disabled={idx === 0} aria-label="Previous step">⌃</button>
        <p className="eyebrow">{step.eyebrow}</p>
        <h2 className="display sm">{step.title}</h2>
        <p className="tc-when">{step.when}</p>
        <p className="tc-sub">{step.sub}</p>
        <div className="tc-actions">
          {dirHref && step.kind !== 'ride' && <a className="btn btn-primary" href={dirHref} target="_blank" rel="noopener">Directions</a>}
          {step.item && <button className="btn" onClick={() => onOpen(step.item!)}>Details</button>}
          {step.kind === 'outro' && <a className="btn btn-primary" href={REGISTRY_URL} target="_blank" rel="noopener">Registry</a>}
          {step.kind === 'outro' && onShowSchedule && <button className="btn" onClick={onShowSchedule}>Full schedule & FAQ</button>}
          {step.kind === 'ride' && step.follow && <span className="tc-veh" style={{ '--vc': `var(--${step.follow})` } as React.CSSProperties}><span className="roundel sm">{VEH[step.follow].mark}</span> {VEH[step.follow].type}</span>}
        </div>
        <div className="tc-foot">
          <span className="muted small">{idx + 1} / {steps.length}</span>
          <button className="tc-next" onClick={() => go(1)} disabled={idx === steps.length - 1}>{idx === 0 ? 'Start · swipe up' : 'Next'} <span aria-hidden="true">⌄</span></button>
        </div>
      </section>
    </div>
  );
}

export { BUILDINGS };
