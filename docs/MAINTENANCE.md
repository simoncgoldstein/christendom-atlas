# Editorial maintenance

[Editorial policy](EDITORIAL_POLICY.md) governs all future additions. Use a branch for review. The default branch automatically publishes after checks pass.

## Add or correct a listing

1. Check names, aliases, city, primary websites and institutional roles. Preserve the existing ID and slug when a ministry moves or changes its name. Never merge on a similar name alone. Add a confirmed former ID to the aliases map and test the old route.
2. Add public evidence to data/sources.json with stable source ID, title, publisher, URL, access date, supported facts and relevant IDs. Check equivalent URLs before assigning IDs. Keep dated evidence if a page changes. Withhold unresolved claims and private notes.
3. Update the appropriate entity file in data. Keep descriptions short. Cite the relevant source IDs. Record only a confirmed public venue for exact pins. If a venue changes, remove stale coordinates until the replacement is verified. Review media eligibility separately.
4. In connections.json give each relationship a stable ID, typed endpoints, precise role, evidence and Current, Historical or Unknown status. Record dates where supported. A founder need not hold a current office. Retire the earlier role when leadership changes. Synchronize convenience arrays and summaries. Do not record a pastor’s publishing activity as a corporate partnership.
5. Review editorial.json. Each decision has an entity_id, classification, evidence-backed rationale, source_ids, pillars and links. Links are selected current connection IDs used for discovery. Keep general bylines separate from evidence of substantive activity. Use an empty list when no network connection applies. A missing decision defaults to Extended. Prior reference profiles retain their descriptions and sources.
6. For a focused church, cite the current pastor or elder edge to a reviewed Core or Associated person, or a direct substantive institutional activity. Verify that the officer qualifies independently of church membership. Limit discovery to two steps. Revisit dependent churches after an officer changes. No denominational roster, including Evangel Presbytery, is a selection rule.
7. networks.json anchors the policy list to institutions or publications. Tier and editorial class are independent. Add regional IDs in ecosystems.json only for documented local activity. The location group implies no partnership. Verify the profile, filter links and map in both scopes.
8. Run the README validation commands. Commit the regenerated manifest and search index. scripts/index.mjs is deterministic. Advance its edition date for a new release. Astro derives public endpoints, counts, redirects and the sitemap. Keep historic staging tools away from canonical inputs. Never run an archive merge script against the published directory.

## v1.1 correction record

The following ranges use the zero-based order of the 60 supplied proposals. They summarize public dispositions. The source IDs and typed links on the records carry the evidence.

| Items | Disposition |
| --- | --- |
| 0 to 4 | Reviewed PCA Polity board, dated Jude 3 filing, Knowing Scripture founder and independent Evangel roster. Seven particular churches and three missions appear in the full roster. |
| 5 to 6 | Retained the two publication anchors without creating institutions. |
| 7 to 12 | Distinguished editorial office, ownership, authorship and founding at American Reformer, Berith, New Christendom, Ezra, CCL and Canon. Used broad leadership wording where an executive title was uncertain. |
| 13 to 16 | Recorded the Davenant transition separately from the New College Franklin profile. Preserved board roles. Distinguished Touchstone senior editors from historical ones and Theopolis faculty from officers. |
| 17 to 23 | Reviewed Ohio Valley steering, Reforming Men hosts, Warhorn contributors, Reagan’s move, New Founding, New Saint Andrews and Ventura’s work. Church relationships follow officers where appropriate. |
| 24 to 27 | Added RidgeRunner. Verified the Chehalis move from the church, preserved the Centralia URL and re-geocoded the venue. Updated ACCS website and board. |
| 28 to 33 | Retained former Founders roles, corrected ministry location, separated podcast contexts and recorded the concluded men's teaching project. |
| 34 to 39 | Reviewed Sauvé, Tennant, Wiley, Foster, McGowan and Baird. Kept timed roles and former affiliations separate. |
| 40 to 48 | Reviewed Everhard’s teaching and forthcoming work, Cline’s former editorship, Spinnenweber, Wilson, Rigney, Boot, Conn and Sauvé. Preserved evidence of past work without treating it as current office. |
| 49 to 56 | Reviewed Wolfe, Sunshine, Price, Clary, Renn, Abbotoy, Fischer and Bayly. Used official public roles and separated former pastorates. |
| 57 to 59 | Retained Leithart’s and Groff’s current offices and Grant’s emeritus distinction. |

An inaccessible source is not proof of a current role. Use a narrower sourced description, retain uncertainty or hold the change. No new expansion images were approved. Permission and attribution remain separate.
