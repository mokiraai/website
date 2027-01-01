// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import agentMarkdown from './integrations/agent-markdown.mjs';
import googleTag from './integrations/google-tag.mjs';
import noindex from './integrations/noindex.mjs';

// Every page is still prerendered to static HTML. The adapter only exists so the
// one route that opts out (src/pages/api/early-access.ts) runs as a Vercel Function.
export default defineConfig({
  output: 'static',
  adapter: vercel(),
  // The plural is an easy slip when someone types the address off a sign.
  // Astro can't hold the trailing-slash form too, so vercel.json has that one.
  // /assistant/ was Mokira Desktop's page under its first name.
  // /home2/ and /company2/ were the new site's homepage and about page before it
  // became the public one. /next/ was an earlier homepage and /fml/teaser/ the
  // page before FML's launch. /studio/ is hidden for now (src/pages/studio/_index.astro).
  redirects: { '/downloads': '/download/', '/assistant': '/desktop/', '/home2': '/', '/company2': '/company/', '/next': '/', '/fml/teaser': '/fml/', '/studio': { status: 302, destination: '/apps/' } },
  // Markdown copies of the public pages, and llms.txt (integrations/agent-markdown.mjs).
  // Every page is kept out of search engines for now (integrations/noindex.mjs).
  // Google Tag Manager goes last, so its snippet is the first thing in <head>.
  integrations: [agentMarkdown(), noindex(), googleTag()],
});
