import { useMemo, useRef, type ReactNode } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { BUILDINGS, BLOCKS, RIVER, SLAB, STREET_LINES, HIGHWAY_LINE, node, type Building } from './world';
import { P, rbox, cyl, sphere, clay, lampMat, labelTexture, rng } from './clay';
import { Church, Basilica, Caboose, Maker, Whaler, Pocketbook, Navigator, Voco, Depot, RowHouses, Trees, M } from './models';

const _q = new THREE.Quaternion();
/** Children always face the camera. */
export function Billboard({ children, position }: { children: ReactNode; position?: [number, number, number] }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    if (!g.current || !g.current.parent) return;
    g.current.parent.getWorldQuaternion(_q);
    g.current.quaternion.copy(_q.invert().multiply(camera.quaternion));
  });
  return <group ref={g} position={position}>{children}</group>;
}

const MODEL: Record<Building['model'], (o: { bell?: boolean }) => JSX.Element> = {
  church: (o) => <group scale={1.25}><Church bellSwing={o.bell ? 1 : 0} /></group>, basilica: () => <group scale={1.0}><Basilica /></group>, caboose: () => <group scale={1.15}><Caboose /></group>,
  maker: () => <group scale={1.2}><Maker /></group>, whaler: () => <group scale={1.2}><Whaler /></group>, pocketbook: () => <group scale={1.2}><Pocketbook /></group>, navigator: () => <group scale={1.2}><Navigator /></group>, voco: () => <Voco />, depot: () => <Depot />,
};
const HEIGHT: Record<string, number> = { church: 2.15, basilica: 1.45, caboose: 0.85, maker: 1.0, whaler: 0.95, pocketbook: 0.75, navigator: 0.9, voco: 1.1 };

function Label({ b, highlight, home }: { b: Building; highlight?: boolean; home?: boolean }) {
  const tex = useMemo(() => labelTexture(b.name, home ? 'You’re staying here' : b.kind === 'venue' ? 'Wedding venue' : 'Shuttle stop', home ? '#b08d4f' : b.kind === 'venue' ? '#b3412f' : '#2f4a3a'), [b, home]);
  const aspect = tex.image.width / tex.image.height;
  const h = 0.26;
  return (
    <Billboard position={[0, HEIGHT[b.model] + 0.28, 0]}>
      <mesh renderOrder={10} scale={highlight ? 1.15 : 1}>
        <planeGeometry args={[h * aspect, h]} />
        <meshBasicMaterial map={tex} transparent depthTest={false} toneMapped={false} />
      </mesh>
    </Billboard>
  );
}

/** Gold pennant over the guest's hotel, waving in the wind. */
function HomeFlag({ y }: { y: number }) {
  const flag = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => new THREE.PlaneGeometry(0.28, 0.16, 10, 4), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);
  useFrame(({ clock }) => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3] + 0.14;
      pos.setZ(i, Math.sin(clock.elapsedTime * 5 - x * 18) * 0.03 * (x / 0.28));
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });
  return (
    <group position={[0, y, 0]}>
      <M g={cyl(0.008, 0.008, 0.5, 6)} c={P.navy} p={[0, 0.25, 0]} />
      <mesh ref={flag} geometry={geo} position={[0.14, 0.42, 0]} castShadow>
        <meshStandardMaterial color="#e2b04f" emissive="#b07a1f" emissiveIntensity={0.35} side={THREE.DoubleSide} roughness={0.6} />
      </mesh>
    </group>
  );
}

