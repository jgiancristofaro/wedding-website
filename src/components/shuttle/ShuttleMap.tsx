import { useEffect, useRef, useState } from 'react';
import type { DayKey } from '../../data/shuttles';
import { createShuttleMap, SIM_RANGE } from './mapEngine';
import { nowMs, nyParts, weddingDay } from '../../lib/time';

type Api = ReturnType<typeof createShuttleMap>;

function liveMinute(): { day: DayKey; t: number } | null {
  const ms = nowMs();
  const d = weddingDay(ms);
  if (!d) return null;
  const t = nyParts(ms).min;
  const [a, b] = SIM_RANGE[d];
  return t >= a && t <= b ? { day: d, t } : null;
}

export default function ShuttleMap({ initialDay }: { initialDay: DayKey }) {
  const refs = {
    svg: useRef<SVGSVGElement>(null), box: useRef<HTMLDivElement>(null), scrub: useRef<HTMLInputElement>(null),
    clock: useRef<HTMLSpanElement>(null), caption: useRef<HTMLSpanElement>(null), playBtn: useRef<HTMLButtonElement>(null),
    fleetLive: useRef<HTMLDivElement>(null), marks: useRef<HTMLDivElement>(null), startLbl: useRef<HTMLSpanElement>(null), endLbl: useRef<HTMLSpanElement>(null),
  };
  const api = useRef<Api | null>(null);
  const [st, setSt] = useState<{ day: DayKey; cam: string; follow: string | null; speed: number }>({ day: initialDay, cam: 'auto', follow: null, speed: 6 });
  const live = liveMinute();

  useEffect(() => {
    const E = Object.fromEntries(Object.entries(refs).map(([k, r]) => [k, r.current])) as unknown as Parameters<typeof createShuttleMap>[0];
    const lv = liveMinute();
    api.current = createShuttleMap(E, {
      day: lv?.day ?? initialDay,
      t: lv?.t ?? null,
      onState: (s: { day: DayKey; cam: string; follow: string | null; speed: number }) => setSt(s),
    });
    return () => api.current?.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="smap">
      <div className="smap-head">
        <div>
          <p className="eyebrow">The fold-out map</p>
          <h3 className="display xs">Watch the day play out</h3>
          <p className="muted small">Press play or drag the slider. Tap a shuttle to follow it.</p>
        </div>
        <div className="seg" role="tablist" aria-label="Map day">
          {(['friday', 'saturday'] as DayKey[]).map((d) => (
            <button key={d} role="tab" aria-selected={st.day === d} onClick={() => api.current?.setDay(d)}>{d === 'friday' ? 'Friday' : 'Saturday'}</button>
          ))}
        </div>
      </div>
      <div className="map-box" ref={refs.box}>
        <svg ref={refs.svg} className="map-svg" role="img" aria-label="Animated map of shuttle positions in Hudson and Coxsackie" preserveAspectRatio="xMidYMid meet" />
        <div className="map-hud">
          <span className="clock" ref={refs.clock} />
          <span className="caption" ref={refs.caption} />
        </div>
        <div className="map-cam" role="group" aria-label="Map view">
          {[['auto', 'Auto'], ['hudson', 'Hudson'], ['all', 'Full route']].map(([k, l]) => (
            <button key={k} aria-pressed={!st.follow && st.cam === k} onClick={() => api.current?.setCam(k)}>{l}</button>
          ))}
        </div>
      </div>
      <div className="scrubber">
        <button className="play" ref={refs.playBtn} aria-label="Play">
          <svg className="i-play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z" /></svg>
          <svg className="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h4v14H7zm6 0h4v14h-4z" /></svg>
        </button>
        <div className="scrub-track">
          <input type="range" ref={refs.scrub} step="0.5" aria-label="Time of day" />
          <div className="scrub-marks" ref={refs.marks} />
          <div className="scrub-ends"><span ref={refs.startLbl} /><span ref={refs.endLbl} /></div>
        </div>
        <select aria-label="Playback speed" value={st.speed} onChange={(e) => api.current?.setSpeed(+e.target.value)}>
          <option value={3}>Slow</option>
          <option value={6}>Normal</option>
          <option value={15}>Fast</option>
        </select>
        {live && <button className="chip live-chip" onClick={() => { const l = liveMinute(); if (l) { api.current?.setDay(l.day, l.t); } }}>● Live</button>}
      </div>
      <div className="map-legend">
        <span><i className="lg-veh" />Shuttle (arrow shows direction)</span>
        <span><i className="lg-aboard" />Guests on board</span>
        <span><i className="lg-wait" />Guests waiting for pick-up</span>
        <span><i className="lg-here" />Guests at a venue</span>
      </div>
      <div className="fleet-live" ref={refs.fleetLive} />
      <p className="muted small">Map is simplified and not to scale. Positions between stops are estimated from the schedule.</p>
    </div>
  );
}
