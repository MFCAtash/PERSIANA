/**
 * A designed dynasty medallion — the "seal/coin" motif of the archive.
 *
 * This is a *decorative* element drawn from the archive's own fields (the letter monogram
 * used by the portrait fallback plus the dynasty label). It is **not** a photograph of a
 * real seal or coin and makes no claim about one: it is `aria-hidden` and carries no text
 * a screen reader would read as an artifact. It exists so a card reads as part of the
 * archive even before the owner's imagery for that king is cleared.
 */
export function RoyalEmblem({ monogram, className = '' }: { monogram: string; className?: string }) {
  const glyph = monogram.trim() || '—';
  return (
    <span className={`royal-emblem ${className}`.trim()} aria-hidden="true">
      <span className="royal-emblem-glyph">{glyph}</span>
    </span>
  );
}