export function Buildings({ onPick, labelIds, popId, bell, homeId }: {
  onPick?: (b: Building, e: ThreeEvent<MouseEvent>) => void; labelIds?: Set<string> | null; popId?: string | null; bell?: boolean; homeId?: string | null;
}) {
  const refs = useRef<Record<string, THREE.Group | null>>({});
  const spring = useRef<Record<string, { s: number; v: number }>>({});
  // springy "pop-up" when the camera arrives at a building
  useMemo(() => { if (popId) spring.current[popId] = { s: 0.35, v: 0 }; }, [popId]);
  useFrame((_, dt) => {
    const step = Math.min(dt, 1 / 30);
    for (const [id, st] of Object.entries(spring.current)) {
      const g = refs.current[id];
      if (!g) continue;
      const a = -140 * (st.s - 1) - 10 * st.v;
      st.v += a * step; st.s += st.v * step;
      const sq = 1 + (1 - st.s) * 0.35;
      g.scale.set(sq, Math.max(0.05, st.s), sq);
      if (Math.abs(st.s - 1) < 0.002 && Math.abs(st.v) < 0.01) { g.scale.set(1, 1, 1); delete spring.current[id]; }
    }
  });
  return (
    <>
      {BUILDINGS.map((b) => (
        <group key={b.id} position={[b.at[0], 0, b.at[1]]} onClick={(e) => { e.stopPropagation(); onPick?.(b, e); }}>
          <group ref={(r) => { refs.current[b.id] = r; }}>
            <group rotation={[0, b.rot, 0]} scale={b.scale ?? 1}>{MODEL[b.model]({ bell })}</group>
          </group>
          {(!labelIds || labelIds.has(b.id)) && <Label b={b} highlight={!!labelIds} home={homeId === b.id} />}
          {homeId === b.id && <HomeFlag y={HEIGHT[b.model] - 0.15} />}
        </group>
      ))}
      <group position={[node('depot')[0], 0, node('depot')[1]]} rotation={[0, Math.PI / 2, 0]}>
        <Depot />
      </group>
    </>
  );
}

/** Gentle snowfall around the town (skipped for Reduce Motion). */
export function Snow({ count = 420 }: { count?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const flakes = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: count }, () => ({ x: -7 + r() * 12, y: r() * 1.7, z: -5.5 + r() * 11, sp: 0.12 + r() * 0.12, ph: r() * 6 }));
  }, [count]);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useFrame(({ clock }, dt) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    flakes.forEach((f, i) => {
      f.y -= f.sp * dt;
      if (f.y < 0) f.y += 1.7;
      m.makeTranslation(f.x + Math.sin(t * 0.7 + f.ph) * 0.12, f.y, f.z + Math.cos(t * 0.5 + f.ph) * 0.08);
      ref.current!.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[sphere(0.011, 6), undefined, count]}>
      <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
    </instancedMesh>
  );
}

function segBoxes(lines: [number, number][][], width: number) {
  const out: { x: number; z: number; len: number; ang: number }[] = [];
  lines.forEach((l) => {
    for (let i = 1; i < l.length; i++) {
      const [x0, z0] = l[i - 1], [x1, z1] = l[i];
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len < 0.01) continue;
      out.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, len: len + width, ang: Math.atan2(-(z1 - z0), x1 - x0) });
    }
  });
  return out;
}

function Roads() {
  const streets = useMemo(() => segBoxes(STREET_LINES, 0.19), []);
  const hwy = useMemo(() => segBoxes([HIGHWAY_LINE], 0.2), []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const ref2 = useRef<THREE.InstancedMesh>(null);
  const done = useRef(false);
  useFrame(() => {
    if (done.current || !ref.current || !ref2.current) return;
    done.current = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    streets.forEach((r, i) => { q.setFromAxisAngle(up, r.ang); m.compose(p.set(r.x, 0.004, r.z), q, s.set(r.len, 1, 0.19)); ref.current!.setMatrixAt(i, m); });
    hwy.forEach((r, i) => { q.setFromAxisAngle(up, r.ang); m.compose(p.set(r.x, 0.005, r.z), q, s.set(r.len, 1, 0.2)); ref2.current!.setMatrixAt(i, m); });
    ref.current.instanceMatrix.needsUpdate = true; ref2.current.instanceMatrix.needsUpdate = true;
  });
  const g = useMemo(() => new THREE.BoxGeometry(1, 0.012, 1), []);
  return (
    <>
      <instancedMesh ref={ref} args={[g, clay('#a8a097', { rough: 0.95 }), streets.length]} receiveShadow />
      <instancedMesh ref={ref2} args={[g, clay('#98918a', { rough: 0.95 }), hwy.length]} receiveShadow />
    </>
  );
}

function Lamps() {
  const spots = useMemo(() => {
    const out: [number, number][] = [];
    for (let x = -3.2; x <= 3.4; x += 0.55) { out.push([x, -0.5 - 0.13]); out.push([x + 0.27, -0.5 + 0.13]); }
    return out;
  }, []);
  return (
    <>
      {spots.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <M g={cyl(0.008, 0.012, 0.22, 6)} c={P.navy} p={[0, 0.11, 0]} />
          <mesh geometry={sphere(0.022, 10)} material={lampMat} position={[0, 0.23, 0]} />
        </group>
      ))}
    </>
  );
}

