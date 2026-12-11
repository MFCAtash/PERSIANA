'use client';

import { useState } from 'react';

/**
 * CompareSlider — before/after for restoration. Native range input for
 * keyboard + screen reader support; RTL handled with logical inset; no deps.
 */
export function RestorationCompare({
  before,
  after,
  beforeLabel,
  afterLabel,
  beforeAlt,
  afterAlt,
}: {
  before: string;
  after: string;
  beforeLabel: string;
  afterLabel: string;
  beforeAlt: string;
  afterAlt: string;
}) {
  const [pct, setPct] = useState(50);

  return (
    <div className="cmp" dir="ltr" style={{ ['--pct' as string]: `${pct}%` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="cmp-img cmp-before" src={before} alt={beforeAlt} decoding="async" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="cmp-img cmp-after" src={after} alt={afterAlt} decoding="async" />
      <span className="cmp-tag cmp-tag-before">{beforeLabel}</span>
      <span className="cmp-tag cmp-tag-after">{afterLabel}</span>
      <span className="cmp-divider" aria-hidden="true" />
      <input
        className="cmp-range"
        type="range"
        min={0}
        max={100}
        step={1}
        value={pct}
        onChange={(event) => setPct(Number(event.target.value))}
        aria-label={`${beforeLabel} / ${afterLabel}`}
      />
    </div>
  );
}
