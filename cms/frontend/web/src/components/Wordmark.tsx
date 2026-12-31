// The logo, as on the site (src/components/Wordmark.astro at the
// repository's root): the lowercase wordmark with the fold mark at its top
// right, each blade in its own blue. It takes its size from `font-size` on
// the element around it. Decorative: name what's around it.
const BLADES: [string, string][] = [
  ["var(--color-logo-1)", "M0 32 30.68 22.91A32 32 0 0 1 32 32Z"],
  ["var(--color-logo-2)", "M0 32 23.96 10.79A32 32 0 0 1 29 18.48Z"],
  ["var(--color-logo-3)", "M0 32 13.52 3A32 32 0 0 1 21.21 8.04Z"],
  ["var(--color-logo-4)", "M0 32V0A32 32 0 0 1 9.09 1.32Z"],
];

export function Wordmark() {
  return (
    <span className="wordmark" aria-hidden="true">
      mokira
      <svg viewBox="0 0 32 32">
        {BLADES.map(([fill, d]) => (
          <path key={fill} fill={fill} d={d} />
        ))}
      </svg>
    </span>
  );
}
