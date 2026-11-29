import { useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { P, rbox, gable, cyl, sphere, clay, windowMat, rng } from './clay';

type V3 = [number, number, number];

export function M({ g, c, p = [0, 0, 0], r, s, mat }: { g: THREE.BufferGeometry; c?: string; p?: V3; r?: V3; s?: V3 | number; mat?: THREE.Material }) {
  return <mesh geometry={g} material={mat ?? clay(c ?? '#fff')} position={p} rotation={r} scale={s} castShadow receiveShadow />;
}

/** Window panes on a facade facing +z. */
function Windows({ x0, x1, y0, y1, z, cols, rows, w = 0.055, h = 0.075, arch = false }: { x0: number; x1: number; y0: number; y1: number; z: number; cols: number; rows: number; w?: number; h?: number; arch?: boolean }) {
  const items: ReactNode[] = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = cols === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (cols - 1);
    const y = rows === 1 ? (y0 + y1) / 2 : y0 + ((y1 - y0) * j) / (rows - 1);
    items.push(<mesh key={`${i}-${j}`} geometry={rbox(w, h, 0.02, arch ? w / 2 - 0.002 : 0.01)} material={windowMat} position={[x, y, z]} />);
  }
  return <>{items}</>;
}

/** Church of St. Mary: brick nave, bell tower with a swinging bell, spire. */
export function Church({ bellSwing = 0 }: { bellSwing?: number }) {
  const bell = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (bell.current) bell.current.rotation.x = Math.sin(clock.elapsedTime * 3.2) * 0.5 * bellSwing;
  });
  return (
    <group>
      <M g={rbox(0.5, 0.42, 0.9, 0.04)} c={P.brick} p={[0, 0.21, -0.1]} />
      <M g={gable(0.9, 0.28, 0.58)} c={P.roofDark} p={[0, 0.42, -0.1]} r={[0, Math.PI / 2, 0]} />
      <M g={gable(0.92, 0.04, 0.6)} c={P.snow} p={[0, 0.66, -0.1]} r={[0, Math.PI / 2, 0]} s={[1, 0.6, 0.5]} />
      {/* tower */}
      <M g={rbox(0.28, 1.0, 0.28, 0.04)} c={P.brickDark} p={[0, 0.5, 0.42]} />
      <M g={rbox(0.3, 0.05, 0.3, 0.02)} c={P.cream} p={[0, 1.0, 0.42]} />
      <M g={rbox(0.2, 0.2, 0.3, 0.03)} c="#2a1f1f" p={[0, 0.86, 0.42]} />
      <group ref={bell} position={[0, 0.94, 0.5]}>
        <M g={cyl(0.03, 0.06, 0.08, 14)} c={P.gold} p={[0, -0.06, 0]} />
      </group>
      <M g={cyl(0.0, 0.17, 0.5, 4)} c={P.navy} p={[0, 1.27, 0.42]} r={[0, Math.PI / 4, 0]} />
      <M g={rbox(0.015, 0.16, 0.015, 0.006)} c={P.gold} p={[0, 1.6, 0.42]} />
      <M g={rbox(0.09, 0.015, 0.015, 0.006)} c={P.gold} p={[0, 1.63, 0.42]} />
      {/* rose window + door */}
      <mesh geometry={cyl(0.07, 0.07, 0.02, 20)} material={windowMat} position={[0, 0.62, 0.565]} rotation={[Math.PI / 2, 0, 0]} />
      <M g={rbox(0.12, 0.2, 0.03, 0.05)} c="#3a2a22" p={[0, 0.1, 0.565]} />
      <Windows x0={-0.255} x1={-0.255} y0={0.24} y1={0.24} z={0} cols={1} rows={1} />
      {[-0.35, -0.1, 0.15].map((z) => (
        <group key={z}>
          <mesh geometry={rbox(0.02, 0.18, 0.08, 0.009)} material={windowMat} position={[0.255, 0.22, z]} />
          <mesh geometry={rbox(0.02, 0.18, 0.08, 0.009)} material={windowMat} position={[-0.255, 0.22, z]} />
        </group>
      ))}
    </group>
  );
}

