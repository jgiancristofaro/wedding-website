import { lazy, Suspense } from 'react';
import { ATTIRE, FAQ, REGISTRY_URL, SHUTTLE_SOURCE, VENUES } from '../../data/events';
import { HOTELS, STAY_OPTIONS, type StayChoice } from '../../data/hotels';
import { myDay, type Item } from '../../lib/myDay';
import { weddingDay } from '../../lib/time';
import { ItemRow } from './ItemRow';
import { PlaceBoard } from '../shuttle/PlaceBoard';
import { Weather } from '../Weather';
import { Photos } from '../Photos';
import { Monogram, Sprig } from '../art/Ornaments';
import { Skyline } from '../art/Skyline';

const ShuttleMap = lazy(() => import('../shuttle/ShuttleMap'));

export function CardView({ t, stay, onOpen }: { t: number; stay: StayChoice | null; onOpen: (i: Item) => void }) {
  const place = STAY_OPTIONS.find((o) => o.id === stay)?.place ?? null;
  const today = weddingDay(t) ?? 'friday';
  const fri = myDay('friday', stay);
  const sat = myDay('saturday', stay);

  return (
    <main className="cards">
      <section id="cover" className="cover-card">
        <div className="cover-text">
          <Monogram size={56} />
          <p className="eyebrow">The wedding weekend of</p>
          <h1 className="display">Caroline Boldt <span className="amp">&amp;</span> Joe Giancristofaro</h1>
          <Sprig />
          <p className="cover-date">December 4 – 5, 2026 · Hudson, New York</p>
        </div>
        <Skyline className="cover-skyline" />
      </section>

      <section id="friday" className="chapter paper">
        <header className="chapter-head">
          <span className="chapter-num">I</span>
          <div>
            <p className="eyebrow">Friday · December 4</p>
            <h2 className="display sm">Welcome Dinner</h2>
          </div>
        </header>
        <p className="lede">Cocktail attire at The Caboose, {VENUES.caboose.addr.replace(', NY 12534', '')}.</p>
        <ol className="items">{fri.map((i) => <ItemRow key={i.id} item={i} t={t} onOpen={onOpen} />)}</ol>
      </section>

      <section id="saturday" className="chapter paper">
        <header className="chapter-head">
          <span className="chapter-num">II</span>
          <div>
            <p className="eyebrow">Saturday · December 5</p>
            <h2 className="display sm">The Big Day</h2>
          </div>
        </header>
        <p className="lede">Ceremony at <strong>12:30 PM sharp</strong> at St. Mary’s. Please arrive by 12:15. Then on to Basilica Hudson for cocktails, dinner and dancing. Black tie optional.</p>
        <ol className="items">{sat.map((i) => <ItemRow key={i.id} item={i} t={t} onOpen={onOpen} />)}</ol>
      </section>

      <section id="good-to-know" className="chapter paper">
        <header className="chapter-head">
          <span className="chapter-num">III</span>
          <div>
            <p className="eyebrow">Attire, weather & more</p>
            <h2 className="display sm">Good to Know</h2>
          </div>
        </header>
        <div className="attire-grid">
          {(['friday', 'saturday'] as const).map((d) => (
            <div key={d} className="paper-inset">
              <p className="eyebrow">{ATTIRE[d].title}</p>
              <ul>{ATTIRE[d].lines.map((l) => <li key={l}>{l}</li>)}</ul>
            </div>
          ))}
        </div>
        <Weather />
        <dl className="faq">
          {FAQ.map((f) => (
            <div key={f.q}>
              <dt>{f.q}</dt>
              <dd>{f.a}</dd>
            </div>
          ))}
        </dl>
        <details className="hotels">
          <summary>All hotels near the wedding</summary>
          <ul>
            {HOTELS.map((h) => (
              <li key={h.name}>
                <strong>{h.name}</strong> · <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(h.name + ', ' + h.addr)}`} target="_blank" rel="noopener">{h.addr}</a>
                {h.shuttle && <span className="badge">Shuttle stop</span>}
                {h.note && <span className="muted"> {h.note}</span>}
              </li>
            ))}
          </ul>
        </details>
        <a className="registry paper-inset" href={REGISTRY_URL} target="_blank" rel="noopener">
          <span className="eyebrow">Registry</span>
          <span className="display xs">Your presence is the best gift.</span>
          <span className="muted">If you’d like, our registry lives on Zola →</span>
        </a>
        <Photos />
        <p className="signoff display xs">We can’t wait to celebrate with you. ❦ Caroline &amp; Joe</p>
      </section>

      <section id="getting-around" className="chapter paper">
        <header className="chapter-head">
          <span className="chapter-num">IV</span>
          <div>
            <p className="eyebrow">Free shuttles all weekend</p>
            <h2 className="display sm">Getting Around</h2>
          </div>
        </header>
        <p className="lede">Shuttles run between the hotels and every event on Friday and Saturday, so nobody needs to drive. Be at your pick-up spot about 5 minutes early.</p>
        <p className="callout"><strong>Staying at an Airbnb or elsewhere in town?</strong> Shuttles stop on Warren St right outside the Hudson Whaler (542 Warren St) and The Maker (302 Warren St). Walk to whichever is closer.</p>
        <p className="callout"><strong>Missed your shuttle?</strong> Uber is also available in Hudson, but cars can be scarce, so schedule your ride in advance.</p>
        <PlaceBoard initialPlace={place} initialDay={today} />
        <Suspense fallback={<div className="map-loading">Unfolding the map…</div>}>
          <ShuttleMap initialDay={today} />
        </Suspense>
        <p className="muted small source">{SHUTTLE_SOURCE}</p>
      </section>
    </main>
  );
}
