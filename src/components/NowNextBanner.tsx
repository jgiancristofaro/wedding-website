import { useMemo } from 'react';
import { fmt, mapsUrl, PLACES } from '../data/shuttles';
import { STAY_OPTIONS, type StayChoice } from '../data/hotels';
import { nowNext, weekend, type Item } from '../lib/myDay';
import { abs, untilText } from '../lib/time';

const DAY_SHORT = { friday: 'Fri', saturday: 'Sat' } as const;

function kindLabel(i: Item) {
  if (i.kind === 'pickup') return 'Your shuttle';
  if (i.kind === 'home') return 'Ride home';
  if (i.kind === 'transfer') return 'Shuttle';
  return i.event?.optional ? 'Optional' : 'Event';
}

export function StayButton({ stay, onClick, compact = false }: { stay: StayChoice | null; onClick: () => void; compact?: boolean }) {
  const label = STAY_OPTIONS.find((o) => o.id === stay)?.label ?? 'Pick your hotel';
  return (
    <button className={`nn-stay${compact ? ' compact' : ''}`} onClick={onClick} aria-label={`Staying at ${label}. Change hotel`} title={`Staying at ${label}`}>
      <svg width={compact ? 20 : 14} height={compact ? 20 : 14} viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 21V10l9-6 9 6v11h-6v-6H9v6z" /></svg>
      {!compact && label}
    </button>
  );
}

export function NowNextBanner({ t, stay, onOpen }: { t: number; stay: StayChoice | null; onOpen: (i: Item) => void }) {
  const nn = useMemo(() => nowNext(t, stay), [t, stay]);

  let body: JSX.Element;
  if (nn.phase === 'after') {
    body = (
      <div className="nn-row">
        <span className="nn-tag gold">With love</span>
        <span className="nn-title">Thank you for celebrating with us. Safe travels home!</span>
      </div>
    );
  } else if (nn.phase === 'before') {
    const first = weekend(stay)[0];
    const dinner = abs('friday', 18 * 60 + 30);
    body = (
      <>
        <div className="nn-row">
          <span className="nn-tag gold">Countdown</span>
          <span className="nn-title">Welcome Dinner {untilText(dinner - t)}</span>
        </div>
        {first && first.kind === 'pickup' && (
          <button className="nn-row nn-next" onClick={() => onOpen(first)}>
            <span className="nn-tag">First shuttle</span>
            <span className="nn-title">{DAY_SHORT[first.day]} {fmt(first.start)} · {PLACES[first.place].short}</span>
          </button>
        )}
      </>
    );
  } else {
    // A shuttle you can catch right now is more urgent than the event you're at.
    const cur = nn.now.find((i) => i.kind !== 'event') ?? nn.now.find((i) => !i.event?.optional) ?? nn.now[0];
    const nx = nn.next;
    body = (
      <>
        {cur && (
          <button className="nn-row" onClick={() => onOpen(cur)}>
            <span className="nn-tag live"><i className="dot" />Now</span>
            <span className="nn-title">{cur.title}</span>
            <span className="nn-meta">until {fmt(cur.end)}</span>
          </button>
        )}
        {nx && (
          <div className="nn-row nn-next">
            <button className="nn-main" onClick={() => onOpen(nx)}>
              <span className="nn-tag">{kindLabel(nx)} · {untilText((nn.nextAt ?? t) - t)}</span>
              <span className="nn-title">{fmt(nx.start)} · {nx.title.replace('Shuttle from ', 'Shuttle · ')}</span>
            </button>
            <a className="nn-go" href={mapsUrl(nx.place)} target="_blank" rel="noopener">Directions</a>
          </div>
        )}
      </>
    );
  }

  return (
    <header className="nn" aria-live="polite">
      <div className="nn-inner">
        {body}
      </div>
    </header>
  );
}
