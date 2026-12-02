// Keeps every page out of search engines while the site is a demo: after the
// build, each HTML page gets a robots noindex tag in its <head> unless it
// already has a robots tag. vercel.json also sends the same thing as an
// X-Robots-Tag header, which covers the files that aren't HTML. Remove both
// to let search engines in.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TAG = '<meta name="robots" content="noindex, nofollow">';

async function htmlFiles(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(p)));
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

export default function noindex() {
  return {
    name: 'noindex',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        let added = 0;
        for (const file of await htmlFiles(fileURLToPath(dir))) {
          const html = await readFile(file, 'utf8');
          if (/<meta[^>]+name=["']robots["']/i.test(html)) continue;
          const next = html.replace(/<head(\s[^>]*)?>/i, (m) => `${m}${TAG}`);
          if (next === html) { logger.warn(`no <head> in ${file}`); continue; }
          await writeFile(file, next);
          added++;
        }
        logger.info(`noindex tag added to ${added} pages`);
      },
    },
  };
}
