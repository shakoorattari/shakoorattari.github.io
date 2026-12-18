/**
 * Security policy sent as <meta> tags, because GitHub Pages can't set response headers.
 *
 * A meta Content-Security-Policy can't use frame-ancestors, report-uri or sandbox, and it doesn't replace real
 * headers (HSTS, X-Content-Type-Options, clickjacking protection need a host that sets headers, such as
 * Cloudflare Pages; see docs/seo-performance-roadmap.md, Phase 4). What it does here:
 * - scripts load only from this site and the three third parties the site uses on purpose;
 * - fetches go only to this site, the form endpoint and the analytics collectors;
 * - no plugins (<object>/<embed>), no <base> hijacking, and forms can only post to this site or Web3Forms.
 *
 * 'unsafe-inline' stays for scripts and styles: the theme script, Astro's inlined CSS and a few style=""
 * attributes are inline, and hashing them needs a build step. When adding a third party, add its host below,
 * or the browser blocks it (the Playwright health test fails on the console error).
 */

/** Third-party origins, by what they are for. */
const thirdParty = {
  /** Cloudflare Turnstile on the contact and quote forms. */
  turnstile: 'https://challenges.cloudflare.com',
  /** Web3Forms, which receives the contact and quote forms. */
  forms: 'https://api.web3forms.com',
  /** Cloudflare Web Analytics: the beacon script and where it reports. */
  cloudflareBeacon: 'https://static.cloudflareinsights.com',
  cloudflareCollector: 'https://cloudflareinsights.com',
  /** Google Analytics 4, loaded only after a visitor accepts the consent notice. */
  googleTag: 'https://www.googletagmanager.com',
  googleCollectors: [
    'https://*.google-analytics.com',
    'https://*.analytics.google.com',
    'https://*.googletagmanager.com',
  ],
} as const;

/** Which optional third parties this build ships; a host is only allowed when its feature is on. */
export interface PolicyOptions {
  googleAnalytics: boolean;
  cloudflareAnalytics: boolean;
}

/** The Content-Security-Policy value, one directive after another. */
export function contentSecurityPolicy({ googleAnalytics, cloudflareAnalytics }: PolicyOptions): string {
  const google = googleAnalytics ? thirdParty.googleCollectors : [];
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'base-uri': ["'self'"],
    'object-src': ["'none'"],
    'script-src': [
      "'self'",
      "'unsafe-inline'",
      thirdParty.turnstile,
      ...(cloudflareAnalytics ? [thirdParty.cloudflareBeacon] : []),
      ...(googleAnalytics ? [thirdParty.googleTag] : []),
    ],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', ...google],
    'font-src': ["'self'", 'data:'],
    'connect-src': [
      "'self'",
      thirdParty.forms,
      thirdParty.turnstile,
      ...(cloudflareAnalytics ? [thirdParty.cloudflareCollector] : []),
      ...google,
    ],
    'frame-src': [thirdParty.turnstile],
    'form-action': ["'self'", thirdParty.forms],
    'manifest-src': ["'self'"],
    'worker-src': ["'self'"],
  };
  const parts = Object.entries(directives).map(([name, sources]) => `${name} ${sources.join(' ')}`);
  return parts.join('; ');
}

/** Full URL on clicks within the site; only the origin to other HTTPS sites; nothing to plain HTTP. */
export const referrerPolicy = 'strict-origin-when-cross-origin';
