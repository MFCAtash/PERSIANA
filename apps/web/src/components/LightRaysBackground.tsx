/**
 * Ethereal Light Rays — soft, narrow shafts of gold that pass behind the
 * navigation. Purely decorative and CSS-animated; the markup is deterministic
 * so server and client agree, and the whole layer is hidden under reduced
 * motion.
 */
const RAYS = [
  { left: 6, width: 90, opacity: 0.16, delay: 0, duration: 18 },
  { left: 18, width: 46, opacity: 0.11, delay: 2.4, duration: 22 },
  { left: 31, width: 120, opacity: 0.1, delay: 5.1, duration: 20 },
  { left: 44, width: 58, opacity: 0.14, delay: 1.2, duration: 24 },
  { left: 57, width: 104, opacity: 0.09, delay: 6.3, duration: 19 },
  { left: 71, width: 42, opacity: 0.13, delay: 3.6, duration: 23 },
  { left: 84, width: 112, opacity: 0.1, delay: 7.2, duration: 21 },
  { left: 95, width: 54, opacity: 0.12, delay: 4.8, duration: 25 },
] as const;

export function LightRaysBackground() {
  return (
    <div className="he-light-rays" aria-hidden="true">
      {RAYS.map((r, i) => (
        <span
          key={i}
          className="he-ray"
          style={{
            insetInlineStart: `${r.left}%`,
            inlineSize: `${r.width}px`,
            opacity: r.opacity,
            animationDelay: `${r.delay}s`,
            animationDuration: `${r.duration}s`,
          }}
        />
      ))}
    </div>
  );
}
