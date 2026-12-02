import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-a11y', '@storybook/addon-docs'],
  framework: { name: '@storybook/react-vite', options: {} },
  // fonts (fonts.css expects ./web and ./src next to it) and the theme-coloured ornaments are served from the packages themselves
  staticDirs: [{ from: '../../fonts', to: '/fonts' }, { from: '../svg-library/themed', to: '/ornaments' }],
};
export default config;
