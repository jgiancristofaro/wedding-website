export function Monogram({ size = 64 }: { size?: number }) {
  return (
    <svg className="monogram" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="26.5" fill="none" stroke="currentColor" strokeWidth=".6" strokeDasharray="1.5 2.5" />
      <text x="32" y="40" textAnchor="middle" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="22" fontStyle="italic" fill="currentColor">C&amp;J</text>
    </svg>
  );
}

export function Sprig() {
  return (
    <svg className="sprig" width="120" height="18" viewBox="0 0 120 18" aria-hidden="true">
      <path d="M4 9 H116" stroke="currentColor" strokeWidth=".8" />
      {[22, 38, 54, 66, 82, 98].map((x, i) => (
        <g key={x} transform={`translate(${x} 9) rotate(${i < 3 ? -30 : 30})`}>
          <ellipse cx="0" cy={i % 2 ? 4 : -4} rx="5" ry="2" fill="currentColor" opacity=".8" />
        </g>
      ))}
      <circle cx="60" cy="9" r="2.2" fill="var(--gold)" />
    </svg>
  );
}
