# Legacy migration scripts

These scripts were used to extract the original Jekyll site into Astro. They
are kept for reference only and are **not** part of the build or CI.

They expect the old Jekyll layout (`_site`, `_data`, `_posts`, `_staff_members`)
and will not work against the cleaned-up repository without restoring that
tree (see the pre-cleanup git history / `jekyll-final` snapshot).

| Script | Purpose |
| --- | --- |
| `generate-content.mjs` | Rendered Jekyll HTML -> route templates + locale JSON |
| `build-content-data.mjs` | `_data/*.yml` -> `src/data/*.json` |
| `build-posts.mjs` | `_posts` + `_site` -> `posts.json`, `staff-pages.json`, app pages |
| `build-component-routes.mjs` | golden baseline -> component/redirect route metadata |
| `build-route-manifest.mjs` | golden vs dist -> migration checklist |
| `snapshot-jekyll.mjs` | freeze `_site` into `tests/golden` |
| `verify-parity.mjs` | body text/link/meta parity vs `_site` |
| `verify-coverage.mjs` | Jekyll URL coverage vs `_site` |
| `newsletter-digest.mjs` | build a newsletter digest from `_posts` + `_data` |
