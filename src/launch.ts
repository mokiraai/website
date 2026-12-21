// What the launch announces. The stack diagram (components/stealth/IsoStack.astro)
// and the Stack menu (components/SiteNav.astro) read this, so the layers above
// FML are named in both or blacked out in both. The pre-launch homepage passes
// `prelaunch` to the diagram and stays fully classified either way.
export const REVEAL_STACK = true;

// The three layers above FML, top first, as the vault's vocabulary names them.
// [name, what it does, where it links, status]
export const UPPER: [string, string, string, string][] = [
  ['Mokira Assistant', 'The apps you use every day', '/assistant/', 'Early access →'],
  ['Mokira Agent', 'Works for you in the background', '/assistant/#agent', 'Comes with Assistant →'],
  ['Mokira Mesh', 'Keeps models running across your machines', '/assistant/#team', 'For teams →'],
];

// A temporary banner above the nav that points YC founders to /yc/
// (components/YcBanner.astro). Set to false to take it down everywhere.
export const YC_BANNER = true;
