import { useCallback, useEffect, useRef, useState } from 'react';
import { Gate } from './components/Gate';
import { HotelPicker } from './components/HotelPicker';
import { NowNextBanner, StayButton } from './components/NowNextBanner';
import { DetailSheet } from './components/DetailSheet';
import { CardView } from './components/cards/CardView';
import { useStored } from './lib/store';
import { useNow } from './lib/time';
import type { StayChoice } from './data/hotels';
import type { Item } from './lib/myDay';

const CHAPTERS = [
  ['friday', 'Friday'],
  ['saturday', 'Saturday'],
  ['getting-around', 'Getting Around'],
  ['good-to-know', 'Good to Know'],
] as const;

export function App() {
  const [unlocked, setUnlocked] = useStored<'1'>('cj-unlocked');
  const [stay, setStay] = useStored<StayChoice>('cj-stay');
  const [picking, setPicking] = useState(false);
  const [open, setOpen] = useState<Item | null>(null);
  const t = useNow(15000);
  const nnRef = useRef<HTMLDivElement>(null);

  // Keep the sticky chapter bar right under the banner.
  useEffect(() => {
    const el = nnRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--nn-h', el.offsetHeight + 'px'));
    ro.observe(el);
    return () => ro.disconnect();
  }, [unlocked, stay]);

  const close = useCallback(() => setOpen(null), []);

  if (!unlocked) return <Gate onUnlock={() => setUnlocked('1')} />;

  return (
    <>
      <div ref={nnRef} className="nn-wrap" style={{ position: 'sticky', top: 0, zIndex: 30 }}>
        <NowNextBanner t={t} stay={stay} onOpen={setOpen} />
      </div>
      <nav className="topbar" aria-label="Chapters">
        <StayButton stay={stay} onClick={() => setPicking(true)} />
        {CHAPTERS.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
      </nav>
      <CardView t={t} stay={stay} onOpen={setOpen} />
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
