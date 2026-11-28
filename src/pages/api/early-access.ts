// Early-access sign-ups for the FML launch page. The one route on the site that
// isn't prerendered: it runs as a Vercel Function and writes to the Neon database
// that the Vercel integration connects as DATABASE_URL.
import type { APIRoute } from 'astro';
import { neon } from '@neondatabase/serverless';

export const prerender = false;

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
const reply = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

let tableReady: Promise<unknown> | undefined;

export const POST: APIRoute = async ({ request }) => {
  let data: Record<string, unknown>;
  try { data = await request.json(); } catch { return reply(400, { ok: false, error: 'Send JSON.' }); }

  // A field people can't see: anything that fills it in is a bot. Tell it "ok".
  if (typeof data.website === 'string' && data.website.trim() !== '') return reply(200, { ok: true });

  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  if (email.length > 320 || !EMAIL.test(email)) return reply(400, { ok: false, error: 'That email address doesn’t look right.' });
  const list = typeof data.list === 'string' && /^[a-z0-9-]{1,32}$/.test(data.list) ? data.list : 'fml';

  const url = import.meta.env.DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) return reply(503, { ok: false, error: 'Sign-ups aren’t open yet. Try again soon.' });
  const sql = neon(url);

  try {
    tableReady ??= sql`CREATE TABLE IF NOT EXISTS early_access (
      email text NOT NULL,
      list text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (email, list)
    )`;
    await tableReady;
    // Signing up twice is fine and says the same thing, so the reply never
    // reveals whether an address is already on the list.
    await sql`INSERT INTO early_access (email, list) VALUES (${email}, ${list}) ON CONFLICT DO NOTHING`;
  } catch (err) {
    tableReady = undefined;
    console.error('early-access insert failed', err);
    return reply(500, { ok: false, error: 'Something broke on our end. Try again in a minute.' });
  }
  return reply(200, { ok: true });
};
