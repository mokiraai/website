// What the launch announces. The stack diagram (components/stealth/IsoStack.astro)
// reads this: the layers above FML are named in it or blacked out.
export const REVEAL_STACK = true;

// The three layers above FML, top first.
// [name, what it does, where it links]
export const UPPER: [string, string, string][] = [
  ['Apps', 'Desktop and Code, with Studio coming soon', '/apps/'],
  ['Mokira Conductor', 'Runs your agents', '/conductor/'],
  ['Mokira Mesh', 'Connects machines and hubs, and runs models on them', '/mesh/'],
];

// The tiles that make up the Apps layer in the diagram: [name, where it links].
// The one with no name is the space left for a future app. A third value marks
// an app that isn't out yet.
export const APP_TILES: [string, string, string?][] = [
  ['Desktop', '/desktop/'],
  ['Code', '/code/'],
  ['Studio', '/studio/', 'Coming soon'],
  ['', ''],
];

// Where every download link on the new site goes. src/scripts/store.js repeats
// it. /download/ itself stays up for the QR codes, and its button goes here too.
export const DOWNLOAD_URL = 'https://platform.mokira.ai/';

// The nav's Download button (components/SiteNav.astro), on every page of the
// new site that doesn't set a button of its own.
export const DOWNLOAD_CTA = { href: DOWNLOAD_URL, label: 'Download', arrow: '↓' };

// The banner above the nav that points to the latest post
// (components/Banner.astro). Set to false to take it down everywhere.
export const BANNER = true;
