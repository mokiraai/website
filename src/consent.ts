// Cookies and trackers. Nothing here loads until a visitor says yes to its
// kind in the banner (src/components/CookieBanner.astro).
export type Kind = 'analytics' | 'ads';

// Every tracker on the site goes in this list and nowhere else, except the
// Google Tag Manager container (integrations/google-tag.mjs), which loads on
// every page and doesn't wait for the banner; a script tag
// put straight into a page would run without asking. When the list changes,
// name the company in /privacy/ and raise ASK, so people are asked again.
// `setup` runs just before the script loads, for tools that need it.
export const TRACKERS: { name: string; kind: Kind; src: string; setup?: () => void }[] = [];

// Shows the banner, the footers' "Cookie settings" links and the full cookie
// section of /privacy/. While it's off, no tracker loads, whatever is listed
// above. Turn it on in the same change that adds the first tracker.
// A visitor's answer is kept for a year.
export const COOKIE_BANNER = false;
export const ASK = 1;
export const KEEP_DAYS = 365;
