// Pages written for agents: after the build, every public page gets a Markdown
// copy beside it (/ → /index.md, /blog/ → /blog.md, /blog/<slug>/ → /blog/<slug>.md),
// its HTML gets a <link rel="alternate" type="text/markdown"> to that copy, and
// /llms.txt indexes them (with /llms-full.txt holding every copy in one file).
//
// Only the pages the site's nav and footer reach are covered, plus the blog's posts.
// Anything unlinked stays out.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import TurndownService from 'turndown';

const SITE = 'https://www.mokira.ai';
const PAGES = ['/', '/stack/', '/apps/', '/desktop/', '/code/', '/studio/', '/conductor/', '/mesh/', '/fml/', '/composability/', '/learn/local-llm/', '/learn/model-names/', '/learn/models/', '/yc/', '/startups/', '/use-cases/terminal/', '/use-cases/internal-apps/', '/use-cases/embedded-agents/', '/company/', '/privacy/', '/terms/', '/blog/'];
const isPublic = (path) => PAGES.includes(path) || /^\/blog\/[^/]+\/$/.test(path);
const mdPath = (path) => (path === '/' ? '/index.md' : `${path.slice(0, -1)}.md`);

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'");
const meta = (html, re) => { const m = html.match(re); return decode((m?.[1] ?? m?.[2] ?? '').trim()); };

function converter() {
  const td = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', codeBlockStyle: 'fenced', emDelimiter: '*' });
  td.remove(['script', 'style', 'svg', 'noscript', 'button', 'form', 'iframe', 'canvas', 'template']);
  // Decoration a screen reader skips is decoration an agent can skip too.
  td.addRule('hidden', {
    filter: (node) => node.getAttribute?.('aria-hidden') === 'true' || node.hasAttribute?.('hidden'),
    replacement: () => '',
  });
  // Links and images point at the live site, so the copy reads the same anywhere.
  td.addRule('absoluteLinks', {
    filter: (node) => node.nodeName === 'A' && node.getAttribute('href'),
    replacement: (content, node) => {
      const text = content.trim();
      if (!text) return '';
      const href = new URL(node.getAttribute('href'), SITE).href;
      return `[${text}](${href})`;
    },
  });
  td.addRule('absoluteImages', {
    filter: 'img',
    replacement: (_, node) => {
      const alt = (node.getAttribute('alt') || '').trim();
      return alt ? `![${alt}](${new URL(node.getAttribute('src') || '', SITE).href})` : '';
    },
  });
  return td;
}

async function htmlFiles(dir, base = '') {
  const out = [];
  for (const e of await readdir(join(dir, base), { withFileTypes: true })) {
    const rel = join(base, e.name);
    if (e.isDirectory()) out.push(...(await htmlFiles(dir, rel)));
    else if (e.name === 'index.html') out.push(rel);
  }
  return out;
}

export default function agentMarkdown() {
  return {
    name: 'agent-markdown',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const td = converter();
        const pages = [];

        for (const file of await htmlFiles(root)) {
          const path = '/' + file.replace(/index\.html$/, '').split('\\').join('/');
          if (!isPublic(path)) continue;
          const html = await readFile(join(root, file), 'utf8');

          const title = meta(html, /<title>([^<]*)<\/title>/i);
          const description = meta(html, /<meta[^>]+name=["']description["'][^>]+content=(?:"([^"]*)"|'([^']*)')/i);
          const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? '';
          // Inline pieces set side by side by CSS (a label, then its status) would run
          // together as text; a space between adjacent tags keeps them apart.
          const spaced = main.replace(/(<\/(?:span|small|b|strong|em|i|time|a|code)>)(?=<(?:span|small|b|strong|em|i|time|a|code)\b)/g, '$1 ');
          const body = td.turndown(spaced).replace(/\n{3,}/g, '\n\n').trim();
          const md = `# ${title}\n\n${description ? `> ${description}\n\n` : ''}Source: ${SITE}${path}\n\n${body}\n`;

          const mdUrl = mdPath(path);
          await writeFile(join(root, mdUrl.slice(1)), md);
          const link = `<link rel="alternate" type="text/markdown" href="${mdUrl}">`;
          if (!html.includes(link)) await writeFile(join(root, file), html.replace(/<\/head>/i, `${link}\n</head>`));
          pages.push({ path, mdUrl, title, description, md });
        }

        const order = (p) => { const i = PAGES.indexOf(p.path); return i < 0 ? PAGES.length : i; };
        pages.sort((a, b) => order(a) - order(b) || a.path.localeCompare(b.path));
        const home = pages.find((p) => p.path === '/');
        const entry = (p) => `- [${p.title}](${SITE}${p.mdUrl})${p.description ? `: ${p.description}` : ''}`;

        const llms = [
          '# Mokira',
          '',
          `> ${home?.description || 'Mokira'}`,
          '',
          'Every page listed here is a Markdown copy of a page on the site. Each HTML page links to its copy with <link rel="alternate" type="text/markdown">.',
          '',
          '## Pages',
          '',
          ...pages.filter((p) => order(p) < PAGES.length).map(entry),
          '',
          '## Blog posts',
          '',
          ...pages.filter((p) => order(p) === PAGES.length).map(entry),
          '',
          '## Optional',
          '',
          `- [Everything in one file](${SITE}/llms-full.txt): every page above, in full`,
          '',
        ].join('\n');
        await writeFile(join(root, 'llms.txt'), llms);
        await writeFile(join(root, 'llms-full.txt'), pages.map((p) => p.md).join('\n---\n\n'));
        logger.info(`wrote ${pages.length} Markdown pages, llms.txt and llms-full.txt`);
      },
    },
  };
}
