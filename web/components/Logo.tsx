// A sieve seen from above: a ring with a mesh, one cell marked in red pencil.
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <clipPath id="sieve-in">
          <circle cx="16" cy="16" r="11.5" />
        </clipPath>
      </defs>
      <circle cx="16" cy="16" r="13.5" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2.2" />
      <g clipPath="url(#sieve-in)" stroke="var(--steel)" strokeWidth="1.1">
        {[8, 12, 16, 20, 24].map((v) => (
          <g key={v}>
            <line x1={v} y1="2" x2={v} y2="30" />
            <line x1="2" y1={v} x2="30" y2={v} />
          </g>
        ))}
      </g>
      <rect x="16" y="12" width="4" height="4" fill="var(--red)" />
    </svg>
  );
}
