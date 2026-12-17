# v1.1 release process

The owner authorized the existing public GitHub Pages deployment. Use the [current editorial policy](EDITORIAL_POLICY.md), [maintenance guide](MAINTENANCE.md) and README validation commands. Existing media rights flags remain in force. Keep unreviewed additions out of the release.

## Archived v1.0 instructions

# Release gate
Data and media staged 2026-12-16. Ready for private implementation; public deployment is **not authorized**.
- Independent structural validation: zero errors; two warnings about distinct people/churches with identical names. All 382 search paths corrected.
- Applied 86 location and 56 website correction records, and separately checked several conflicting coordinates. 375 public worship addresses, 357 street-level pins, 22 city-level pins, 3 list-only. City-level pins must not imply an exact venue.
- 628 image records resolve to entity IDs and all 1,246 distinct optimized asset paths. Refer to MEDIA_POLICY.md and media-merge-report.json. The owner chose permissive staging; rights unresolved for 617 images. No rights holder contacted.
- Git packs are for development; use unpack_media.py as a build prerequisite, and publish images with credits only under the agreed policy. Do not expose research-only candidates.
- Manual factual/editorial review, takedown contact, public rights review, accessibility and functional tests, owner approval and domain configuration remain launch gates.
