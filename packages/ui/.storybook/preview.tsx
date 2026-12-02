import type { Decorator, Preview } from '@storybook/react-vite';
import '@persiana/fonts/nastaliq.css';
import '@persiana/design-tokens/tokens.css';
import '../src/styles/ui.css';
import '../src/styles/components.css';
import '@persiana/design-tokens/maqams.css';
import '@persiana/design-tokens/theme-families.css';
import '../src/styles/haft-eghlim.css';

/** Toolbar: Theme (the two fixed page themes) × Direction × Maqam. Sets lang/dir/data-theme/data-maqam on <html> exactly like LocaleShell does. */
const withPageEnv: Decorator = (Story, ctx) => {
  const theme = ctx.globals.theme as 'dark' | 'editorial';
  const dir = ctx.globals.dir as 'rtl' | 'ltr';
  const maqam = (ctx.globals.maqam as string) || 'auto';
  const mode = (ctx.globals.mode as string) || (theme === 'dark' ? 'cinematic' : 'editorial');
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.setAttribute('dir', dir);
  root.setAttribute('lang', dir === 'rtl' ? 'fa' : 'en');
  root.setAttribute('data-maqam', maqam === 'auto' ? (theme === 'dark' ? 'lapis-night' : 'ivory-gold') : maqam);
  root.setAttribute('data-mode', mode);
  return (
    <div style={{ background: 'var(--color-bg-canvas)', color: 'var(--color-text-primary)', padding: 'var(--space-6)', minHeight: '100%' }}>
      <Story />
    </div>
  );
};

const preview: Preview = {
  decorators: [withPageEnv],
  globalTypes: {
    theme: { description: 'Page theme', toolbar: { title: 'Theme', icon: 'paintbrush', items: [{ value: 'dark', title: 'Dark Luxury' }, { value: 'editorial', title: 'Editorial' }], dynamicTitle: true } },
    dir: { description: 'Direction', toolbar: { title: 'Direction', icon: 'transfer', items: [{ value: 'rtl', title: 'RTL · fa' }, { value: 'ltr', title: 'LTR · en' }], dynamicTitle: true } },
    maqam: { description: 'Maqam (lighting temperature)', toolbar: { title: 'Maqam', icon: 'circlehollow', items: [{ value: 'auto', title: 'Auto (by theme)' }, { value: 'lapis-night', title: 'Lapis Night' }, { value: 'isfahan-turquoise', title: 'Isfahan Turquoise' }, { value: 'adobe-sun', title: 'Adobe Sun' }, { value: 'garden-pomegranate', title: 'Garden Pomegranate' }, { value: 'ivory-gold', title: 'Ivory Gold' }, { value: 'marble-cinnabar', title: 'Marble Cinnabar' }, { value: 'carpet-lapis', title: 'Carpet of Lapis' }, { value: 'kashi-turquoise', title: 'Tile of Isfahan' }, { value: 'carpet-cinnabar', title: 'Carpet of Cinnabar' }, { value: 'persepolis-stone', title: 'Stone and Gold' }, { value: 'naqsh-tile', title: 'Turquoise and Tile' }, { value: 'chogha-adobe', title: 'Adobe and Sun' }, { value: 'pasargadae-green', title: 'Green Calm' }, { value: 'bisotun-stone', title: 'Relief and Cloud' }, { value: 'takht-fire', title: 'Fire and Mirror' }, { value: 'armenian-basalt', title: 'Basalt and Brick' }, { value: 'shushtar-water', title: 'Water and Mill' }, { value: 'persian-garden', title: 'Chahar Bagh' }, { value: 'hyrcanian-mist', title: 'Mist and Green' }, { value: 'safavid-isfahani', title: 'Safavid Isfahani' }, { value: 'sasanian-silver', title: 'Silver and Pearl' }], dynamicTitle: true } },
    mode: { description: 'Theme family mode', toolbar: { title: 'Mode', icon: 'sun', items: [{ value: 'cinematic', title: 'Cinematic' }, { value: 'editorial', title: 'Editorial' }], dynamicTitle: true } },
  },
  initialGlobals: { theme: 'dark', dir: 'rtl', maqam: 'auto', mode: 'cinematic' },
  parameters: {
    layout: 'fullscreen',
    a11y: { test: 'error' }, // violations fail the Storybook test run
    controls: { expanded: true },
    backgrounds: { disable: true },
  },
};
export default preview;
