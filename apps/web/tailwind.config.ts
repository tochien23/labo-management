import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      gridTemplateColumns: {
        '16': 'repeat(16, minmax(0, 1fr))',
      },
      colors: {
        primary: {
          DEFAULT: '#0284c7',
          hover: '#0369a1',
        },
      },
    },
  },
  plugins: [],
};
export default config;
