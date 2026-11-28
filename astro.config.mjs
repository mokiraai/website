// @ts-check
import { defineConfig } from 'astro/config';

// Static site. Vercel detects Astro and serves dist/ with no adapter needed.
export default defineConfig({
  output: 'static',
});
