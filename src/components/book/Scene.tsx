import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';

export const W = 1.6; // page width
export const H = 2.2; // page height (along z)
export const LEAVES = 4; // flippable leaves: cover + 3 pages
export const SPREADS = 5; // 0 = closed cover, 1..4 = open spreads

export interface Textures {
  [k: string]: THREE.Texture;
}

export interface PinDef {
  id: string;
  spread: number;
  label: string;
  pos: [number, number, number];
  tag: THREE.Texture;
  color?: string;
  onClick: (p: THREE.Vector3) => void;
}

export interface PopDef {
  spread: number;
  tex: THREE.Texture;
  w: number;
  h: number;
  x: number;
  z: number;
  delay?: number; // 0..0.5, staggers the fold-up
  tilt?: number; // y-rotation for photos
}

const _q = new THREE.Quaternion();
/** Keeps its children facing the camera (minimal stand-in for drei's Billboard). */
function Billboard({ children, position }: { children: React.ReactNode; position?: [number, number, number] }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    if (!g.current || !g.current.parent) return;
    g.current.parent.getWorldQuaternion(_q);
    g.current.quaternion.copy(_q.invert().multiply(camera.quaternion));
  });
  return <group ref={g} position={position}>{children}</group>;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeTurn = (a: number) => (a < 0.5 ? 4 * a * a * a : 1 - Math.pow(-2 * a + 2, 3) / 2);

/** How open spread k is (0..1), given the continuous page-turn progress p. */
export function openness(k: number, p: number) {
  const prev = k === 0 ? 1 : clamp01(p - (k - 1));
  const next = k >= LEAVES ? 0 : clamp01(p - k);
  return k === 0 ? 1 - clamp01(p) : smooth(0.45, 1, prev) * (1 - smooth(0, 0.55, next));
}

// Centre heights of each leaf in the right (unturned) and left (turned) stacks, accounting for the thick cover.
const STACK: [number, number][] = [[0.051, 0.031], [0.033, 0.049], [0.027, 0.055], [0.021, 0.061]];

function Leaf({ i, front, back, grain, progress, thick }: { i: number; front: THREE.Texture; back: THREE.Texture; grain: THREE.Texture; progress: MutableRefObject<number>; thick: number }) {
  const g = useRef<THREE.Group>(null);
  const mats = useMemo(() => {
    const edge = new THREE.MeshStandardMaterial({ color: i === 0 ? '#1f2a44' : '#efe6d4', roughness: 0.9 });
    const top = new THREE.MeshStandardMaterial({ map: front, roughness: 0.92, bumpMap: i === 0 ? null : grain, bumpScale: 0.6 });
    const bottom = new THREE.MeshStandardMaterial({ map: back, roughness: 0.92, bumpMap: grain, bumpScale: 0.6 });
    return [edge, edge, top, bottom, edge, edge];
  }, [front, back, grain, i]);
  // The bottom face of a box is mirrored when the leaf lands on the left; flip its texture to read correctly.
  useEffect(() => { back.wrapS = back.wrapT = THREE.RepeatWrapping; back.repeat.set(-1, -1); back.needsUpdate = true; }, [back]);

  useFrame(() => {
    if (!g.current) return;
    const a = clamp01(progress.current - i);
    const e = easeTurn(a);
    g.current.rotation.z = e * Math.PI;
    // stack heights: unturned leaves pile on the right, turned ones on the left
    const [yRight, yLeft] = STACK[i];
    g.current.position.y = yRight + (yLeft - yRight) * e + Math.sin(e * Math.PI) * 0.05;
  });

  return (
    <group ref={g}>
      <mesh position={[W / 2, 0, 0]} material={mats} castShadow receiveShadow>
        <boxGeometry args={[W, thick, H]} />
      </mesh>
    </group>
  );
}

