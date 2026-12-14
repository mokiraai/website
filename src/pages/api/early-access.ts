// Early-access sign-ups. The one route on the site that isn't prerendered: it
// runs as a Vercel Function and writes to the Neon database that the Vercel
// integration connects as DATABASE_URL. The database is the record of who
// signed up. Each new address is then handed to utobo's signup form, which
// sends the double-opt-in email and the welcome sequence.
import type { APIRoute } from 'astro';
import { neon } from '@neondatabase/serverless';
import { waitUntil } from '@vercel/functions';

export const prerender = false;

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const CHAT_APPS = new Set(['whatsapp', 'slack', 'discord', 'telegram', 'signal', 'other']);
const reply = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const env = (name: string): string | undefined => import.meta.env[name] ?? process.env[name];

let tableReady: Promise<unknown> | undefined;

// utobo's form-capture endpoint (https://utobo.com/email/docs, "Signup Forms
// API"): fetch a token for the form, then submit the address with it. The key
// is utobo's publishable key, which is safe outside the server; it lives in
// Vercel's environment with the slug so both can change without a deploy.
// utobo rejects a submission made within about two seconds of its token
// ("too_fast"), and a token works for more than one submission, so each
// function instance keeps its token and waits out the gap only when the token
// is new. Throws on any failure so the caller can log it.
const UTOBO = 'https://api.email.utobo.com/functions/v1/form-capture';
const TOKEN_MIN_AGE = 2500;
const TOKEN_MAX_AGE = 10 * 60 * 1000;
let utoboToken: { value: string; at: number } | undefined;

async function sendToUtobo(email: string, key: string, slug: string) {
  const headers = { 'content-type': 'application/json', apikey: key, authorization: `Bearer ${key}` };
  const post = async (body: object) => {
    const res = await fetch(UTOBO, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(6000) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) throw new Error(`utobo ${res.status}: ${json.error ?? json.message ?? 'no detail'}${json.reason ? ` (${json.reason})` : ''}`);
    return json as { token?: string };
  };
  const token = async (fresh: boolean) => {
    if (fresh || !utoboToken || Date.now() - utoboToken.at > TOKEN_MAX_AGE) {
      const { token: value } = await post({ action: 'config', slug });
      if (!value) throw new Error('utobo config returned no token');
      utoboToken = { value, at: Date.now() };
    }
    const wait = TOKEN_MIN_AGE - (Date.now() - utoboToken.at);
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    return utoboToken.value;
  };
  try {
    await post({ slug, email, _t: await token(false), _hp: '' });
  } catch {
    // The kept token may have expired: try once more with a new one.
    await post({ slug, email, _t: await token(true), _hp: '' });
  }
}

export const POST: APIRoute = async ({ request }) => {
  let data: Record<string, unknown>;
  try { data = await request.json(); } catch { return reply(400, { ok: false, error: 'Send JSON.' }); }

  // A field people can't see: anything that fills it in is a bot. Tell it "ok".
  if (typeof data.website === 'string' && data.website.trim() !== '') return reply(200, { ok: true });

  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  if (email.length > 320 || !EMAIL.test(email)) return reply(400, { ok: false, error: 'That email address doesn’t look right.' });
  const list = typeof data.list === 'string' && /^[a-z0-9-]{1,32}$/.test(data.list) ? data.list : 'fml';
  // /yc/ asks which chat app the team runs the company from; anything not on
  // this list is dropped rather than refused.
  const chat = typeof data.chat === 'string' && CHAT_APPS.has(data.chat) ? data.chat : null;

  const url = env('DATABASE_URL');
  if (!url) return reply(503, { ok: false, error: 'Sign-ups aren’t open yet. Try again soon.' });
  const sql = neon(url);

  let isNew = false;
  try {
    tableReady ??= (async () => {
      await sql`CREATE TABLE IF NOT EXISTS early_access (
        email text NOT NULL,
        list text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (email, list)
      )`;
      // When utobo accepted the address; empty means it still needs sending.
      await sql`ALTER TABLE early_access ADD COLUMN IF NOT EXISTS utobo_at timestamptz`;
      // The chat app a /yc/ sign-up named, if any.
      await sql`ALTER TABLE early_access ADD COLUMN IF NOT EXISTS chat text`;
    })();
    await tableReady;
    // Signing up twice is fine and says the same thing, so the reply never
    // reveals whether an address is already on the list.
    const rows = await sql`INSERT INTO early_access (email, list, chat) VALUES (${email}, ${list}, ${chat}) ON CONFLICT DO NOTHING RETURNING email`;
    isNew = rows.length > 0;
  } catch (err) {
    tableReady = undefined;
    console.error('early-access insert failed', err);
    return reply(500, { ok: false, error: 'Something broke on our end. Try again in a minute.' });
  }

  // Only a new address goes to utobo, so a repeat submission can't make utobo
  // email someone again. If utobo fails, the sign-up is still saved, and the
  // row's empty utobo_at marks it for a later resend.
  const key = env('UTOBO_PUBLISHABLE_KEY');
  const slug = env('UTOBO_FORM_SLUG');
  // It runs after the reply, so the visitor never waits on utobo.
  if (isNew && key && slug) {
    waitUntil((async () => {
      try {
        await sendToUtobo(email, key, slug);
        await sql`UPDATE early_access SET utobo_at = now() WHERE email = ${email} AND list = ${list}`;
      } catch (err) {
        console.error('early-access utobo failed', err);
      }
    })());
  }
  return reply(200, { ok: true });
};
