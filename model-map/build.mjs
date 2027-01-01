// npm run model-map   (node model-map/build.mjs)
// Validates model-map/data/labs/*.json, resolves declared lineage, and writes the page's data
// (public/model-map/data.json) and the poster (public/model-map/poster.svg).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { regionOf, renderTree } from '../public/model-map/tree.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const DIR = join(ROOT, 'data', 'labs');
const KINDS = ['company', 'academic', 'nonprofit', 'government', 'community'];
const MODALITIES = ['language', 'code', 'image', 'video', 'audio', 'embedding', 'vision', '3d', 'world', 'science'];
const STATUSES = ['active', 'preview', 'legacy', 'retired', 'research'];
const RELATIONS = ['fine-tune', 'distillation', 'merge', 'initialised-from', 'architecture'];
const DATE = /^\d{4}(-\d{2}(-\d{2})?)?$/;
const URL_RE = /^https?:\/\/\S+$/;

const errors = [], warnings = [];
const err = (file, msg) => errors.push(`${file}: ${msg}`);
const warn = (file, msg) => warnings.push(`${file}: ${msg}`);

const labs = [];
const seenLab = new Map();
for (const file of readdirSync(DIR).filter((n) => n.endsWith('.json')).sort()) {
  let lab;
  try { lab = JSON.parse(readFileSync(join(DIR, file), 'utf8')); } catch (e) { err(file, `invalid JSON (${e.message})`); continue; }
  if (!lab.id || !lab.name) { err(file, 'lab needs id and name'); continue; }
  if (lab.id + '.json' !== file) warn(file, `id "${lab.id}" does not match filename`);
  if (seenLab.has(lab.id)) { err(file, `duplicate lab id, also in ${seenLab.get(lab.id)}`); continue; }
  seenLab.set(lab.id, file);
  if (!KINDS.includes(lab.kind)) { warn(file, `kind "${lab.kind}" not recognised, using company`); lab.kind = 'company'; }
  lab.region = regionOf(lab.country);
  if (!lab.region) { err(file, `country "${lab.country}" has no region; add it to COUNTRY_REGION in public/model-map/tree.js`); continue; }
  const ids = new Set();
  lab.families = (lab.families || []).filter((fam) => Array.isArray(fam.models) && fam.models.length);
  for (const fam of lab.families) {
    if (!MODALITIES.includes(fam.modality)) { warn(file, `family "${fam.name}": modality "${fam.modality}" not recognised, using language`); fam.modality = 'language'; }
    for (const m of fam.models) {
      const at = `${fam.name} / ${m.name}`;
      if (!m.id || !m.name) { err(file, `${at}: model needs id and name`); continue; }
      if (ids.has(m.id)) { err(file, `${at}: duplicate model id "${m.id}"`); m.id += '-' + ids.size; }
      ids.add(m.id);
      m.released = m.released == null ? null : String(m.released);
      if (m.released && !DATE.test(m.released)) { warn(file, `${at}: released "${m.released}" is not YYYY, YYYY-MM or YYYY-MM-DD`); m.released = (m.released.match(/\d{4}/) || [null])[0]; }
      if (!STATUSES.includes(m.status)) { warn(file, `${at}: status "${m.status}" not recognised, using legacy`); m.status = 'legacy'; }
      if (m.source && !URL_RE.test(m.source)) { warn(file, `${at}: source is not a URL, dropped`); m.source = null; }
      m.source = m.source || null;
      m.verified = Boolean(m.source) && m.verified !== false;
      m.open_weights = Boolean(m.open_weights);
      m.gid = `${lab.id}/${m.id}`;
      // Optional facts: drop anything malformed rather than publish it.
      const IO = ['text', 'image', 'audio', 'video', '3d', 'embedding', 'action', 'other'];
      for (const k of ['inputs', 'outputs']) if (m[k] !== undefined && !(Array.isArray(m[k]) && m[k].length && m[k].every((x) => IO.includes(x)))) { warn(file, `${at}: ${k} not recognised, dropped`); delete m[k]; }
      if (m.context_window !== undefined && !(Number.isInteger(m.context_window) && m.context_window > 0)) { warn(file, `${at}: context_window is not a positive integer, dropped`); delete m.context_window; }
      for (const k of ['license', 'parameters']) if (m[k] !== undefined && (typeof m[k] !== 'string' || !m[k].trim())) { warn(file, `${at}: ${k} is not text, dropped`); delete m[k]; }
      if (m.retired_on !== undefined && !DATE.test(String(m.retired_on))) { warn(file, `${at}: retired_on is not a date, dropped`); delete m.retired_on; }
      if (m.facts_source !== undefined && !URL_RE.test(String(m.facts_source))) { warn(file, `${at}: facts_source is not a URL, dropped`); delete m.facts_source; }
      if (m.access !== undefined) {
        m.access = (Array.isArray(m.access) ? m.access : []).filter((x) => x && ['api', 'weights', 'app'].includes(x.kind) && x.label && URL_RE.test(String(x.url)));
        if (!m.access.length) delete m.access;
      }
      for (const d of m.derived_from || []) {
        if (!RELATIONS.includes(d.relation)) warn(file, `${at}: relation "${d.relation}" not recognised`);
        if (!d.source) warn(file, `${at}: lineage to "${d.name}" has no source`);
      }
    }
    fam.models.sort((a, b) => String(a.released || '9999').localeCompare(String(b.released || '9999')));
  }
  lab.families.sort((a, b) => String(a.models[0].released || '9999').localeCompare(String(b.models[0].released || '9999')));
  labs.push(lab);
}

