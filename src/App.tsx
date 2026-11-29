import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Gate } from './components/Gate';
import { HotelPicker } from './components/HotelPicker';
import { NowNextBanner, StayButton } from './components/NowNextBanner';
import { DetailSheet } from './components/DetailSheet';
import { CardView } from './components/cards/CardView';
import { useStored } from './lib/store';
import { useNow, weddingDay } from './lib/time';
import { hasWebGL, preferSchedule } from './lib/capability';
import type { StayChoice } from './data/hotels';
import type { Item } from './lib/myDay';

const Book = lazy(() => import('./components/book/Book'));
const Town = lazy(() => import('./components/town/Town'));
const V2 = (() => { try { return new URLSearchParams(location.search).has('v2'); } catch { return false; } })();

const CHAPTERS = [
  ['friday', 'Friday'],
  ['saturday', 'Saturday'],
  ['getting-around', 'Getting Around'],
  ['good-to-know', 'Good to Know'],
] as const;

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

  const today = weddingDay(t);
  const initialSpread = today === 'friday' ? 1 : today === 'saturday' ? 2 : 0;

  return (
    <>
      <div ref={chromeRef} className="chrome">
        <NowNextBanner t={t} stay={stay} onOpen={setOpen} />
        <nav className="topbar" aria-label="Site">
          <StayButton stay={stay} onClick={() => setPicking(true)} />
          {capable && (
            <span className="view-toggle" role="group" aria-label="View">
              <button aria-pressed={view === 'book'} onClick={() => { setSavedView('book'); window.scrollTo(0, 0); }}>{V2 ? '3D Town' : 'Storybook'}</button>
              <button aria-pressed={view === 'cards'} onClick={() => setSavedView('cards')}>Schedule</button>
            </span>
          )}
          {view === 'cards' && CHAPTERS.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
        </nav>
      </div>
      {view === 'book' ? (
        <Suspense fallback={<div className="book-wrap"><div className="book-loading">Opening the storybook…</div></div>}>
          {V2 ? <Town now={t} stay={stay} onOpen={setOpen} onShowSchedule={() => showCards('good-to-know')} /> : <Book t={t} stay={stay} initialSpread={initialSpread} onOpen={setOpen} onShowCards={showCards} />}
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
