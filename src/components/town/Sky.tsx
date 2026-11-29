import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { windowMat, lampMat } from './clay';
import type { Clock } from './Shuttles3D';

// Early December in Hudson: sunrise ~7:05, sunset ~16:25.
interface Look { sky: string; sun: string; sunI: number; hemiI: number; elev: number; win: number; lamp: number }
const KEYS: [number, Look][] = [
  [10 * 60, { sky: '#cfdbe8', sun: '#fff3df', sunI: 2.3, hemiI: 1.0, elev: 0.75, win: 0.12, lamp: 0.05 }],
  [14 * 60 + 30, { sky: '#d3dbe4', sun: '#ffe9c7', sunI: 2.1, hemiI: 0.95, elev: 0.55, win: 0.15, lamp: 0.05 }],
  [16 * 60, { sky: '#f1cfae', sun: '#ffb36b', sunI: 1.8, hemiI: 0.8, elev: 0.25, win: 0.6, lamp: 0.4 }],
  [16 * 60 + 40, { sky: '#7a6d97', sun: '#ff8f5c', sunI: 0.9, hemiI: 0.6, elev: 0.08, win: 1.3, lamp: 1.4 }],
  [17 * 60 + 30, { sky: '#2b3658', sun: '#9fb4ff', sunI: 0.55, hemiI: 0.45, elev: 0.6, win: 1.9, lamp: 2.4 }],
  [23 * 60 + 59, { sky: '#1b2442', sun: '#9fb4ff', sunI: 0.5, hemiI: 0.4, elev: 0.65, win: 2.0, lamp: 2.6 }],
];

function lookAt(t: number): Look {
  if (t <= KEYS[0][0]) return KEYS[0][1];
  for (let i = 1; i < KEYS.length; i++) {
    if (t <= KEYS[i][0]) {
      const [t0, a] = KEYS[i - 1], [t1, b] = KEYS[i];
      const f = (t - t0) / (t1 - t0);
      const mix = (x: string, y: string) => '#' + new THREE.Color(x).lerp(new THREE.Color(y), f).getHexString();
      return {
        sky: mix(a.sky, b.sky), sun: mix(a.sun, b.sun), sunI: a.sunI + (b.sunI - a.sunI) * f, hemiI: a.hemiI + (b.hemiI - a.hemiI) * f,
        elev: a.elev + (b.elev - a.elev) * f, win: a.win + (b.win - a.win) * f, lamp: a.lamp + (b.lamp - a.lamp) * f,
      };
    }
  }
  return KEYS[KEYS.length - 1][1];
}

/** Lighting, sky and window glow that follow the simulation clock. */
export function Sky({ clock }: { clock: MutableRefObject<Clock> }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const { scene } = useThree();
  const bg = useMemo(() => new THREE.Color('#cfdbe8'), []);
  const tmp = useMemo(() => new THREE.Color(), []);
  useMemo(() => { scene.background = bg; scene.fog = new THREE.Fog(bg.clone(), 18, 40); }, [scene, bg]);

  useFrame((_, dt) => {
    const L = lookAt(clock.current.t);
    const k = 1 - Math.pow(0.05, dt);
    bg.lerp(tmp.set(L.sky), k);
    (scene.fog as THREE.Fog).color.copy(bg);
    if (sun.current) {
      sun.current.color.lerp(tmp.set(L.sun), k);
      sun.current.intensity += (L.sunI - sun.current.intensity) * k;
      // sun swings from the south-east toward the south-west through the day; the moon sits high at night
      const a = THREE.MathUtils.clamp((clock.current.t - 7 * 60) / (9.5 * 60), 0, 1);
      const az = -0.6 + a * 2.2;
      sun.current.position.set(Math.cos(az) * 9, 2 + L.elev * 10, Math.sin(az) * 9 + 3);
    }
    if (hemi.current) hemi.current.intensity += (L.hemiI - hemi.current.intensity) * k;
    windowMat.emissiveIntensity += (L.win - windowMat.emissiveIntensity) * k;
    lampMat.emissiveIntensity += (L.lamp - lampMat.emissiveIntensity) * k;
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={['#eef3fb', '#a99880', 1.0]} />
      <directionalLight ref={sun} position={[6, 10, 7]} intensity={2.2} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-11} shadow-camera-right={11} shadow-camera-top={9} shadow-camera-bottom={-9}
        shadow-bias={-0.0006} shadow-normalBias={0.02} />
    </>
  );
}
