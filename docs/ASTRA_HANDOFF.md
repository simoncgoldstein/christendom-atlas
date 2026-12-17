# v1.1 release process

The owner authorized the existing public GitHub Pages deployment. Use the [current editorial policy](EDITORIAL_POLICY.md), [maintenance guide](MAINTENANCE.md) and README validation commands. Existing media rights flags remain in force. Keep unreviewed additions out of the release.

## Archived v1.0 instructions

# Astra implementation handoff
**Ready for private implementation. Do not deploy or make the repositories public without owner approval.**

Implement Christendom Atlas v1.0 in this repository. Read AGENTS.md, README.md and every document in docs/; inspect data/, schemas/, approved public/brand/ assets and media-packs/. Follow PRODUCT_SPEC, PAGE_SPECIFICATIONS, DESIGN_SYSTEM, EDITORIAL_POLICY, DATA_CONTRACT, MEDIA_POLICY and ACCEPTANCE_CRITERIA. Use the approved Forest & Gold compass, EB Garamond headings and Source Sans 3 body. Do not redesign the brand.

Build a complete static Astro/TypeScript site with custom CSS, Leaflet, Fuse.js and GitHub Pages-compatible build configuration. Church-first, not personality-first. Prioritize the searchable church directory, map, and sourced profiles. Implement people, institutions, denominations and utility pages. Pre-render static profiles with stable slugs, current vs historical role distinctions, real data, source links and accessible interface. Support optional photos without placeholders masquerading as actual images.

Run python3 scripts/unpack_media.py before the build to produce public/assets/images. Use data/images.json, join entity_id, use thumbnail_asset_path in cards, local_asset_path in profiles, credits and rights labels; support missing photos. Follow the owner-selected private staging decision in MEDIA_POLICY. Ensure deployment is gated, and don't imply unresolved rights are cleared.

Make map/list filters consistent, retain filters in URLs, label approximate locations, avoid directions from city pins, allow list-only churches. Preserve source provenance, dates and caveats. No rankings or inferred theology. Unknown is not false. Optimize loads, lazy-load images and maps; use GitHub Pages relative base paths. No accounts, backend, paid services or public deployment.

Test build, data integrity, internal links, assets, search and filters, map interactions, responsive layouts, keyboard navigation and accessibility. Resolve all implementation defects and report observed test results. Do not claim unperformed tests.
