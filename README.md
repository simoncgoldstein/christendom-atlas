# Christendom Atlas

Building for generations.

An independent directory of broadly Reformed churches, churchmen and institutions. [Visit Christendom Atlas](https://simoncgoldstein.github.io/christendom-atlas/).

## Version 1.1

Read the [editorial policy](docs/EDITORIAL_POLICY.md) and [incremental maintenance guide](docs/MAINTENANCE.md). Start with the churches and map. Use Networks & regions to explore 24 priority and eight supporting networks. Full directory includes broader reference listings.

## Local review

Use Node 24, npm and Python 3. Run from the repository root.

```sh
npm ci
npm run build
npm run preview
```

Open [the local preview](http://localhost:4321/christendom-atlas/). For live edits, run `npm run dev`. Both build and development unpack and hash-check the staged images. Serve the site over HTTP. Opening individual HTML files directly will bypass the configured site base and search endpoints.

## Validation

```sh
npm run index
npm run check
npx playwright-core install chromium --only-shell
npm run build
npm test
```

Use `CHROME_BIN` to select an existing Chromium executable. CI runs the same checks with read-only repository permissions. The build checks the schemas and references. Site tests inspect all generated pages and local links. Browser tests start a loopback preview, block remote tiles to exercise the fallback, simulate location consent, check keyboard interactions and run axe on representative pages. External evidence URLs require separate editorial review.

## Structure

- `src/catalog.ts` joins public records, sources, connections, aliases and eligible media. The static endpoints in `src/pages/` expose directory subsets. Each profile is rendered at build time.
- `src/directory.ts` handles URL state, search, facets and pagination. The list and Leaflet clusters consume the same matches. Use **Fit all results** to include distant markers. The initial broad view focuses on the contiguous United States.
- `src/Profile.astro` displays documented material, caveats, sources and credits. More specific dated role qualifications take precedence over conflicting current flags. Undocumented values stay unknown.
- `docs/` records the original specifications and release policy. The v1.1 public datasets are canonical. Media packs retain the existing approved inventory.

## GitHub Pages

Push to `main` or choose **Actions → Deploy Christendom Atlas → Run workflow** on `main`. Other branches and pull requests run validation only. Keep the Pages source set to GitHub Actions.

The workflow builds for `https://simoncgoldstein.github.io` with `BASE_PATH=/christendom-atlas/`. Astro uses this prefix for static assets, client data, links, canonical URLs and the sitemap. Only `dist/` is uploaded after validation. Only the deployment job receives Pages and identity token write permissions.

Use [corrections and takedowns](https://simoncgoldstein.github.io/christendom-atlas/corrections/) for public requests. Of 628 images, 617 have unresolved rights. The [media policy](docs/MEDIA_POLICY.md) records the original staging decision. Publication does not establish permission.
