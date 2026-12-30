# Golden migration baseline

These files freeze the Jekyll site so the Astro migration can be verified
exactly. They are **migration guardrails, not a permanent page contract**.

- `urls.json` — every legacy URL and route kind (514 entries).
- `pages.json` — `<main>` text, body links, title and description per URL.
- `sitemap-urls.json`, `feed.json`, `redirects.json` — delivery snapshots.
- `allowlist.json` — expected extra German pages and documented differences.

## Current role

`npm run verify:golden` compares the Astro build with `pages.json`:

- 0 missing URLs
- 0 text/body-link differences
- the 8 new German pages are expected extras

Title and description were deliberately refreshed for SEO. Use
`npm run golden:sync-meta` only after reviewing the change; it updates those
fields only when `<main>` text and body links still match.

## Route contract that outlives the baseline

`npm run verify:routes` uses `urls.json` and checks only:

- every legacy URL exists in `dist`
- redirects point at their recorded targets
- pages keep a title, canonical link and `main#main`

This is the contract to keep after the text snapshots are retired.

## Retirement criteria

Do not remove `pages.json` until all of the following are true:

1. The Astro site has been deployed to production and soaked through at least
   one normal content release.
2. Unit, SEO, feed/redirect, accessibility, visual and cross-browser gates are
   green on `main`.
3. There are no unexplained title/description or body-link differences left.
4. `verify:routes` is enforced in CI and deployment.

After that:

- Keep `urls.json` and `verify:routes`.
- Keep `sitemap-urls.json` until the sitemap contract has its own test.
- Remove `pages.json` and the golden text gate in a dedicated cleanup change.
- Do not remove the route, SEO, feed, redirect, accessibility or visual gates.
