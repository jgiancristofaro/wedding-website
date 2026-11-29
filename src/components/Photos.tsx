import { useState } from 'react';

const N = 11;
const src = (i: number) => `${import.meta.env.BASE_URL}photos/p${i}.jpg`;

/** A fanned stack of polaroids. Tap to deal the next one to the top. */
export function Photos() {
  const [top, setTop] = useState(0);
  const order = Array.from({ length: N }, (_, k) => (top + k) % N);
  return (
    <div className="photos">
      <p className="eyebrow">A few of our favorite moments</p>
      <button className="polaroids" onClick={() => setTop((top + 1) % N)} aria-label="Show next photo">
        {order.slice(0, 5).reverse().map((i, k) => {
          const depth = 4 - k;
          const rot = [-7, 5, -3, 8, -1][(i + depth) % 5];
          return (
            <span key={i} className="polaroid" style={{ transform: `translate(${depth * 6}px, ${depth * 4}px) rotate(${depth === 0 ? 0 : rot}deg)`, zIndex: 10 - depth }}>
              <img src={src(i + 1)} alt="" loading="lazy" width={600} height={600} />
            </span>
          );
        })}
      </button>
      <p className="muted small">Tap for the next photo · {top + 1} of {N}</p>
    </div>
  );
}
