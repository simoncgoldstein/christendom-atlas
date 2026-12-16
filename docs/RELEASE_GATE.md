# Release gate
Status: pre-implementation, media enrichment pending.
Baseline source: Christendom Atlas data v1.0, 2026-12-16. Independently ran the supplied validator on internal and public datasets (0 errors, 4 duplicate-name warnings in total) and JSON Schema checks on the seven public arrays (0 violations).
Known open items:
- 382 search entries have /churchs/ routes. The staging script normalizes these to /churches/.
- 24 street-level public church records lack a populated public worship address. Review Muse's location corrections before release; withhold exact pin when evidence remains missing.
- Confirm media rights, source references, filenames and entity IDs. Do not publish candidate image lists.
- Review central profiles and sensitive claims manually; schema validation does not certify factual or editorial correctness.
- Fix hardcoded filesystem paths and verify clean research rebuild before treating the pipeline as portable.
- Both repositories remain private; no deployment, domain configuration or visibility change until owner approval.