// Rank labs: the editorial order in data/ranking.json first, then everyone else by model count.
const order = JSON.parse(readFileSync(join(ROOT, 'data', 'ranking.json'), 'utf8')).order;
for (const id of order) if (!seenLab.has(id)) warnings.push(`ranking.json: no lab with id "${id}"`);
const size = (l) => l.families.reduce((n, fm) => n + fm.models.length, 0);
const pos = (l) => { const i = order.indexOf(l.id); return i < 0 ? Infinity : i; };
[...labs].sort((a, b) => pos(a) - pos(b) || size(b) - size(a)).forEach((l, i) => { l.rank = i + 1; });

// Resolve derived_from names to model ids. Unresolved bases stay as plain text.
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const index = new Map(); // normalised name -> [{gid, labKey}]
const add = (key, gid, lab) => { if (!key) return; if (!index.has(key)) index.set(key, []); index.get(key).push({ gid, lab }); };
for (const lab of labs) for (const fam of lab.families) for (const m of fam.models) {
  add(norm(m.name), m.gid, lab);
  for (const v of m.variants || []) add(norm(v), m.gid, lab);
}
const labMatches = (lab, wanted) => { const a = norm(lab.name), b = norm(wanted); return !b || a.includes(b) || b.includes(norm(lab.id)) || b.includes(a.slice(0, 5)); };
function resolve(d) {
  const tokens = String(d.name || '').split(/[\s\-_/]+/).filter(Boolean);
  for (let drop = 0; drop <= Math.min(3, tokens.length - 1); drop++) {
    const hits = index.get(norm(tokens.slice(0, tokens.length - drop).join(''))) || [];
    const inLab = hits.filter((h) => labMatches(h.lab, d.lab));
    const pick = inLab[0] || (drop === 0 && hits.length === 1 ? hits[0] : null);
    if (pick) return pick.gid;
  }
  return null;
}
let nLin = 0, nResolved = 0;
for (const lab of labs) for (const fam of lab.families) for (const m of fam.models) for (const d of m.derived_from || []) {
  nLin++;
  const ref = resolve(d);
  if (ref && ref !== m.gid) { d.ref = ref; nResolved++; }
}

const all = labs.flatMap((l) => l.families.flatMap((fm) => fm.models));
const asOf = all.map((m) => m.released).filter((d) => d && d.length === 10).sort().pop() || '';

writeFileSync(join(ROOT, '..', 'public', 'model-map', 'data.json'), '[\n' + labs.map((l) => JSON.stringify(l)).join(',\n') + '\n]\n');
writeFileSync(join(ROOT, '..', 'public', 'model-map', 'poster.svg'), renderTree(labs, { poster: true, asOf }).svg);

const verified = all.filter((m) => m.verified).length;
console.log(`${labs.length} labs · ${labs.reduce((n, l) => n + l.families.length, 0)} families · ${all.length} models`);
console.log(`${verified} models with a confirmed source (${all.length ? Math.round((verified / all.length) * 100) : 0}%)`);
console.log(`${nLin} declared derivations, ${nResolved} linked to a model on the map`);
console.log(`latest release recorded: ${asOf}`);
if (warnings.length) console.log(`\n${warnings.length} warnings:\n  ` + warnings.join('\n  '));
if (errors.length) { console.log(`\n${errors.length} errors:\n  ` + errors.join('\n  ')); process.exitCode = 1; }
