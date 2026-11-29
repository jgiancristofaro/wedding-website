import { useMemo } from 'react';
import { mountains, river, town, trees, svgUrl } from './art';

/** Layered paper-cut Hudson skyline (2D) with a gentle parallax on scroll handled by CSS. */
export function Skyline({ className = '' }: { className?: string }) {
  const layers = useMemo(() => [
    { src: svgUrl(mountains()), cls: 'l-mtn' },
    { src: svgUrl(river()), cls: 'l-river' },
    { src: svgUrl(town()), cls: 'l-town' },
    { src: svgUrl(trees(5, 8)), cls: 'l-trees' },
  ], []);
  return (
    <div className={`skyline ${className}`} aria-hidden="true">
      {layers.map((l) => <img key={l.cls} className={`sky-layer ${l.cls}`} src={l.src} alt="" />)}
    </div>
  );
}
