import fs from "node:fs";
const get = (k) => JSON.parse(fs.readFileSync("data/" + k + ".json"));
const write = (k, v) =>
  fs.writeFileSync("data/" + k + ".json", JSON.stringify(v) + "\n");
const sections = {
  churches: ["church", "church_name"],
  people: ["person", "full_name"],
  organizations: ["organization", "organization_name"],
  denominations: ["denomination", "denomination_name"],
  publications: ["publication", "title"],
};
const counts = {},
  index = [],
  classes = {},
  reviews = get("editorial"),
  networks = get("networks"),
  regions = get("ecosystems");
const decisions = new Map(reviews.map((e) => [e.entity_id, e]));
for (const [key, [type, field]] of Object.entries(sections)) {
  const rows = get(key);
  counts[key] = rows.length;
  classes[key] = { Core: 0, Associated: 0, Supporting: 0, Extended: 0 };
  for (const d of rows) {
    const id = d[type + "_id"],
      name = d[field],
      decision = decisions.get(id);
    const classification = decision?.classification ?? "Extended";
    classes[key][classification]++;
    const path =
      (key === "organizations" ? "institutions" : key) + "/" + d.slug + "/";
    const area = regions
      .filter((r) => r.entity_ids.includes(id))
      .map((r) => r.metro);
    const search_text = [
      name,
      d.alternative_names,
      d.city,
      d.state,
      d.location,
      d.abbreviation,
      d.short_description,
      decision?.pillars,
      area,
    ]
      .flat()
      .filter(Boolean)
      .join(" ");
    index.push({
      id,
      type,
      name,
      slug: d.slug,
      url_path: "/" + path,
      classification,
      area,
      search_text,
    });
  }
}
for (const k of ["connections", "sources"]) counts[k] = get(k).length;
write("search-index", index);
write("manifest", {
  name: "Christendom Atlas",
  schema_version: "1.1.0",
  build_date: "2026-12-17",
  record_counts: counts,
  classes,
  profiles: index.length,
  media_count: get("images").length,
  network_count: networks.length,
  region_count: regions.length,
  decisions: reviews.length,
  media_review:
    "Existing owner-selected inventory only. Attribution does not confer permission.",
});
