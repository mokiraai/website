// What search engines may list. After the build, each page named here gets a
// canonical link and a line in /sitemap.xml, and every other page gets a
// robots noindex tag, so a new page stays hidden until it's added to PAGES.
// The Markdown copies for agents repeat the pages, so vercel.json keeps them
// out of results with a header. public/robots.txt points to the sitemap.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://www.mokira.ai';
const PAGES = [
  '/', '/stack/', '/apps/', '/desktop/', '/code/', '/conductor/', '/mesh/', '/fml/',
  '/startups/', '/use-cases/confidential-work/', '/use-cases/terminal/', '/use-cases/embedded-agents/',
  '/learn/local-llm/', '/learn/model-names/', '/learn/models/', '/learn/model-map/',
  '/blog/', '/company/', '/privacy/', '/terms/',
];
const isListed = (path) => PAGES.includes(path) || /^\/blog\/[^/]+\/$/.test(path);
const NOINDEX = '<meta name="robots" content="noindex, nofollow">';

async function htmlFiles(dir, base = '') {
  const out = [];
  for (const e of await readdir(join(dir, base), { withFileTypes: true })) {
    const rel = join(base, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(dir, rel)));
    else if (e.name.endsWith('.html')) out.push(rel);
  }
  return out;
}

export default function search() {
  return {
    name: 'search',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const listed = [];
        let hidden = 0;
        for (const rel of await htmlFiles(root)) {
          const file = join(root, rel);
          const path = '/' + rel.replace(/index\.html$/, '').split('\\').join('/');
          const html = await readFile(file, 'utf8');
          const tagged = /<meta[^>]+name=["']robots["']/i.test(html);
          const show = isListed(path);
          if (show && tagged) logger.warn(`${path} is listed here but has its own robots tag, so it stays hidden`);
          if (tagged) { hidden++; continue; }
          const tag = show ? `<link rel="canonical" href="${SITE}${path}">` : NOINDEX;
          const next = html.replace(/<head(\s[^>]*)?>/i, (m) => `${m}${tag}`);
          if (next === html) { logger.warn(`no <head> in ${rel}`); continue; }
          await writeFile(file, next);
          if (show) listed.push(path); else hidden++;
        }
        for (const p of PAGES) if (!listed.includes(p)) logger.warn(`${p} is listed here but isn't in the sitemap`);
        const order = (p) => { const i = PAGES.indexOf(p); return i < 0 ? PAGES.length : i; };
        listed.sort((a, b) => order(a) - order(b) || a.localeCompare(b));
        await writeFile(join(root, 'sitemap.xml'), [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...listed.map((p) => `  <url><loc>${SITE}${p}</loc></url>`),
          '</urlset>', '',
        ].join('\n'));
        logger.info(`${listed.length} pages in sitemap.xml, ${hidden} kept out of search`);
      },
    },
  };
}
