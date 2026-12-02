/**
 * Golden Dust — a handful of slow gold motes drifting behind the header.
 *
 * The positions are generated once with a tiny deterministic PRNG, so the
 * server and the browser render exactly the same markup (no hydration
 * mismatch) and no React state or requestAnimationFrame is involved. The
 * motion lives in CSS and disappears entirely under reduced motion.
 */
const DUST = (() => {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  return Array.from({ length: 18 }, (_, i) => ({
    id: i,
    x: Math.round(rnd() * 1000) / 10,
    y: Math.round(rnd() * 1000) / 10,
    size: 1 + Math.round(rnd() * 3),
    opacity: 0.18 + Math.round(rnd() * 34) / 100,
    delay: Math.round(rnd() * 120) / 10,
    duration: 14 + Math.round(rnd() * 16),
  }));
})();

export function GoldenDustParticles() {
  return (
    <div className="he-golden-dust" aria-hidden="true">
      {DUST.map((p) => (
        <span
          key={p.id}
          className="he-dust"
          style={{
            insetInlineStart: `${p.x}%`,
            insetBlockStart: `${p.y}%`,
            inlineSize: `${p.size}px`,
            blockSize: `${p.size}px`,
            opacity: p.opacity,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}
