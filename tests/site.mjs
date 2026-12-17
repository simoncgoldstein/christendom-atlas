import fs from "node:fs";
import assert from "node:assert/strict";
import { load } from "cheerio";
const base = (process.env.BASE_PATH || "/christendom-atlas/").replace(
  /\/?$/,
  "/",
);
const read = (p) => fs.readFileSync("dist/" + p, "utf8");
const files = new Set(fs.readdirSync("dist", { recursive: true }));
const titles = new Set(),
  descriptions = new Set(),
  canonical = new Set(),
  anchors = new Map(),
  checks = [];
const sitemap = read("sitemap.xml");
function check(href, file) {
  const u = new URL(href, "https://local" + base + file);
  if (u.hostname !== "local") return;
  assert(u.pathname.startsWith(base), href);
  const dest =
    decodeURIComponent(u.pathname.slice(base.length)) +
    (u.pathname.endsWith("/") ? "index.html" : "");
  assert(files.has(dest), file + " -> " + href);
  if (u.hash && dest.endsWith(".html")) checks.push([dest, u.hash.slice(1)]);
}
for (const file of files) {
  if (file.endsWith(".css"))
    for (const [, href] of read(file).matchAll(/url\(["']?([^'")]+)/g))
      if (!href.startsWith("data:")) check(href, file);
  if (!file.endsWith(".html")) continue;
  const html = read(file),
    $ = load(html);
  anchors.set(
    file,
    new Set(
      $("[id]")
        .map((_, n) => n.attribs.id)
        .get(),
    ),
  );
  $("a[href],link[href],img[src],script[src],form[action]").each((_, n) =>
    check(n.attribs.href || n.attribs.src || n.attribs.action, file),
  );
  if ($("[name=robots]").length) continue;
  assert.equal($("h1").length, 1, file);
  assert.equal($("img:not([alt])").length, 0, file);
  assert(
    !/research_notes|denomination_ids|this pass|For Atlas users|Phase [12] |current_church_ids|identity_verification|inclusion_rationale|\[object Object\]/.test(
      html,
    ),
    file,
  );
  for (const [value, set] of [
    [$("title").text(), titles],
    [$("meta[name=description]").attr("content"), descriptions],
    [$("link[rel=canonical]").attr("href"), canonical],
  ]) {
    assert(value && !set.has(value), file + " " + value);
    set.add(value);
  }
  assert(
    sitemap.includes(
      "<loc>" + $("link[rel=canonical]").attr("href") + "</loc>",
    ),
    file,
  );
  assert($('[property="og:image"]').attr("content"), file);
}
for (const [file, hash] of checks)
  assert(anchors.get(file)?.has(hash), file + "#" + hash);
const records = JSON.parse(read("search.json"));
for (const c of records) {
  check(base + c.path, "index.html");
  if (c.thumb) check(base + c.thumb, "index.html");
}
const manifest = JSON.parse(fs.readFileSync("data/manifest.json"));
assert.equal(records.length, manifest.profiles);
for (const e of JSON.parse(fs.readFileSync("data/search-index.json"))) {
  const c = records.find((item) => item.id === e.id);
  assert.equal("/" + c.path, e.url_path);
  assert.equal(c.classification, e.classification);
  assert.equal(
    !!c.basis.length,
    ["Core", "Associated"].includes(c.classification) ||
      (c.kind === "institutions" && c.classification === "Supporting"),
    c.id,
  );
}
assert(
  read("people/nate-wilson/index.html").includes("/people/nd-wilson/") ||
    read("people/nate-wilson/index.html").includes("/people/n-d-wilson/"),
);
assert.equal(
  [...files].filter(
    (f) => f.startsWith("assets/images/") && /\.(webp|svg)$/.test(f),
  ).length,
  1246,
);
assert(![...files].some((f) => /\.zip$|^data\/|^media-packs\//.test(f)));
console.log(
  "Checked " +
    anchors.size +
    " HTML pages, " +
    titles.size +
    " unique indexed pages, " +
    checks.length +
    " fragments and " +
    records.length +
    " profiles",
);

const churches = JSON.parse(read("churches.json"));
assert(churches.filter((c) => c.point?.exact).length >= 356);
assert.equal(churches.filter((c) => c.point && !c.point.exact).length, 21);
assert.equal(churches.length, manifest.record_counts.churches);
for (const church of churches) {
  const html = read(church.path + "index.html");
  assert.equal(
    html.includes("google.com/maps/dir/"),
    !!church.point?.exact,
    church.path,
  );
  assert.equal(html.includes("data-pin="), !!church.point, church.path);
  if (church.point?.exact)
    assert(
      html.includes(
        encodeURIComponent(church.point.lat + "," + church.point.lng),
      ),
      church.path,
    );
}
console.log("All worship location and direction rules passed");
const focusPeople = records.filter(
  (r) => r.kind === "people" && r.basis.length,
);
const featuredChurches = churches.filter((r) => r.basis.length);
assert(focusPeople.length > 0 && focusPeople.length < 857);
assert(featuredChurches.length > 0 && featuredChurches.length < 382);
assert(
  focusPeople.some(
    (r) =>
      r.id === "person_zachary-garris" &&
      r.basis.some((b) => b.group === "American Reformer"),
  ),
);
assert(
  !focusPeople
    .find((r) => r.id === "person_timon-cline")
    .basis.some((b) => b.group === "American Reformer"),
);
const collaborators = records.filter((r) => r.contacts.length);
assert(collaborators.length > 0);
for (const person of collaborators) {
  assert(!person.basis.length);
  assert(
    person.contacts.every((c) => focusPeople.some((p) => p.path === c.path)),
  );
}
const edges = JSON.parse(fs.readFileSync("data/connections.json", "utf8"));
for (const c of featuredChurches) {
  assert(
    edges.some(
      (e) =>
        e.current_status === "Current" &&
        e.source_ids.length &&
        ((e.target_entity_id === c.id &&
          ["Pastors at", "Elder at"].includes(e.relationship_type) &&
          focusPeople.some((p) => p.id === e.source_entity_id)) ||
          (e.source_entity_id === c.id &&
            [
              "Member church of",
              "Mission church of",
              "Particular church of",
            ].includes(e.relationship_type) &&
            ["org_ohio-valley-mission"].includes(e.target_entity_id))),
    ),
    c.id,
  );
}
assert(
  !featuredChurches.some(
    (c) => c.id === "church_four-rivers-reformed-church-union-mo",
  ),
);
assert(
  !featuredChurches.some(
    (c) => c.id === "church_westminster-presbyterian-church-greenwood-ms",
  ),
);
assert(
  records.find((c) => c.id === "org_stonewall-fellowship").classification ===
    "Core",
);
assert(
  records.find((c) => c.id === "org_touchstone-magazine").classification ===
    "Supporting",
);
console.log(
  "Focused people, churches and separate collaborators",
  focusPeople.length,
  featuredChurches.length,
  collaborators.length,
);
