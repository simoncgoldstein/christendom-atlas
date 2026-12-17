import fs from "node:fs";
import assert from "node:assert/strict";
import Ajv from "ajv/dist/2020.js";
import formats from "ajv-formats";
const read = (p) => JSON.parse(fs.readFileSync(p));
const get = (k) => read("data/" + k + ".json");
const ajv = new Ajv({ strict: false, allErrors: true });
formats(ajv);
const manifest = get("manifest"),
  ids = new Set(),
  references = new Set(),
  paths = new Set();
for (const [key, count] of Object.entries({
  ...manifest.record_counts,
  images: manifest.media_count,
})) {
  const rows = get(key),
    schema = read("schemas/" + key + ".schema.json");
  assert.equal(rows.length, count);
  const validate = ajv.compile(schema);
  if (!validate(rows))
    throw Error(key + JSON.stringify(validate.errors.slice(0, 4)));
  const primary = schema.items.required[0];
  for (const record of rows) {
    const id = record[primary];
    assert(!ids.has(id), id);
    ids.add(id);
    if (record.slug) {
      const path = key + "/" + record.slug;
      assert(!paths.has(path), path);
      paths.add(path);
    }
    for (const ref of [
      ...(record.source_ids || []),
      ...Object.values(record.field_evidence || {})
        .flat()
        .map((a) => a.source_id),
      record.source_entity_id,
      record.target_entity_id,
      record.entity_id,
      ...(record.contributors || []).map((a) => a.directory_person_id),
    ])
      if (ref) references.add(ref);
    if (key === "images")
      assert.equal(record.publication_eligibility, "approved");
  }
}
const missing = [...references].filter((id) => !ids.has(id));
assert.deepEqual(missing, []);
for (const row of get("search-index")) assert(ids.has(row.id));
console.log(
  "Validated eight datasets, " +
    ids.size +
    " identifiers and " +
    paths.size +
    " entity paths",
);
const catalog = new Set(get("search-index").map((e) => e.id));
const evidence = new Set(get("sources").map((e) => e.source_id));
const edges = new Map(get("connections").map((e) => [e.connection_id, e]));
for (const key of ["editorial", "networks", "ecosystems", "search-index"]) {
  const rows = get(key),
    schema = read("schemas/" + key + ".schema.json");
  const validate = ajv.compile(schema);
  if (!validate(rows))
    throw Error(key + JSON.stringify(validate.errors.slice(0, 4)));
  assert.equal(
    new Set(rows.map((e) => e[schema.items.required[0]])).size,
    rows.length,
    key,
  );
}
assert.equal(catalog.size, paths.size);
for (const key of Object.keys(manifest.record_counts)) {
  for (const e of get(key)) {
    assert(
      ["ready", "publish_with_caveat"].includes(e.publication_status),
      key,
    );
    if (key !== "sources") assert(e.source_ids?.length, key);
    for (const [field, v] of Object.entries(e)) {
      assert(
        ![
          "research_notes",
          "publication_review_reason",
          "field_publication_controls",
        ].includes(field),
      );
      if (
        field.endsWith("_ids") ||
        ["publisher_id", "denomination_id"].includes(field)
      )
        for (const id of [v].flat().filter(Boolean))
          assert(
            (field.includes("source") ? evidence : catalog).has(id),
            key + " " + field + " " + id,
          );
    }
  }
}
for (const edge of edges.values()) {
  assert(
    catalog.has(edge.source_entity_id) && catalog.has(edge.target_entity_id),
    edge.connection_id,
  );
  assert(
    edge.current_status &&
      !(edge.end_date && edge.current_status === "Current"),
    edge.connection_id,
  );
}
for (const c of get("churches")) {
  if (c.geocoding_precision === "street_level")
    assert(
      c.location_type === "worship_venue" && c.public_church_address,
      c.church_id,
    );
  if (c.latitude != null || c.longitude != null)
    assert(
      Number.isFinite(c.latitude) &&
        Number.isFinite(c.longitude) &&
        Math.abs(c.latitude) <= 90 &&
        Math.abs(c.longitude) <= 180,
      c.church_id,
    );
}
const policy = fs.readFileSync("docs/EDITORIAL_POLICY.md", "utf8");
for (const [tier, count] of [
  ["Priority", 24],
  ["Supporting", 8],
]) {
  const entries = get("networks").filter((e) => e.tier === tier);
  assert.equal(entries.length, count);
  assert.deepEqual(
    entries.map((e) => e.name),
    policy
      .split("### " + tier + " networks")[1]
      .split("\n")[1]
      .slice(0, -1)
      .split("; "),
  );
  for (const n of entries)
    assert(catalog.has(n.anchor) && /^(org|pub)_/.test(n.anchor), n.anchor);
}
for (const a of get("ecosystems"))
  for (const id of a.entity_ids) assert(catalog.has(id), id);
const decisions = new Map(get("editorial").map((d) => [d.entity_id, d]));
for (const [id, d] of decisions) {
  assert(catalog.has(id) && !id.startsWith("denom_"), id);
  for (const s of d.source_ids) assert(evidence.has(s), s);
  const linked = d.links.map((k) => {
    const c = edges.get(k);
    assert(
      c?.current_status === "Current" &&
        (c.source_entity_id === id || c.target_entity_id === id),
      k,
    );
    assert(!c.target_entity_id.startsWith("denom_"), k);
    return c;
  });
  if (id.startsWith("church_") && d.classification !== "Extended") {
    assert(
      ["Core", "Associated"].includes(d.classification) &&
        d.pillars.includes("Church"),
      id,
    );
    assert(
      linked.some(
        (c) =>
          (c.target_entity_id === id &&
            ["Pastors at", "Elder at"].includes(c.relationship_type) &&
            ["Core", "Associated"].includes(
              decisions.get(c.source_entity_id)?.classification,
            )) ||
          (c.source_entity_id === id &&
            c.target_entity_id.startsWith("org_") &&
            [
              "Oversees pastoral training",
              "Ministry of",
              "Church planting partner",
            ].includes(c.relationship_type)),
      ),
      id,
    );
  }
  if (
    id.startsWith("person_") &&
    ["Core", "Associated"].includes(d.classification)
  ) {
    assert(
      !/^(author for|occasional contributor|guest|member of|conference speaker at) ·/i.test(
        d.rationale,
      ),
      id,
    );
  }
}
console.log(
  "Verified editorial decisions, public evidence, active links, regional lists and policy networks",
);
