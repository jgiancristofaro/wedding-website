import { useEffect } from 'react';
import { fmt, mapsUrl, names, PLACES, VEH } from '../data/shuttles';
import { VENUES } from '../data/events';
import { icsFor, type Item } from '../lib/myDay';
import type { StayChoice } from '../data/hotels';

const DAY_LONG = { friday: 'Friday, December 4', saturday: 'Saturday, December 5' } as const;

export function DetailSheet({ item, stay, onClose }: { item: Item; stay: StayChoice | null; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  const ev = item.event;
  const venue = ev ? VENUES[ev.venue] : null;
  const P = PLACES[item.place];
  const V = item.leg ? VEH[item.leg.v] : null;

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet paper detail" role="dialog" aria-modal="true" aria-labelledby="detail-title" onClick={(e) => e.stopPropagation()}>
        <button className="sheet-close" onClick={onClose} aria-label="Close">×</button>
        <p className="eyebrow">{DAY_LONG[item.day]}</p>
        <h2 id="detail-title" className="display sm">{item.title}</h2>
        <p className="detail-when">
          {item.kind === 'event' || item.loop ? `${fmt(item.start)} – ${fmt(item.end)}` : fmt(item.start)}
        </p>

        {ev && venue && (
          <>
            <p className="detail-where"><strong>{venue.name}</strong><br />{venue.addr}</p>
            <p>{ev.blurb}</p>
            {ev.details && <ul className="detail-list">{ev.details.map((d) => <li key={d}>{d}</li>)}</ul>}
            {ev.attire && <p className="attire-chip">Attire · {ev.attire}{ev.attire === 'Black tie' ? ' optional' : ''}</p>}
            {stay === 'driving' && <p className="muted">Parking: {venue.parking}</p>}
            <div className="detail-actions">
              <a className="btn btn-primary" href={`https://www.google.com/maps/search/?api=1&query=${venue.lat},${venue.lng}`} target="_blank" rel="noopener">Directions</a>
              <a className="btn" href={icsFor(ev)} download={`${ev.id}.ics`}>Add to calendar</a>
            </div>
          </>
        )}

        {!ev && item.leg && (
          <>
            <p className="detail-where"><strong>{P.name}</strong>{P.addr && <><br />{P.addr}</>}</p>
            <p>{item.sub}</p>
            {item.note && <p className="muted">{item.note}</p>}
            {V && (
              <p className="veh-chip" style={{ '--vc': V.color } as React.CSSProperties}>
                <span className="roundel sm">{V.mark}</span> {V.label} · {V.type} · to {names(item.leg.to)}
              </p>
            )}
            <p className="muted small">Be at the pick-up spot about 5 minutes early.</p>
            <div className="detail-actions">
              <a className="btn btn-primary" href={mapsUrl(item.place)} target="_blank" rel="noopener">Directions to pick-up</a>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
