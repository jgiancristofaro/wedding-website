import { STAY_OPTIONS, type StayChoice } from '../data/hotels';

export function HotelPicker({ current, onPick, onClose }: { current: StayChoice | null; onPick: (c: StayChoice) => void; onClose?: () => void }) {
  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-labelledby="picker-title">
      <div className="sheet paper">
        {onClose && <button className="sheet-close" onClick={onClose} aria-label="Close">×</button>}
        <p className="eyebrow">One quick question</p>
        <h2 id="picker-title" className="display sm">Where are you staying?</h2>
        <p className="muted">We’ll show <em>your</em> shuttle pick-ups and rides home all weekend. You can change this any time.</p>
        <div className="stay-list">
          {STAY_OPTIONS.map((o) => (
            <button key={o.id} className="stay-opt" aria-pressed={current === o.id} onClick={() => onPick(o.id)}>
              <span className="stay-name">{o.label}</span>
              <span className="stay-sub">{o.sub}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
