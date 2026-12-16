# Christendom Atlas

Building for generations.

An independent directory of broadly Reformed churches, churchmen and institutions. This branch contains the private v1.0 preview. No publishing or deployment workflow is enabled.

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
- `docs/` records the original specifications and release policy. The supplied datasets and media packs remain unchanged.

## Release gate

The production output is `dist/`. Defaults target the eventual project path on GitHub Pages. For a custom domain set `SITE_URL` to the approved HTTPS origin and `BASE_PATH` to `/` before building. The canonical URLs, assets and sitemap follow these settings. Do not publish from the repository root.

Keep the repository private and do not deploy until the owner approves. Complete editorial and rights review, confirm a publicly accessible correction and takedown channel, review accessibility with assistive technology, and confirm the domain. The GitHub issue templates currently require repository access. Of 628 images, 617 still require rights review. See [the release gate](docs/RELEASE_GATE.md) and [media policy](docs/MEDIA_POLICY.md).
