// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

// Every page is still prerendered to static HTML. The adapter only exists so the
// one route that opts out (src/pages/api/early-access.ts) runs as a Vercel Function.
export default defineConfig({
  output: 'static',
  adapter: vercel(),
});
