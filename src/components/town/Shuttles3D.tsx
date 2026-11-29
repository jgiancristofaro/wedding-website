import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { SIM, stateAt } from '../../lib/shuttleSim';
import { DAYS, VEH, type DayKey, type VehId } from '../../data/shuttles';
import { w } from './world';
import { P, rbox, cyl, clay, windowMat } from './clay';
import { M } from './models';

export interface Clock { day: DayKey; t: number }

const COLORS: Record<VehId, string> = { s1: '#16857a', s2: '#94427f', s3: '#b8731a' };

/** World position + heading of a shuttle at the current clock (null when parked at the depot). */
export function shuttlePose(day: DayKey, v: VehId, t: number) {
  const segs = (SIM as Record<DayKey, { vs: Record<string, unknown[]> }>)[day].vs[v];
  const st = stateAt(segs, t) as { pos: [number, number]; ang?: number; moving: boolean; seg: { carrying?: boolean } } | null;
  if (!st) return null;
  const [x, z] = w(st.pos);
  return { x, z, ang: st.ang ?? null, moving: st.moving, carrying: !!(st.moving && st.seg.carrying) };
}

function Bus({ v }: { v: VehId }) {
  const c = COLORS[v];
  const big = VEH[v].seats > 30;
  const L = big ? 0.46 : 0.4;
  return (
    <group>
      <M g={rbox(L, 0.16, 0.18, 0.05)} c={c} p={[0, 0.12, 0]} />
      <M g={rbox(L * 0.98, 0.03, 0.17, 0.014)} c={P.snow} p={[0, 0.215, 0]} />
      <mesh geometry={rbox(L * 0.8, 0.05, 0.185, 0.02)} material={windowMat} position={[-0.01, 0.15, 0]} />
      <mesh geometry={rbox(0.02, 0.06, 0.14, 0.01)} material={windowMat} position={[L / 2 - 0.005, 0.15, 0]} />
      {[-L * 0.3, L * 0.3].map((x) => [-0.09, 0.09].map((z) => (
        <M key={`${x}${z}`} g={cyl(0.035, 0.035, 0.03, 12)} c={P.navy} p={[x, 0.04, z]} r={[Math.PI / 2, 0, 0]} />
      )))}
      <M g={rbox(0.06, 0.06, 0.02, 0.02)} c="#ffffff" p={[0, 0.27, 0]} />
    </group>
  );
}

/** All shuttles for the clock's day, driven by the shared simulation. */
export function Shuttles3D({ clock, onPick, followed }: { clock: MutableRefObject<Clock>; onPick?: (v: VehId) => void; followed?: VehId | null }) {
  const refs = useRef<Record<string, THREE.Group | null>>({});
  const halo = useRef<Record<string, THREE.Mesh | null>>({});
  const smooth = useRef<Record<string, { x: number; z: number; a: number } | null>>({});
  const vehicles: VehId[] = ['s1', 's2', 's3'];
  const haloMat = useMemo(() => vehicles.map((v) => new THREE.MeshBasicMaterial({ color: COLORS[v], transparent: true, opacity: 0.35, depthWrite: false })), []); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame(({ clock: c }, dt) => {
    const { day, t } = clock.current;
    vehicles.forEach((v, i) => {
      const g = refs.current[v];
      if (!g) return;
      const on = DAYS[day].vehicles.includes(v);
      const pose = on ? shuttlePose(day, v, t) : null;
      if (!pose) { g.visible = false; smooth.current[v] = null; return; }
      g.visible = true;
      const s = smooth.current[v];
      const ang = pose.ang != null ? -pose.ang : s?.a ?? 0;
      if (!s) smooth.current[v] = { x: pose.x, z: pose.z, a: ang };
      else {
        const k = 1 - Math.pow(0.0005, dt);
        s.x += (pose.x - s.x) * k; s.z += (pose.z - s.z) * k;
        let da = ang - s.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
        s.a += da * (1 - Math.pow(0.002, dt));
      }
      const S = smooth.current[v]!;
      g.position.set(S.x, pose.moving ? Math.abs(Math.sin(c.elapsedTime * 9 + i)) * 0.015 : 0, S.z);
      g.rotation.y = S.a;
      const h = halo.current[v];
      if (h) {
        h.visible = pose.carrying || followed === v;
        const k = (c.elapsedTime * 0.9 + i * 0.3) % 1;
        h.scale.setScalar(0.25 + k * 0.35);
        (h.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - k);
      }
    });
  });

  return (
    <>
      {vehicles.map((v, i) => (
        <group key={v} ref={(r) => { refs.current[v] = r; }} visible={false}
          onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onPick?.(v); }}>
          <group scale={followed === v ? 1.25 : 1.1}><Bus v={v} /></group>
          <mesh ref={(r) => { halo.current[v] = r; }} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={haloMat[i]}>
            <ringGeometry args={[0.8, 1, 32]} />
          </mesh>
          {/* larger invisible hit target for fingers */}
          <mesh visible={false}><boxGeometry args={[0.7, 0.5, 0.5]} /><meshBasicMaterial /></mesh>
        </group>
      ))}
    </>
  );
}

/** World positions along a shuttle's route between two clock times (for the glowing ribbon). */
export function routePoints(day: DayKey, v: VehId, t0: number, t1: number, steps = 60): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    const p = shuttlePose(day, v, t0 + ((t1 - t0) * i) / steps);
    if (p) out.push(new THREE.Vector3(p.x, 0.03, p.z));
  }
  return out;
}

export { clay };