/** Basilica Hudson: long 1880s brick hall with a clerestory and a tall chimney. */
export function Basilica({ smoke = true }: { smoke?: boolean }) {
  return (
    <group>
      <M g={rbox(1.55, 0.5, 0.62, 0.04)} c={P.brick} p={[0, 0.25, 0]} />
      <M g={gable(1.58, 0.3, 0.72)} c={P.roofDark} p={[0, 0.5, 0]} />
      <M g={gable(1.6, 0.05, 0.74)} c={P.snow} p={[0, 0.76, 0]} s={[1, 0.6, 0.45]} />
      <M g={rbox(0.9, 0.14, 0.2, 0.03)} c={P.brickDark} p={[0, 0.82, 0]} />
      <M g={rbox(0.92, 0.03, 0.22, 0.012)} c={P.snow} p={[0, 0.905, 0]} />
      <Windows x0={-0.4} x1={0.4} y0={0.83} y1={0.83} z={0.105} cols={8} rows={1} w={0.06} h={0.07} />
      {/* chimney */}
      <M g={cyl(0.07, 0.085, 1.4, 16)} c={P.brickDark} p={[0.62, 0.7, -0.2]} />
      <M g={cyl(0.085, 0.085, 0.05, 16)} c={P.navy} p={[0.62, 1.41, -0.2]} />
      {smoke && <Smoke at={[0.62, 1.45, -0.2]} />}
      {/* arched windows and doors facing +z */}
      <Windows x0={-0.62} x1={0.62} y0={0.25} y1={0.25} z={0.315} cols={8} rows={1} w={0.08} h={0.2} arch />
      <M g={rbox(0.2, 0.26, 0.03, 0.05)} c={P.navy} p={[0, 0.13, 0.32]} />
      <M g={rbox(0.5, 0.08, 0.03, 0.02)} c={P.cream} p={[0, 0.43, 0.32]} />
    </group>
  );
}

/** The Caboose: a red caboose on a short track. */
export function Caboose() {
  return (
    <group>
      <M g={rbox(0.12, 0.02, 1.3, 0.008)} c="#6b5a4a" p={[0.07, 0.01, 0]} />
      <M g={rbox(0.03, 0.025, 1.3, 0.01)} c={P.slate} p={[-0.08, 0.03, 0]} r={[0, 0, 0]} />
      <M g={rbox(0.03, 0.025, 1.3, 0.01)} c={P.slate} p={[0.12, 0.03, 0]} />
      {[-0.3, -0.2, 0.2, 0.3].map((z) => (
        <M key={z} g={cyl(0.055, 0.055, 0.3, 16)} c={P.navy} p={[0.02, 0.08, z]} r={[0, 0, Math.PI / 2]} />
      ))}
      <M g={rbox(0.3, 0.26, 0.82, 0.05)} c={P.caboose} p={[0.02, 0.27, 0]} />
      <M g={rbox(0.34, 0.04, 0.88, 0.02)} c={P.navy} p={[0.02, 0.42, 0]} />
      <M g={rbox(0.35, 0.025, 0.89, 0.012)} c={P.snow} p={[0.02, 0.45, 0]} />
      <M g={rbox(0.24, 0.12, 0.3, 0.04)} c={P.caboose} p={[0.02, 0.52, 0]} />
      <M g={rbox(0.28, 0.03, 0.34, 0.015)} c={P.navy} p={[0.02, 0.6, 0]} />
      <M g={rbox(0.29, 0.02, 0.35, 0.01)} c={P.snow} p={[0.02, 0.62, 0]} />
      <Windows x0={-0.25} x1={0.25} y0={0.29} y1={0.29} z={0} cols={3} rows={1} w={0.09} h={0.08} />
      {[0.175, -0.135].map((x) => (
        <group key={x} rotation={[0, x > 0 ? Math.PI / 2 : -Math.PI / 2, 0]} position={[x, 0, 0]}>
          <Windows x0={-0.25} x1={0.25} y0={0.29} y1={0.29} z={0} cols={3} rows={1} w={0.09} h={0.08} />
        </group>
      ))}
      <mesh geometry={rbox(0.07, 0.06, 0.02, 0.01)} material={windowMat} position={[0.02, 0.53, 0.15]} />
      {/* string lights */}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} geometry={sphere(0.012, 8)} material={windowMat} position={[0.19, 0.38 - Math.sin((i / 8) * Math.PI) * 0.04, -0.38 + i * 0.095]} />
      ))}
    </group>
  );
}

