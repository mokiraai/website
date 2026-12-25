// Cookies and trackers. Nothing here loads until a visitor says yes to its
// kind in the banner (src/components/CookieBanner.astro).
export type Kind = 'analytics' | 'ads';

// Every tracker on the site goes in this list and nowhere else; a script tag
// put straight into a page would run without asking. When the list changes,
// name the company in /privacy/ and raise ASK, so people are asked again.
// `setup` runs just before the script loads, for tools that need it.
export const TRACKERS: { name: string; kind: Kind; src: string; setup?: () => void }[] = [];

// Shows the banner. A visitor's answer is kept for a year.
export const COOKIE_BANNER = true;
export const ASK = 1;
export const KEEP_DAYS = 365;
