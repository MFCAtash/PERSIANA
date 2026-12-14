'use client';

import { useId, useState } from 'react';
import { MAQAM_META, THEME_FAMILY_NAMES, type ThemeFamilyName } from '@persiana/ui/components/Maqam';

/** MaqamSwitcher — live theme-family switcher emitting data-maqam. */
export function MaqamSwitcher({ locale }: { locale: string }) {
  const [value, setValue] = useState<ThemeFamilyName>(THEME_FAMILY_NAMES[0]);
  const id = useId();
  const fa = locale === 'fa';

  return (
    <div className="ds-maqam" data-maqam={value} data-mode="cinematic" data-maqam-preview>
      <div className="ds-maqam-controls" role="radiogroup" aria-label={fa ? 'انتخاب مقام رنگی' : 'Choose colour maqam'}>
        {THEME_FAMILY_NAMES.map((name) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={value === name}
            className={`ds-maqam-btn${value === name ? ' is-on' : ''}`}
            onClick={() => setValue(name)}
          >
            <span className="ds-maqam-chip" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span>{MAQAM_META[name][fa ? 'fa' : 'en']}</span>
          </button>
        ))}
      </div>
      <div className="ds-maqam-preview" id={id}>
        <span className="ds-maqam-swatch" aria-hidden="true" />
        <p>
          {fa
            ? `همین پنل با پالت «${MAQAM_META[value].fa}» رنگ می‌شود.`
            : `This panel is painted with the “${MAQAM_META[value].en}” palette.`}
        </p>
      </div>
    </div>
  );
}