function Sign({ c = P.gold, w = 0.22, y = 0.2, z = 0.27 }: { c?: string; w?: number; y?: number; z?: number }) {
  return <M g={rbox(w, 0.06, 0.03, 0.015)} c={c} p={[0, y, z]} />;
}

/** The Maker: dark green Victorian mansion with a mansard roof and a porch. */
export function Maker() {
  return (
    <group>
      <M g={rbox(0.62, 0.52, 0.5, 0.04)} c={P.ever} p={[0, 0.26, 0]} />
      <M g={cyl(0.3, 0.44, 0.24, 4)} c={P.roofDark} p={[0, 0.64, 0]} r={[0, Math.PI / 4, 0]} s={[1.05, 1, 0.82]} />
      <M g={rbox(0.46, 0.035, 0.34, 0.015)} c={P.snow} p={[0, 0.775, 0]} />
      {[-0.17, 0.17].map((x) => <M key={x} g={rbox(0.09, 0.1, 0.08, 0.02)} c={P.cream} p={[x, 0.66, 0.2]} />)}
      {[-0.17, 0.17].map((x) => <mesh key={x} geometry={rbox(0.05, 0.06, 0.02, 0.01)} material={windowMat} position={[x, 0.66, 0.245]} />)}
      <Windows x0={-0.2} x1={0.2} y0={0.17} y1={0.38} z={0.255} cols={3} rows={2} />
      <M g={rbox(0.66, 0.03, 0.14, 0.012)} c={P.cream} p={[0, 0.18, 0.31]} />
      {[-0.28, -0.1, 0.1, 0.28].map((x) => <M key={x} g={cyl(0.012, 0.012, 0.17, 8)} c={P.cream} p={[x, 0.09, 0.36]} />)}
      <Sign y={0.45} z={0.26} />
    </group>
  );
}

/** Hudson Whaler: white clapboard inn with a gable roof. */
export function Whaler() {
  return (
    <group>
      <M g={rbox(0.56, 0.48, 0.46, 0.04)} c={P.cream} p={[0, 0.24, 0]} />
      <M g={gable(0.6, 0.28, 0.52)} c="#7a8899" p={[0, 0.48, 0]} />
      <M g={gable(0.62, 0.05, 0.54)} c={P.snow} p={[0, 0.715, 0]} s={[1, 0.6, 0.48]} />
      <Windows x0={-0.18} x1={0.18} y0={0.15} y1={0.36} z={0.235} cols={3} rows={2} />
      <M g={rbox(0.09, 0.16, 0.03, 0.02)} c={P.navy} p={[0, 0.08, 0.235]} />
      <Sign c={P.navy} y={0.27} z={0.25} w={0.16} />
    </group>
  );
}

/** Pocketbook Hudson: blue brick inn with a flat cornice and striped awning. */
export function Pocketbook() {
  return (
    <group>
      <M g={rbox(0.56, 0.46, 0.46, 0.04)} c={P.dustyBlue} p={[0, 0.23, 0]} />
      <M g={rbox(0.6, 0.05, 0.5, 0.02)} c={P.cream} p={[0, 0.47, 0]} />
      <M g={rbox(0.58, 0.04, 0.48, 0.02)} c={P.snow} p={[0, 0.51, 0]} />
      <Windows x0={-0.18} x1={0.18} y0={0.17} y1={0.36} z={0.235} cols={3} rows={2} />
      <M g={rbox(0.36, 0.03, 0.1, 0.012)} c={P.blush} p={[0, 0.27, 0.27]} r={[0.35, 0, 0]} />
      <Sign c={P.cream} y={0.08} z={0.245} w={0.2} />
    </group>
  );
}

