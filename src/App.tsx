import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Gate } from './components/Gate';
import { HotelPicker } from './components/HotelPicker';
import { NowNextBanner, StayButton } from './components/NowNextBanner';
import { DetailSheet } from './components/DetailSheet';
import { CardView } from './components/cards/CardView';
import { useStored } from './lib/store';
import { useNow } from './lib/time';
import { hasWebGL, preferSchedule } from './lib/capability';
import type { StayChoice } from './data/hotels';
import type { Item } from './lib/myDay';

const Town = lazy(() => import('./components/town/Town'));


type View = 'book' | 'cards';

export function App() {
  const [unlocked, setUnlocked] = useStored<'1'>('cj-unlocked');
  const [stay, setStay] = useStored<StayChoice>('cj-stay');
  const [savedView, setSavedView] = useStored<View>('cj-view');
  const capable = useMemo(hasWebGL, []);
  const startOnSchedule = useMemo(preferSchedule, []);
  const forceBook = useMemo(() => { try { return new URLSearchParams(location.search).has('book'); } catch { return false; } }, []);
  const view: View = !capable ? 'cards' : forceBook ? 'book' : savedView ?? (startOnSchedule ? 'cards' : 'book');
  const [picking, setPicking] = useState(false);
  const [open, setOpen] = useState<Item | null>(null);
  const t = useNow(15000);
  const chromeRef = useRef<HTMLDivElement>(null);
  const pendingAnchor = useRef<string | null>(null);

  // Keep layout aware of the sticky header height.
  useEffect(() => {
    const el = chromeRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const nn = el.querySelector('.nn') as HTMLElement | null;
      document.documentElement.style.setProperty('--nn-h', (nn?.offsetHeight ?? 0) + 'px');
      document.documentElement.style.setProperty('--chrome-h', el.offsetHeight + 'px');
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [unlocked, stay, view]);

  useEffect(() => {
    if (view === 'cards' && pendingAnchor.current) {
      const id = pendingAnchor.current;
      pendingAnchor.current = null;
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }));
    }
  }, [view]);

  const close = useCallback(() => setOpen(null), []);
  const showCards = useCallback((anchor: string) => { pendingAnchor.current = anchor; setSavedView('cards'); }, [setSavedView]);

  if (!unlocked) return <Gate onUnlock={() => setUnlocked('1')} />;


  return (
    <>
      <div ref={chromeRef} className="chrome">
        <NowNextBanner t={t} stay={stay} onOpen={setOpen} />
        <nav className="topbar" aria-label="Site">
          {capable ? (
            <>
              <div className={`view-switch ${view === 'book' ? 'is-town' : 'is-schedule'}`} role="group" aria-label="Choose a view">
                <span className="vs-thumb" aria-hidden="true" />
                <button aria-pressed={view === 'book'} onClick={() => { setSavedView('book'); window.scrollTo(0, 0); }}>
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M2 20h20v2H2zM4 20V11l4-3 4 3v9H9v-4H7v4zm9 0V6l5-4 5 4v14h-4v-5h-2v5z" /></svg>
                  3D Town
                </button>
                <button aria-pressed={view === 'cards'} onClick={() => setSavedView('cards')}>
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2zm-2 8h14v10H5zm2 2v2h4v-2zm0 4v2h7v-2z" /></svg>
                  Schedule
                </button>
              </div>
              <StayButton stay={stay} onClick={() => setPicking(true)} compact />
            </>
          ) : (
            <StayButton stay={stay} onClick={() => setPicking(true)} />
          )}
        </nav>
      </div>
      {view === 'book' ? (
        <Suspense fallback={<div className="town-wrap"><div className="town-loading">Building Hudson…</div></div>}>
          <Town now={t} stay={stay} onOpen={setOpen} onShowSchedule={() => showCards('good-to-know')} />
        </Suspense>
      ) : (
        <CardView t={t} stay={stay} onOpen={setOpen} />
      )}
      {(!stay || picking) && (
        <HotelPicker
          current={stay}
          onPick={(c) => { setStay(c); setPicking(false); }}
          onClose={stay ? () => setPicking(false) : undefined}
        />
      )}
      {open && <DetailSheet item={open} stay={stay} onClose={close} />}
    </>
  );
}
