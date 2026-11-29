import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { HorizontalTiltShiftShader } from 'three/examples/jsm/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/examples/jsm/shaders/VerticalTiltShiftShader.js';

/**
 * Miniature "tilt-shift" blur: sharp band where the camera is focused, soft above and below.
 * focus = height of the sharp band in screen UV (0 bottom, 1 top).
 */
export function TiltShift({ focus = 0.62, amount = 2.4 }: { focus?: number; amount?: number }) {
  const { gl, scene, camera, size } = useThree();
  const fx = useMemo(() => {
    const c = new EffectComposer(gl);
    c.addPass(new RenderPass(scene, camera));
    const h = new ShaderPass(HorizontalTiltShiftShader);
    const v = new ShaderPass(VerticalTiltShiftShader);
    c.addPass(h); c.addPass(v);
    c.addPass(new OutputPass());
    return { c, h, v };
  }, [gl, scene, camera]);
  useEffect(() => {
    const dpr = gl.getPixelRatio();
    fx.c.setPixelRatio(dpr);
    fx.c.setSize(size.width, size.height);
    fx.h.uniforms.h.value = amount / (size.width * dpr);
    fx.v.uniforms.v.value = amount / (size.height * dpr);
    fx.h.uniforms.r.value = focus; fx.v.uniforms.r.value = focus;
  }, [fx, size, gl, focus, amount]);
  useEffect(() => () => fx.c.dispose(), [fx]);
  useFrame(() => { fx.c.render(); }, 1);
  return null;
}

/** Watches frame times for a few seconds; calls onSlow once if the device can't keep up. */
export function PerfGuard({ onSlow }: { onSlow: () => void }) {
  const acc = useRef({ t: 0, n: 0, done: false, skip: 30 });
  useFrame((_, dt) => {
    const a = acc.current;
    if (a.done) return;
    if (a.skip > 0) { a.skip--; return; } // ignore warm-up frames
    a.t += dt; a.n++;
    if (a.t > 3) {
      a.done = true;
      if (a.t / a.n > 1 / 28) onSlow();
    }
  });
  return null;
}