/** Hudson Navigator: slate-blue inn with a white gable roof. */
export function Navigator() {
  return (
    <group>
      <M g={rbox(0.6, 0.48, 0.46, 0.04)} c={P.slate} p={[0, 0.24, 0]} />
      <M g={gable(0.64, 0.26, 0.52)} c={P.snow} p={[0, 0.48, 0]} />
      <Windows x0={-0.2} x1={0.2} y0={0.15} y1={0.36} z={0.235} cols={3} rows={2} />
      <M g={rbox(0.09, 0.16, 0.03, 0.02)} c={P.gold} p={[0, 0.08, 0.235]} />
    </group>
  );
}

/** voco James Newbury: taller modern hotel in Coxsackie. */
export function Voco() {
  return (
    <group>
      <M g={rbox(0.8, 1.0, 0.55, 0.04)} c="#3d4657" p={[0, 0.5, 0]} />
      <M g={rbox(0.82, 0.04, 0.57, 0.02)} c={P.snow} p={[0, 1.02, 0]} />
      <Windows x0={-0.3} x1={0.3} y0={0.18} y1={0.86} z={0.28} cols={5} rows={5} w={0.08} h={0.07} />
      <M g={rbox(0.32, 0.08, 0.03, 0.02)} c={P.caboose} p={[0, 0.94, 0.29]} />
    </group>
  );
}

export function Depot() {
  return (
    <group>
      <M g={rbox(0.7, 0.3, 0.5, 0.04)} c={P.slate} p={[0, 0.15, 0]} />
      <M g={rbox(0.72, 0.035, 0.52, 0.015)} c={P.snow} p={[0, 0.315, 0]} />
    </group>
  );
}

/** Instanced filler row houses for every city block. */
/** Background filler houses. Windows are off by default so they don't compete with the key buildings. */
export function RowHouses({ spots, windows = false }: { spots: { x: number; z: number; w: number; d: number; h: number; c: string; rot: number }[]; windows?: boolean }) {
  const body = useRef<THREE.InstancedMesh>(null);
  const cap = useRef<THREE.InstancedMesh>(null);
  const win = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => rbox(1, 1, 1, 0.06, 2), []);
  const winGeo = useMemo(() => rbox(0.05, 0.065, 0.02, 0.01, 1), []);
  const ready = useRef(false);
  useFrame(() => {
    if (ready.current || !body.current || !cap.current || !win.current) return;
    ready.current = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
    const up = new THREE.Vector3(0, 1, 0);
    let wi = 0;
    spots.forEach((h, i) => {
      q.setFromAxisAngle(up, h.rot);
      m.compose(p.set(h.x, h.h / 2, h.z), q, s.set(h.w, h.h, h.d));
      body.current!.setMatrixAt(i, m);
      body.current!.setColorAt(i, col.set(h.c));
      m.compose(p.set(h.x, h.h + 0.012, h.z), q, s.set(h.w + 0.02, 0.03, h.d + 0.02));
      cap.current!.setMatrixAt(i, m);
      // two windows on each of the four faces' front (+x after rotation) and one upper floor
      const fx = Math.cos(h.rot), fz = -Math.sin(h.rot);
      const face = new THREE.Vector3(fx * (h.w / 2 + 0.006), 0, fz * (h.w / 2 + 0.006));
      const side = new THREE.Vector3(-fz, 0, fx);
      for (const yy of [h.h * 0.35, h.h * 0.7]) for (const o of [-0.08, 0.08]) {
        if (wi >= 4 * spots.length) break;
        const qq = new THREE.Quaternion().setFromAxisAngle(up, h.rot + Math.PI / 2);
        m.compose(p.set(h.x + face.x + side.x * o * Math.min(1, h.d / 0.3), yy, h.z + face.z + side.z * o * Math.min(1, h.d / 0.3)), qq, s.set(1, 1, 1));
        win.current!.setMatrixAt(wi++, m);
      }
    });
    win.current!.count = wi;
    [body.current, cap.current, win.current].forEach((im) => { im!.instanceMatrix.needsUpdate = true; });
    if (body.current.instanceColor) body.current.instanceColor.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={body} args={[geo, clay('#ffffff'), spots.length]} castShadow receiveShadow />
      <instancedMesh ref={cap} args={[geo, clay(P.snow), spots.length]} castShadow receiveShadow />
      <instancedMesh ref={win} args={[winGeo, windowMat, spots.length * 4]} visible={windows} />
    </>
  );
}

