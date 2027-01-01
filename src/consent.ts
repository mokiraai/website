// Cookies and trackers. Nothing here loads until a visitor says yes to its
// kind in the banner (src/components/CookieBanner.astro).
export type Kind = 'analytics' | 'ads';

// Google's own snippet for the container, run only after a yes. The consent
// lines tell Google's tags that analytics is allowed and advertising isn't.
function tagManager() {
  const w = window as unknown as { dataLayer: unknown[]; gtag: (...a: unknown[]) => void };
  w.dataLayer = w.dataLayer || [];
  // Tag Manager reads the arguments object itself, so this can't be an arrow.
  w.gtag = function () { w.dataLayer.push(arguments); };
  w.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  w.gtag('js', new Date());
}

// Every tracker on the site goes in this list and nowhere else; a script tag
// put straight into a page would run without asking. When the list changes,
// name the company in /privacy/ and raise ASK, so people are asked again.
// `setup` runs just before the script loads, for tools that need it.
//
// Google Tag Manager is the analytics entry. A tag added there goes live with
// no change here, so it has to be an analytics tag and /privacy/ has to name
// it. The list is empty on the dev server (and so staging).
export const TRACKERS: { name: string; kind: Kind; src: string; setup?: () => void }[] = import.meta.env.PROD
  ? [{ name: 'Google Tag Manager', kind: 'analytics', src: 'https://www.googletagmanager.com/gtm.js?id=GTM-KRXLQ465', setup: tagManager }]
  : [];

// The banner asks about advertising only when this is on. Turn it on in the
// same change that adds the first 'ads' tracker, with the text in /privacy/.
export const ASK_ADS = false;

// Shows the banner, the footers' "Cookie settings" links and the full cookie
// section of /privacy/. While it's off, no tracker loads, whatever is listed
// above. A visitor's answer is kept for a year.
export const COOKIE_BANNER = true;
export const ASK = 3;
export const KEEP_DAYS = 365;
