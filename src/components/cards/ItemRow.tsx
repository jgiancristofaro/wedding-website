import { fmt, VEH } from '../../data/shuttles';
import type { Item } from '../../lib/myDay';
import { abs } from '../../lib/time';

export function ItemRow({ item, t, onOpen }: { item: Item; t: number; onOpen: (i: Item) => void }) {
  const s = abs(item.day, item.start), e = abs(item.day, item.end);
  const state = t >= e ? 'past' : t >= s ? 'now' : 'future';
  const V = item.leg ? VEH[item.leg.v] : null;
  return (
    <li className={`item item-${item.kind} is-${state}`}>
      <button onClick={() => onOpen(item)} style={V ? ({ '--vc': V.color } as React.CSSProperties) : undefined}>
        <span className="item-time">
          {fmt(item.start)}
          {item.loop && <small>until {fmt(item.end)}</small>}
        </span>
        <span className="item-mark" aria-hidden="true">{V ? V.mark : ''}</span>
        <span className="item-body">
          <span className="item-title">
            {item.title}
            {state === 'now' && <span className="badge live">Now</span>}
            {item.event?.optional && <span className="badge">Optional</span>}
          </span>
          <span className="item-sub">{item.sub}</span>
        </span>
        <span className="chev" aria-hidden="true">›</span>
      </button>
    </li>
  );
}