/** Instanced snowy evergreen trees. */
export function Trees({ spots }: { spots: { x: number; z: number; s: number }[] }) {
  const trunk = useRef<THREE.InstancedMesh>(null);
  const a = useRef<THREE.InstancedMesh>(null);
  const b = useRef<THREE.InstancedMesh>(null);
  const snow = useRef<THREE.InstancedMesh>(null);
  const ready = useRef(false);
  useFrame(() => {
    if (ready.current || !trunk.current || !a.current || !b.current || !snow.current) return;
    ready.current = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    const col = new THREE.Color(); const r = rng(5);
    spots.forEach((t, i) => {
      m.compose(p.set(t.x, 0.05 * t.s, t.z), q, s.set(t.s, t.s, t.s)); trunk.current!.setMatrixAt(i, m);
      m.compose(p.set(t.x, 0.2 * t.s, t.z), q, s.set(t.s, t.s, t.s)); a.current!.setMatrixAt(i, m);
      m.compose(p.set(t.x, 0.36 * t.s, t.z), q, s.set(t.s * 0.72, t.s * 0.8, t.s * 0.72)); b.current!.setMatrixAt(i, m);
      m.compose(p.set(t.x, 0.45 * t.s, t.z), q, s.set(t.s * 0.4, t.s * 0.4, t.s * 0.4)); snow.current!.setMatrixAt(i, m);
      const c = col.set(r() < 0.5 ? P.ever : P.ever2);
      a.current!.setColorAt(i, c); b.current!.setColorAt(i, c);
    });
    [trunk.current, a.current, b.current, snow.current].forEach((im) => { im!.instanceMatrix.needsUpdate = true; if (im!.instanceColor) im!.instanceColor.needsUpdate = true; });
  });
  return (
    <>
      <instancedMesh ref={trunk} args={[cyl(0.02, 0.025, 0.1, 6), clay(P.trunk), spots.length]} castShadow />
      <instancedMesh ref={a} args={[cyl(0.0, 0.13, 0.26, 10), clay('#ffffff'), spots.length]} castShadow receiveShadow />
      <instancedMesh ref={b} args={[cyl(0.0, 0.13, 0.26, 10), clay('#ffffff'), spots.length]} castShadow receiveShadow />
      <instancedMesh ref={snow} args={[cyl(0.0, 0.13, 0.12, 10), clay(P.snow), spots.length]} />
    </>
  );
}

/** Soft rising chimney smoke made of clay puffs. */
export function Smoke({ at }: { at: V3 }) {
  const puffs = useRef<(THREE.Mesh | null)[]>([]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e9ecef', roughness: 1, transparent: true, opacity: 0.85 }), []);
  useFrame(({ clock }) => {
    puffs.current.forEach((m, i) => {
      if (!m) return;
      const k = (clock.elapsedTime * 0.25 + i / 6) % 1;
      m.position.set(at[0] + Math.sin(k * 3 + i) * 0.05 + k * 0.25, at[1] + k * 0.9, at[2] + k * 0.1);
      m.scale.setScalar(0.04 + k * 0.12);
      (m.material as THREE.MeshStandardMaterial).opacity = 0.85 * (1 - k);
    });
  });
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} ref={(r) => { puffs.current[i] = r; }} geometry={sphere(1, 12)} material={mat.clone()} />
      ))}
    </>
  );
}
