// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import agentMarkdown from './integrations/agent-markdown.mjs';
import noindex from './integrations/noindex.mjs';

// Every page is still prerendered to static HTML. The adapter only exists so the
// one route that opts out (src/pages/api/early-access.ts) runs as a Vercel Function.
export default defineConfig({
  output: 'static',
  adapter: vercel(),
  // The plural is an easy slip when someone types the address off a sign.
  // Astro can't hold the trailing-slash form too, so vercel.json has that one.
  redirects: { '/downloads': '/download/' },
  // Markdown copies of the public pages, and llms.txt (integrations/agent-markdown.mjs).
  // Every page is kept out of search engines for now (integrations/noindex.mjs).
  integrations: [agentMarkdown(), noindex()],
});