function PopUp({ d, progress }: { d: PopDef; progress: MutableRefObject<number> }) {
  const hinge = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.Mesh>(null);
  const [mat, depth] = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ map: d.tex, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide, roughness: 0.95 });
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: d.tex, alphaTest: 0.5 });
    return [m, dm];
  }, [d.tex]);
  useFrame(() => {
    if (!hinge.current || !mesh.current) return;
    const o = openness(d.spread, progress.current);
    const rise = smooth(d.delay ?? 0, 1, o);
    hinge.current.rotation.x = -(Math.PI / 2) * (1 - rise);
    hinge.current.visible = o > 0.01;
  });
  return (
    <group position={[d.x, 0.05, d.z]} rotation={[0, d.tilt ?? 0, 0]}>
      <group ref={hinge}>
        <mesh ref={mesh} position={[0, d.h / 2, 0]} material={mat} customDepthMaterial={depth} castShadow receiveShadow>
          <planeGeometry args={[d.w, d.h]} />
        </mesh>
      </group>
    </group>
  );
}

function Pin({ d, progress, active }: { d: PinDef; progress: MutableRefObject<number>; active: boolean }) {
  const g = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);
  const [hover, setHover] = useState(false);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const o = openness(d.spread, progress.current);
    const s = smooth(0.7, 1, o);
    g.current.scale.setScalar(Math.max(0.0001, s));
    g.current.visible = s > 0.01;
    g.current.position.y = d.pos[1] + Math.sin(clock.elapsedTime * 2 + d.pos[0] * 3) * 0.03;
    if (halo.current) {
      const k = (clock.elapsedTime * 0.8 + d.pos[0]) % 1;
      halo.current.scale.setScalar(1 + k * 1.6);
      (halo.current.material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - k);
    }
  });
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!active) return;
    d.onClick(new THREE.Vector3(...d.pos));
  };
  const color = d.color ?? '#e8c477';
  return (
    <group ref={g} position={d.pos}>
      <group
        onClick={click}
        onPointerOver={() => { setHover(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
      >
        {/* generous invisible hit area for fingers */}
        <mesh visible={false}>
          <sphereGeometry args={[0.26, 12, 12]} />
          <meshBasicMaterial />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.075, 24, 24]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={hover ? 2.2 : 1.3} />
        </mesh>
        <Billboard>
          <mesh ref={halo}>
            <ringGeometry args={[0.09, 0.12, 32]} />
            <meshBasicMaterial color={color} transparent opacity={0.5} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <planeGeometry args={[0.66, 0.27]} />
            <meshBasicMaterial map={d.tag} transparent alphaTest={0.1} toneMapped={false} />
          </mesh>
        </Billboard>
        <mesh position={[0, -d.pos[1] / 2 + 0.02, 0]}>
          <cylinderGeometry args={[0.006, 0.006, d.pos[1] - 0.06, 6]} />
          <meshStandardMaterial color="#b08d4f" />
        </mesh>
      </group>
    </group>
  );
}

/** Little shuttle tokens that drive back and forth across the Getting Around spread. */
function Shuttles({ progress, tex }: { progress: MutableRefObject<number>; tex: THREE.Texture[] }) {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const o = openness(3, progress.current);
    refs.current.forEach((g, i) => {
      if (!g) return;
      const t = clock.elapsedTime * (0.18 + i * 0.05) + i * 0.33;
      const u = (Math.sin(t * Math.PI * 2) + 1) / 2;
      g.position.set(-1.25 + u * 2.5, 0.05 + 0.09 * smooth(0.6, 1, o), -0.42 + i * 0.13);
      g.scale.setScalar(Math.max(0.0001, smooth(0.6, 1, o)));
      g.rotation.y = Math.cos(t * Math.PI * 2) >= 0 ? 0 : Math.PI;
    });
  });
  return (
    <>
      {tex.map((t, i) => (
        <group key={i} ref={(r) => { refs.current[i] = r; }}>
          <mesh castShadow>
            <boxGeometry args={[0.3, 0.14, 0.11]} />
            <meshStandardMaterial color={['#0d7a70', '#8b3a77', '#a8670a'][i]} roughness={0.6} />
          </mesh>
          <Billboard position={[0, 0.2, 0]}>
            <mesh>
              <circleGeometry args={[0.07, 24]} />
              <meshBasicMaterial map={t} toneMapped={false} />
            </mesh>
          </Billboard>
        </group>
      ))}
    </>
  );
}

