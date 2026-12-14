'use client';

import { useState } from 'react';
import { BazaarSearch } from '@persiana/ui/components/BazaarSearch';
import { Callout } from '@persiana/ui/components/Callout';
import { Checkbox, Progress, RadioGroup, Range, Switch } from '@persiana/ui/components/FormControls';
import { Combobox } from '@persiana/ui/components/Combobox';
import { DataTable } from '@persiana/ui/components/DataTable';
import { Popover } from '@persiana/ui/components/Popover';
import { SearchDialog } from '@persiana/ui/components/SearchDialog';
import { SkipLink } from '@persiana/ui/components/SkipLink';
import { Toast, ToastRegion } from '@persiana/ui/components/Toast';

interface DemoRow { id: string; name: string; province: string; count: number }

/**
 * Group 6 demo: accessible primitives + data/search, rendered live. All labels
 * follow the `fa` flag; nothing here ships content claims — the rows are
 * component samples, not heritage data.
 */
export function Group6Demo({ fa }: { fa: boolean }) {
  const t = (f: string, e: string) => (fa ? f : e);
  const [checked, setChecked] = useState(false);
  const [sw, setSw] = useState(true);
  const [radio, setRadio] = useState('editorial');
  const [range, setRange] = useState(45);
  const [combo, setCombo] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const rows: DemoRow[] = [
    { id: '1', name: t('تخت جمشید', 'Persepolis'), province: t('فارس', 'Fars'), count: 12 },
    { id: '2', name: t('نقش جهان', 'Naqsh-e Jahan'), province: t('اصفهان', 'Isfahan'), count: 8 },
    { id: '3', name: t('چغازنبیل', 'Chogha Zanbil'), province: t('خوزستان', 'Khuzestan'), count: 5 },
  ];

  const filtered = query.trim() ? rows.filter((r) => r.name.includes(query) || r.province.includes(query)) : rows;

  return (
    <div className="flab-block" data-group="6">
      <h3 className="flab-h3">{t('۱۰٫ بخش‌های دسترس‌پذیر و داده/جست‌وجو', '10. Accessible + data/search primitives')}</h3>

      <div className="flab-two">
        <div>
          <h4>{t('فرم‌ها', 'Forms')}</h4>
          <Checkbox label={t('تأیید می‌کنم', 'I agree')} checked={checked} onCheckedChange={setChecked} hint={t('اختیاری', 'optional')} />
          <Switch label={t('اعلان‌ها', 'Notifications')} checked={sw} onCheckedChange={setSw} />
          <RadioGroup
            label={t('حالت', 'Mode')}
            value={radio}
            onValueChange={setRadio}
            options={[
              { value: 'editorial', label: t('نگارشی', 'Editorial') },
              { value: 'museum', label: t('موزه‌ای', 'Museum night') },
              { value: 'print', label: t('چاپی', 'Print') },
            ]}
          />
          <Range label={t('مقیاس', 'Scale')} value={range} min={50} max={150} step={5} onValueChange={setRange} formatValue={(v) => `${v}%`} showValue />
          <Progress label={t('پیشرفت', 'Progress')} value={range} max={150} showValue formatValue={(v, m) => `${v} / ${m}`} />
        </div>
        <div>
          <h4>{t('بازشونده‌ها و اعلان', 'Overlays & notices')}</h4>
          <Callout title={t('نکته', 'Note')} tone="info">{t('یک یادداشت درون‌متنی.', 'An inline aside.')}</Callout>
          <Popover trigger={t('اطلاعات بیشتر', 'More info')} label={t('راهنمای دکمه', 'Button help')}>
            <p>{t('پنجرهٔ غیرمدال؛ با Escape یا کلیک بیرون بسته می‌شود.', 'Non-modal panel; Escape or outside click closes.')}</p>
          </Popover>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setToast(t('ذخیره شد.', 'Saved.'))}>{t('نمایش Toast', 'Show toast')}</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSearchOpen(true)}>{t('جست‌وجو', 'Search')}</button>
          <SkipLink target="main" label={t('رفتن به محتوای اصلی', 'Skip to main content')} />
        </div>
      </div>

      <Combobox
        label={t('انتخاب اثر', 'Pick a work')}
        value={combo}
        onChange={setCombo}
        placeholder={t('جست‌وجو…', 'Search…')}
        emptyLabel={t('نتیجه‌ای نیست', 'No results')}
        options={rows.map((r) => ({ value: r.id, label: r.name, description: r.province, keywords: r.province }))}
      />

      <BazaarSearch
        label={t('جست‌وجو در آثار', 'Search in works')}
        placeholder={t('جست‌وجو…', 'Search…')}
        submitLabel={t('نمایش نتایج', 'Show results')}
        clearLabel={t('پاک‌کردن', 'Clear')}
        emptyLabel={t('نتیجه‌ای نیست', 'No results')}
        suggestions={rows.map((r) => ({ id: r.id, label: r.name, href: '#', meta: r.province, keywords: r.province }))}
      />

      <DataTable
        caption={t('نمونهٔ جدول داده (دادهٔ نمایشی، نه اطلاعات واقعی)', 'Sample data table (illustrative, not real data)')}
        columns={[
          { key: 'name', header: t('نام', 'Name'), sortable: true },
          { key: 'province', header: t('استان', 'Province') },
          { key: 'count', header: t('شمار', 'Count'), numeric: true },
        ]}
        rows={rows}
        emptyLabel={t('چیزی نیست', 'Nothing here')}
      />

      <SearchDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title={t('جست‌وجو', 'Search')}
        closeLabel={t('بستن', 'Close')}
        searchLabel={t('عبارت', 'Query')}
        query={query}
        onQueryChange={setQuery}
        results={filtered.map((r) => ({ id: r.id, title: r.name, href: '#', snippet: r.province, kind: t('اثر', 'Work') }))}
        noResultsLabel={t('چیزی نیست', 'Nothing found')}
        placeholder={t('جست‌وجو…', 'Search…')}
      />

      <ToastRegion label={t('اعلان‌ها', 'Notifications')}>
        {toast ? <Toast message={toast} tone="success" onDismiss={() => setToast(null)} dismissLabel={t('بستن', 'Close')} duration={3000} /> : null}
      </ToastRegion>
    </div>
  );
}
