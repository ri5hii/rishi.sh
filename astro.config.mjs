// Astro configuration: Tailwind v4 is wired through the Vite plugin.
// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  redirects: {
    '/bulletuin': '/',
  },
  vite: {
    plugins: [tailwindcss()]
  }
});