function CameraRig({ spread, focus, progress }: { spread: number; focus: THREE.Vector3 | null; progress: MutableRefObject<number> }) {
  const { camera, size } = useThree();
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const mv = (e: PointerEvent) => { pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1; pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1; };
    window.addEventListener('pointermove', mv);
    return () => window.removeEventListener('pointermove', mv);
  }, []);
  const look = useRef(new THREE.Vector3(0.8, 0, 0));
  useFrame((_, dt) => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const p = progress.current;
    const closed = 1 - clamp01(p);
    // frame the closed book (one page) or the open spread (two pages)
    const spanW = closed > 0.5 ? W + 0.9 : 2 * W + 0.12;
    const vfov = (cam.fov * Math.PI) / 180;
    const tilt = THREE.MathUtils.lerp(0.95, 1.22, closed); // radians from horizontal
    // On-screen height: the page seen at an angle plus the pop-ups standing ~1.8 units tall.
    const spanH = H * Math.sin(tilt) + 2.4 * (1 - closed) * Math.cos(tilt) + 0.35;
    const distW = spanW / 2 / (Math.tan(vfov / 2) * aspect);
    const distH = spanH / 2 / Math.tan(vfov / 2);
    let dist = Math.max(distW, distH) * (spread === 0 ? 1.12 : 1.0);
    const target = new THREE.Vector3(THREE.MathUtils.lerp(0, W / 2, closed), 0.45 * (1 - closed), THREE.MathUtils.lerp(0.05, 0.42, closed));
    let t2 = tilt;
    if (focus) {
      target.lerp(focus, 0.75);
      dist *= 0.55;
      t2 = 0.85;
    }
    const sway = focus ? 0 : 0.12;
    const desired = new THREE.Vector3(
      target.x + pointer.current.x * sway,
      target.y + Math.sin(t2) * dist - pointer.current.y * sway * 0.5,
      target.z + Math.cos(t2) * dist,
    );
    const k = 1 - Math.pow(0.04, dt);
    cam.position.lerp(desired, k);
    look.current.lerp(target, k);
    cam.lookAt(look.current);
  });
  return null;
}

export function Scene({
  tex, pops, pins, spread, progress, focus, onBackground,
}: {
  tex: Textures; pops: PopDef[]; pins: PinDef[]; spread: number; progress: MutableRefObject<number>; focus: THREE.Vector3 | null; onBackground: () => void;
}) {
  const grain = tex.grain;
  return (
    <>
      <color attach="background" args={['#17203a']} />
      <fog attach="fog" args={['#17203a', 9, 22]} />
      <hemisphereLight args={['#fff6e0', '#2e3c5e', 0.75]} />
      <directionalLight
        position={[-2.6, 6, 3.2]} intensity={2.1} color="#fff2d6" castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-3} shadow-camera-right={3} shadow-camera-top={3} shadow-camera-bottom={-3}
        shadow-bias={-0.0008} shadow-normalBias={0.02}
      />
      <pointLight position={[0, 1.5, 1.8]} intensity={0.6} color="#ffd9a0" distance={6} />

      {/* table */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow onClick={onBackground}>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#26304d" roughness={1} />
      </mesh>
      {/* back cover board */}
      <mesh position={[W / 2 + 0.01, -0.005, 0]} castShadow receiveShadow>
        <boxGeometry args={[W + 0.06, 0.03, H + 0.08]} />
        <meshStandardMaterial color="#1f2a44" roughness={0.85} />
      </mesh>
      {/* static last page (spread 4, right side) */}
      <mesh position={[W / 2, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[W, H]} />
        <meshStandardMaterial map={tex.p4r} bumpMap={grain} bumpScale={0.6} roughness={0.92} />
      </mesh>

      <Leaf i={0} front={tex.cover} back={tex.p1l} grain={grain} progress={progress} thick={0.03} />
      <Leaf i={1} front={tex.p1r} back={tex.p2l} grain={grain} progress={progress} thick={0.006} />
      <Leaf i={2} front={tex.p2r} back={tex.p3l} grain={grain} progress={progress} thick={0.006} />
      <Leaf i={3} front={tex.p3r} back={tex.p4l} grain={grain} progress={progress} thick={0.006} />

      {pops.map((d, i) => <PopUp key={i} d={d} progress={progress} />)}
      {pins.map((d) => <Pin key={d.id} d={d} progress={progress} active={spread === d.spread} />)}
      <Shuttles progress={progress} tex={[tex.r1, tex.r2, tex.r3]} />
      <CameraRig spread={spread} focus={focus} progress={progress} />
    </>
  );
}
