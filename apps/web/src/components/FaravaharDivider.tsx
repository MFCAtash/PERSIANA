/** Minimal, single-colour Faravahar divider for the home and works pages. */
export function FaravaharDivider() {
  return (
    <div className="he-faravahar-divider" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo/faravahar-divider.svg" alt="" width={720} height={180} loading="lazy" />
    </div>
  );
}
