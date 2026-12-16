# Astra implementation handoff

Status: **not ready for implementation handoff until final public export is committed**. No site or deployment exists yet.

## Fresh-session assignment

Implement Christendom Atlas v1.0 in this repository. Read AGENTS.md, README.md, and every document in docs/ before coding. Inspect the actual release datasets, schemas, media manifest (if present), and brand SVGs. Use the approved Forest & Gold compass, EB Garamond headings, and Source Sans 3 body. Do not redesign the identity.

Build a complete static Astro/TypeScript site with custom CSS, Leaflet, Fuse.js, and GitHub Pages-compatible build configuration. Church-first, not personality-first. Prioritize the searchable directory, map, and sourced church profiles. Implement the people, institutions and denomination directories/profiles and all utility pages per PAGE_SPECIFICATIONS.md. Use pre-rendered static profiles with stable slugs, explicit current and historical roles, real data, and accessible links. Support optional rights-cleared photos without requiring them.

Make map and list filters consistent, retain filters in URLs, and label approximate map locations. Never infer theology or pastoral roles from network associations. Render source links, dates and relevant caveats. No public rankings or generated facts. Unknown and absent values are not negative answers.

Follow ACCEPTANCE_CRITERIA.md. Test production build, typechecking, internal routes, assets, search and filtering, map behavior, responsive layouts, keyboard navigation and accessibility. Fix defects and report test results. Do not enable public deployment or change repository visibility without owner approval. Do not add a backend, user accounts or paid services.

## Handoff gate

1. Receive supplementary Muse media/location archive.
2. Store original research and enrichment privately; inspect rights and match entity IDs.
3. Apply verified corrections, regenerate search routes, validate public data and review sensitive claims.
4. Commit only publishable release data, schemas, permitted media and credits to this repository. Update RELEASE_GATE.md.
5. Start a fresh Astra coding session connected to this repository; use the assignment above.