function Mountains() {
  const peaks = useMemo(() => {
    const r = rng(17);
    const out: { x: number; z: number; h: number; w: number; c: string }[] = [];
    for (let z = SLAB.z0 - 0.5; z <= SLAB.z1 + 0.5; z += 1.1) {
      out.push({ x: -8.2 + r() * 0.6, z: z + r() * 0.5, h: 1.6 + r() * 1.4, w: 1.1 + r() * 0.6, c: r() < 0.5 ? P.mountain : P.mountain2 });
      out.push({ x: -9.2 + r() * 0.3, z: z + 0.55 + r() * 0.4, h: 2.4 + r() * 1.6, w: 1.4 + r() * 0.6, c: P.mountain2 });
    }
    return out;
  }, []);
  return (
    <>
      {peaks.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <M g={sphere(1, 20)} c={p.c} s={[p.w, p.h, p.w]} />
          <M g={sphere(1, 20)} c={P.snow} p={[0, p.h * 0.72, 0]} s={[p.w * 0.45, p.h * 0.3, p.w * 0.45]} />
        </group>
      ))}
    </>
  );
}

function Bridge() {
  const [x0, z0] = node('wb'), [x1, z1] = node('eb');
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(-(z1 - z0), x1 - x0);
  return (
    <group position={[cx, 0, cz]} rotation={[0, ang, 0]}>
      <M g={rbox(len, 0.05, 0.24, 0.02)} c="#7d8b7a" p={[0, 0.28, 0]} />
      {[-0.5, 0.5].map((o) => (
        <group key={o} position={[o * 0.9, 0, 0]}>
          <M g={rbox(0.08, 0.3, 0.2, 0.02)} c="#6e7b6b" p={[0, 0.13, 0]} />
        </group>
      ))}
      {[-0.11, 0.11].map((zz) => (
        <mesh key={zz} position={[0, 0.3, zz]} castShadow>
          <torusGeometry args={[0.55, 0.018, 6, 24, Math.PI]} />
          <meshStandardMaterial color="#5f6d5d" roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

export function Ground({ onBackground }: { onBackground?: () => void }) {
  const eastW = SLAB.x1 - RIVER.x1, westW = RIVER.x0 - SLAB.x0, depth = SLAB.z1 - SLAB.z0, cz = (SLAB.z0 + SLAB.z1) / 2;
  return (
    <group onClick={onBackground}>
      {/* walnut base of the model */}
      <M g={rbox(SLAB.x1 - SLAB.x0 + 0.3, 0.4, depth + 0.3, 0.12, 3)} c={P.base} p={[(SLAB.x0 + SLAB.x1) / 2, -0.28, cz]} />
      <M g={rbox(eastW, 0.12, depth, 0.05)} c={P.snow} p={[RIVER.x1 + eastW / 2, -0.06, cz]} />
      <M g={rbox(westW, 0.12, depth, 0.05)} c={P.snow} p={[SLAB.x0 + westW / 2, -0.06, cz]} />
      {/* river */}
      <mesh position={[(RIVER.x0 + RIVER.x1) / 2, -0.07, cz]} receiveShadow>
        <boxGeometry args={[RIVER.x1 - RIVER.x0 + 0.06, 0.08, depth]} />
        <meshStandardMaterial color={P.water} roughness={0.25} metalness={0.05} />
      </mesh>
      {/* rail line along the east bank */}
      {[-0.035, 0.035].map((o) => <M key={o} g={rbox(0.012, 0.012, depth - 0.2, 0.005)} c={P.slate} p={[RIVER.x1 + 0.1 + o, 0.006, cz]} />)}
    </group>
  );
}

export function Diorama({ onPick, onBackground, labelIds = null, popId = null, bell = false, homeId = null, snow = true }: {
  onPick?: (b: Building, e: ThreeEvent<MouseEvent>) => void; onBackground?: () => void; labelIds?: Set<string> | null; popId?: string | null; bell?: boolean; homeId?: string | null; snow?: boolean;
}) {
  const { houses, trees } = useMemo(() => {
    const r = rng(42);
    // Muted, snow-washed tones so the filler reads as background and the key buildings stand out.
    const colors = [P.brick, P.navy, P.cream, P.sage, P.mustard, P.dustyBlue, P.blush, '#b7a48a', P.ever2]
      .map((c) => '#' + new THREE.Color(c).lerp(new THREE.Color('#e9e5de'), 0.62).getHexString());
    const houses: { x: number; z: number; w: number; d: number; h: number; c: string; rot: number }[] = [];
    const trees: { x: number; z: number; s: number }[] = [];
    const clear = (x: number, z: number, rad: number) => BUILDINGS.every((b) => Math.hypot(b.at[0] - x, b.at[1] - z) > rad);
    BLOCKS.forEach((bk) => {
      const bw = bk.x1 - bk.x0, bd = bk.z1 - bk.z0;
      if (bk.park) {
        for (let i = 0; i < 6; i++) trees.push({ x: bk.x0 + 0.1 + r() * (bw - 0.2), z: bk.z0 + 0.1 + r() * (bd - 0.2), s: 0.7 + r() * 0.4 });
        return;
      }
      // two rows of houses facing the north and south streets
      const n = Math.max(2, Math.round(bw / 0.24));
      const hw = bw / n;
      for (const row of [0, 1]) {
        for (let i = 0; i < n; i++) {
          const x = bk.x0 + hw * (i + 0.5);
          const d = Math.min(0.3, bd * 0.38);
          const z = row === 0 ? bk.z0 + d / 2 + 0.01 : bk.z1 - d / 2 - 0.01;
          if (!clear(x, z, 0.78) || r() < 0.3) continue;
          houses.push({ x, z, w: hw * 0.78, d: d * 0.85, h: 0.14 + r() * 0.12, c: colors[Math.floor(r() * colors.length)], rot: 0 });
        }
      }
      if (r() < 0.6) trees.push({ x: (bk.x0 + bk.x1) / 2 + (r() - 0.5) * 0.2, z: (bk.z0 + bk.z1) / 2, s: 0.55 + r() * 0.3 });
    });
    // riverbank and Coxsackie side trees
    for (let z = SLAB.z0 + 0.3; z < SLAB.z1 - 0.2; z += 0.32) {
      if (r() < 0.75) trees.push({ x: RIVER.x0 - 0.25 - r() * 0.9, z: z + r() * 0.15, s: 0.6 + r() * 0.5 });
      if (r() < 0.35 && Math.abs(z - 0.4) > 1.7) trees.push({ x: RIVER.x1 + 0.3 + r() * 0.12, z, s: 0.5 + r() * 0.3 });
    }
    for (let i = 0; i < 30; i++) trees.push({ x: 3.7 + r() * 1.2, z: SLAB.z0 + 0.3 + r() * (SLAB.z1 - SLAB.z0 - 0.6), s: 0.6 + r() * 0.5 });
    // a few Coxsackie houses near voco
    const [vx, vz] = node('voco');
    for (let i = 0; i < 7; i++) houses.push({ x: vx - 0.3 + r() * 1.3, z: vz + 0.6 + r() * 1.4, w: 0.2, d: 0.22, h: 0.16 + r() * 0.1, c: colors[Math.floor(r() * colors.length)], rot: 0 });
    return { houses, trees };
  }, []);

  return (
    <group>
      <Ground onBackground={onBackground} />
      <Roads />
      <Mountains />
      <Bridge />
      <Lamps />
      <RowHouses spots={houses} />
      <Trees spots={trees} />
      <Buildings onPick={onPick} labelIds={labelIds} popId={popId} bell={bell} homeId={homeId} />
      {snow && <Snow />}
    </group>
  );
}
