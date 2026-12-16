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
