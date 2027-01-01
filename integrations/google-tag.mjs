// Google Tag Manager: after the build, each HTML page gets the container's
// snippet straight after <head>, once. The dev server (and so staging) doesn't
// run this, which keeps our own visits out of the numbers.
// Tags added in Tag Manager run on the live site without a change here, and
// without going through the cookie banner (src/consent.ts). Before adding one
// that collects anything, ask visitors first and update /privacy/.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ID = 'GTM-KRXLQ465';
const TAG = `
<script async src="https://www.googletagmanager.com/gtm.js?id=${ID}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script>
`;

export default function googleTag() {
  return {
    name: 'google-tag',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith('.html'));
        let added = 0;
        for (const f of files) {
          const file = join(root, f);
          const html = await readFile(file, 'utf8');
          if (html.includes('googletagmanager.com')) continue;
          const next = html.replace(/<head(\s[^>]*)?>/i, (m) => m + TAG);
          if (next === html) { logger.warn(`no <head> in ${file}`); continue; }
          await writeFile(file, next);
          added++;
        }
        logger.info(`Google tag added to ${added} pages`);
      },
    },
  };
}
