import { useState } from 'react';
import { DAYS, PLACES, VEH, fmt, mins, names, pickupTime, pickupsAt, dropoffsAt, mapsUrl, type DayKey, type Leg, type PlaceId } from '../../data/shuttles';

const STAYS: PlaceId[] = ['voco', 'pocketbook', 'navigator', 'whaler', 'maker', 'warren'];
const VENUES: PlaceId[] = ['stmarys', 'caboose', 'basilica'];

function Row({ l, focus, extra }: { l: Leg; focus?: PlaceId; extra?: string }) {
  const V = VEH[l.v];
  const notes = [extra, l.kind === 'loop' ? 'Continuous loop. Catch it any time in this window.' : '', l.note].filter(Boolean).join(' ');
  return (
    <li className="srow" style={{ '--vc': V.color } as React.CSSProperties}>
      <span className="srow-time">
        {fmt(focus ? pickupTime(l, focus) : l.s)}
        {l.kind === 'loop' && <small>until {fmt(l.e)}</small>}
      </span>
      <span className="roundel sm" aria-label={V.label}>{V.mark}</span>
      <span className="srow-route">
        <span className="srow-path">
          {l.from.map((x, i) => (
            <span key={i}>
              {i > 0 && ', '}
              {x[0] === focus ? <u>{PLACES[x[0]].short}</u> : PLACES[x[0]].short}
              {x[1] && l.from.length > 1 && <span className="srow-at"> {fmt(mins(x[1]), false)}</span>}
            </span>
          ))}
          <span className="arrow"> → </span>{names(l.to)}
        </span>
        {notes && <span className="srow-note">{notes}</span>}
      </span>
      <span className="srow-cap"><b>{V.seats}</b>seats</span>
    </li>
  );
}

export function PlaceBoard({ initialPlace, initialDay }: { initialPlace: PlaceId | null; initialDay: DayKey }) {
  const [day, setDay] = useState<DayKey>(initialDay);
  const [place, setPlace] = useState<PlaceId | 'all'>(initialPlace ?? 'all');
  const D = DAYS[day];
  const P = place !== 'all' ? PLACES[place] : null;

  return (
    <div className="board">
      <div className="seg" role="tablist" aria-label="Day">
        {(['friday', 'saturday'] as DayKey[]).map((d) => (
          <button key={d} role="tab" aria-selected={day === d} onClick={() => setDay(d)}>{d === 'friday' ? 'Friday' : 'Saturday'}</button>
        ))}
      </div>
      <div className="chips" aria-label="Show shuttles for">
        <button className="chip" aria-pressed={place === 'all'} onClick={() => setPlace('all')}>Every shuttle</button>
        {STAYS.map((p) => <button key={p} className="chip" aria-pressed={place === p} onClick={() => setPlace(p)}>{PLACES[p].short}</button>)}
        {VENUES.filter((v) => D.legs.some((l) => l.from[0]?.[0] === v || l.to.some((x) => x[0] === v))).map((p) => (
          <button key={p} className="chip venue" aria-pressed={place === p} onClick={() => setPlace(p)}>{PLACES[p].short}</button>
        ))}
      </div>

      {place === 'all' ? (
        <>
          <h4 className="group-title">All departures · {D.label}</h4>
          <ul className="srows">{D.legs.filter((l) => l.kind !== 'hold').sort((a, b) => a.s - b.s || a.v.localeCompare(b.v)).map((l) => <Row key={l.id} l={l} />)}</ul>
        </>
      ) : (
        <>
          <div className="place-info">
            <strong>{P!.name}</strong>
            {P!.addr && <a href={mapsUrl(place)} target="_blank" rel="noopener">{P!.addr}</a>}
            {P!.note && <span>{P!.note}</span>}
            {P!.nearNote && <span>{P!.nearNote}</span>}
          </div>
          {(() => {
            const isVenue = P!.kind === 'venue';
            const pick = pickupsAt(day, place);
            const back = dropoffsAt(day, place);
            return (
              <>
                <h4 className="group-title">{isVenue ? 'Shuttles leaving from here' : 'Pick-ups here'}</h4>
                {pick.length ? (
                  <ul className="srows">
                    {pick.map((l) => {
                      const own = l.from.some((x) => x[0] === place);
                      const alias = P!.near;
                      return <Row key={l.id} l={l} focus={own ? place : alias} extra={!own && alias ? 'The Warren St shuttle stops right outside.' : ''} />;
                    })}
                  </ul>
                ) : <p className="empty">No shuttles pick up here on this day.</p>}
                <h4 className="group-title">{isVenue ? 'Shuttles arriving here' : 'Rides back here'}</h4>
                {back.length ? (
                  <ul className="srows">
                    {back.map((l) => <Row key={l.id} l={l} extra={l.to.every((x) => x[0] !== place && x[0] !== P!.near) ? 'Drops off at Hudson stays, including yours.' : ''} />)}
                  </ul>
                ) : <p className="empty">No shuttles drop off here on this day.</p>}
              </>
            );
          })()}
        </>
      )}
    </div>
  );
}
