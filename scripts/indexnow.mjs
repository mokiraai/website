// Tells Bing and the other IndexNow search engines which pages changed. Run it
// after a change is live. Google doesn't take part; it reads /sitemap.xml.
//
//   npm run indexnow -- /desktop/ /blog/      shows what it would send
//   npm run indexnow -- --send /desktop/      sends those pages
//   npm run indexnow -- --send --all          sends every page in the sitemap
//
// Name pages that were added, changed or removed; --all is for the first time.
// The key only shows that we control the site: public/<key>.txt holds the same one.
const SITE = 'https://www.mokira.ai';
const KEY = 'cf55933a0b1c53980c0eb698a28ef215';

const fail = (why) => { console.error(why); process.exit(1); };
const args = process.argv.slice(2);
const send = args.includes('--send'), all = args.includes('--all');
const unknown = args.find((a) => a.startsWith('--') && !['--send', '--all'].includes(a));
if (unknown) fail(`Unknown option ${unknown}`);
const paths = args.filter((a) => !a.startsWith('--'));
if (all === paths.length > 0) fail('Name the pages that changed, such as /desktop/, or use --all.');

const get = (path) => fetch(SITE + path, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
let urls;
if (all) {
  const res = await get('/sitemap.xml');
  if (!res.ok) fail(`The sitemap answered ${res.status}.`);
  urls = [...(await res.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
} else {
  urls = paths.map((p) => new URL(p, SITE).href);
  const outside = urls.find((u) => new URL(u).origin !== SITE);
  if (outside) fail(`${outside} isn't on ${SITE}.`);
}
if (!urls.length) fail('No pages to send.');
console.log(urls.join('\n'));
if (!send) { console.log(`\n${urls.length} pages. Nothing sent; add --send to send them.`); process.exit(0); }

const keyFile = await get(`/${KEY}.txt`);
if (!keyFile.ok || (await keyFile.text()).trim() !== KEY) fail('\nThe key file isn’t live yet, so nothing was sent. Publish the site first.');

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, urlList: urls }),
  signal: AbortSignal.timeout(20000),
});
if (res.status !== 200 && res.status !== 202) fail(`\nIndexNow refused it: ${res.status} ${(await res.text()).slice(0, 300)}`);
console.log(`\nSent ${urls.length} pages (${res.status}${res.status === 202 ? ', and it will check the key file next' : ''}).`);
