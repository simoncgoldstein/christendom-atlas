import { institutionsInFocus, peopleInFocus } from "./focus";
import churches from "../data/churches.json";
import people from "../data/people.json";
import institutions from "../data/organizations.json";
import denominations from "../data/denominations.json";
import publications from "../data/publications.json";
import connections from "../data/connections.json";
import images from "../data/images.json";
import sources from "../data/sources.json";
import aliases from "../data/id-aliases.json";
import index from "../data/search-index.json";
export { images, churches, connections };
export const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
export const url = (path = "") => base + path.replace(/^\//, "");
export const labels: Record<string, string> = {
  churches: "Churches",
  people: "People",
  institutions: "Institutions",
  denominations: "Denominations",
  publications: "Publications",
};
export const groups: Record<string, Record<string, any>[]> = {
  churches,
  people,
  institutions,
  denominations,
  publications,
};
export const unique = <T>(a: T[]) => [...new Set(a.filter(Boolean))];
export const join = (...a: any[]) => a.filter(Boolean).join(", ");
export const unknown = "Not documented";
export const clean = (s: string) =>
  s
    .replaceAll(
      "; congregational evidence in research_notes where documented",
      "",
    )
    .replace(/[^.]*research_notes[^.]*/gi, "");
export const known = (v: any) =>
  v && !/^(unknown|not documented|n\/a)$/i.test(v) ? v : "";
export const safe = (s: string) =>
  /^https?:\/\//i.test(s || "") ? s : undefined;
const media = new Map(images.map((i) => [i.entity_id, i]));
export const refs = new Map(sources.map((s) => [s.source_id, s]));
const search = new Map(index.map((i) => [i.id, i]));
export type Entity = {
  id: string;
  kind: string;
  path: string;
  name: string;
  d: Record<string, any>;
  image?: (typeof images)[number];
  edges: typeof connections;
  summary: string;
};
export const all: Entity[] = Object.entries(groups).flatMap(([kind, items]) =>
  items.map((d) => {
    const id =
      d.church_id ||
      d.person_id ||
      d.organization_id ||
      d.publication_id ||
      d.denomination_id;
    const name =
      d.church_name ||
      d.full_name ||
      d.organization_name ||
      d.title ||
      d.denomination_name;
    return {
      id,
      kind,
      name,
      path: kind + "/" + d.slug + "/",
      d,
      image: media.get(id),
      edges: connections.filter(
        (c) => c.source_entity_id === id || c.target_entity_id === id,
      ),
      summary:
        d.short_description ||
        join(d.abbreviation, d.theological_tradition, d.governing_structure) ||
        d.publication_type,
    };
  }),
);
export const byId = new Map(all.map((e) => [e.id, e]));
export const find = (id: string) => byId.get(id);
export const other = (e: Entity, c: (typeof connections)[number]) =>
  find(c.source_entity_id === e.id ? c.target_entity_id : c.source_entity_id);
export const status = (c: (typeof connections)[number]) =>
  c.connection_id ===
  "conn_person-timon-cline-other-documented-relationship-org-american-reformer"
    ? "Historical"
    : c.connection_id ===
        "conn_person-toby-sumpter-elder-at-church-christ-church-moscow-id"
      ? "Unknown"
      : c.connection_id ===
          "conn_zachary-groff-editor-of-the-confessional-presbyterian"
        ? "Historical"
        : c.relationship_type === "Former pastor at" || c.end_date
          ? "Historical"
          : c.current_status || "Unknown";
export const places = (e: Entity) =>
  join(e.d.city, e.d.state, e.d.country) || e.d.location || "";
export function point(d: Entity["d"]) {
  if (
    d.location_status === "location_unavailable" ||
    !Number.isFinite(d.latitude) ||
    !Number.isFinite(d.longitude)
  )
    return;
  const exact =
    d.geocoding_precision === "street_level" &&
    d.location_type === "worship_venue" &&
    !!d.public_church_address;
  if (!exact && d.geocoding_precision === "street_level") return;
  return { lat: d.latitude as number, lng: d.longitude as number, exact };
}
export const ministry = [
  "family_discipleship",
  "mens_discipleship",
  "evangelism",
  "christian_education",
  "publicly_documented_young_adult_ministry",
  "community_and_institutional_activity",
];
export const human = (k: string) =>
  k
    .replaceAll("_", " ")
    .replace(/^./, (c) => c.toUpperCase())
    .replace("Publicly documented ", "")
    .replace("Mens ", "Men’s ")
    .replace("Lord day services", "Lord’s Day services");
export const leaders = (e: Entity) =>
  unique(
    e.edges
      .filter(
        (c) =>
          status(c) === "Current" &&
          ["Pastors at", "Elder at"].includes(c.relationship_type) &&
          c.target_entity_id === e.id,
      )
      .map(
        (c) =>
          find(c.source_entity_id)!.name +
          (c.source_entity_id === "person_george-grant" ? " (emeritus)" : ""),
      ),
  );
type Basis = { text: string; path: string; group?: string };
const focusIndex = new Map<string, Basis[]>();
export const reasons = (id: string) => focusIndex.get(id) || [];
function include(id: string, entry: Basis) {
  if (!find(id)) throw Error("Unknown focus ID " + id);
  const rows = reasons(id);
  if (!rows.some((r) => r.text === entry.text))
    focusIndex.set(id, [...rows, entry]);
}
for (const id of institutionsInFocus) {
  const institution = find(id)!;
  include(id, { text: "Selected institution", path: "methodology/#focus" });
  for (const edge of institution.edges) {
    if (
      edge.target_entity_id !== id ||
      edge.source_entity_type !== "person" ||
      status(edge) !== "Current" ||
      !edge.source_ids.length
    )
      continue;
    let role = edge.relationship_type;
    if (
      role === "Other documented relationship" &&
      institution.d.leadership_ids?.includes(edge.source_entity_id)
    )
      role = "Leadership";
    if (
      ![
        "Leadership",
        "Fellow at",
        "Author for",
        "Editor of",
        "Board member of",
        "Published by",
      ].includes(role)
    )
      continue;
    include(edge.source_entity_id, {
      text: role + " · " + institution.name,
      path: institution.path,
      group: institution.name,
    });
  }
}
for (const id of peopleInFocus)
  if (!reasons(id).length)
    include(id, {
      text: "Selected churchman or writer",
      path: "methodology/#focus",
    });
// Exactly one further step to a church with a current, sourced office.
for (const edge of connections) {
  const person = find(edge.source_entity_id);
  if (
    !person ||
    person.kind !== "people" ||
    !reasons(person.id).length ||
    edge.target_entity_type !== "church" ||
    status(edge) !== "Current" ||
    !edge.source_ids.length ||
    !["Pastors at", "Elder at"].includes(edge.relationship_type) ||
    person.id === "person_george-grant"
  )
    continue;
  const office = edge.relationship_type === "Pastors at" ? "Pastor" : "Elder";
  for (const basis of reasons(person.id))
    include(edge.target_entity_id, {
      text:
        office + " · " + person.name + (basis.group ? " · " + basis.group : ""),
      path: person.path,
      group: basis.group,
    });
}
export function collaborators(e: Entity): Basis[] {
  if (e.kind !== "people" || reasons(e.id).length) return [];
  return e.edges.flatMap((c) => {
    const contact = other(e, c);
    if (
      !contact ||
      contact.kind !== "people" ||
      !reasons(contact.id).length ||
      status(c) !== "Current" ||
      !c.source_ids.length ||
      !["Ministry collaborator", "Coauthor with"].includes(c.relationship_type)
    )
      return [];
    return [
      {
        text:
          (c.relationship_type === "Coauthor with"
            ? "Coauthor"
            : "Ministry connection") +
          " · " +
          contact.name,
        path: contact.path,
      },
    ];
  });
}
export function card(e: Entity) {
  const { id, name, path, kind, d, image, summary } = e;
  const den = find(d.denomination_id);
  const related = e.edges
    .map((c) => other(e, c))
    .filter((o): o is Entity => !!o);
  const current = e.edges
    .filter((c) => status(c) === "Current")
    .map((c) => other(e, c))
    .filter((o): o is Entity => !!o);
  const linked = (key: string) =>
    unique(related.filter((o) => o.kind === key).map((o) => o.name));
  const geo = current.filter((o) => o.kind === "churches").map((o) => o.d);
  const denoms: Entity[] = (d.denomination_ids || []).map(find).filter(Boolean);
  const location =
    places(e) || unique(geo.map((g) => join(g.city, g.state))).join(" · ");
  const leadership = kind === "churches" ? leaders(e) : [];
  const facets: Record<string, any> =
    kind === "churches"
      ? {
          country: d.country,
          state: d.state,
          city: d.city,
          metro: d.metropolitan_area,
          denomination: den?.name,
          confession: d.confession_of_faith,
          baptism: d.baptismal_practice,
          communion:
            !d.public_caveats?.paedocommunion_position &&
            d.communion_admission_practice,
          paedocommunion:
            !d.public_caveats?.paedocommunion_position &&
            known(d.paedocommunion_position),
          worship: d.worship_practices,
          ministry: ministry.filter((k) => known(d[k])).map(human),
          institution: linked("institutions"),
          status: d.church_status,
          research: d.research_status,
        }
      : kind === "people"
        ? {
            role: d.public_roles,
            denomination: denoms.map((o) => o.name),
            // Keep old name-only URLs working. New choices identify the congregation by locality.
            church: [
              ...linked("churches"),
              ...related
                .filter((o) => o.kind === "churches")
                .map((o) => o.name + " · " + places(o)),
            ],
            institution: linked("institutions"),
            state: geo.map((g) => g.state),
            city: geo.map((g) => g.city),
          }
        : kind === "institutions"
          ? { type: d.organization_type, location: d.location }
          : kind === "denominations"
            ? { tradition: d.theological_tradition }
            : { type: d.publication_type };
  const basis = reasons(id);
  if (kind === "people" || kind === "churches")
    facets.network = basis.map((r) => r.group);
  const filters: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(facets))
    filters[k] = unique(
      [v]
        .flat()
        .filter(known)
        .map((v) => clean(String(v))),
    );
  const meta = [
    location,
    den?.d.abbreviation ||
      den?.name ||
      d.organization_type ||
      d.abbreviation ||
      d.publication_type,
  ]
    .filter(Boolean)
    .join(" · ");
  const terms = [
    search.get(id)?.name,
    d.alternative_names,
    den?.d.abbreviation,
    denoms.map((o) => o.d.abbreviation),
    leadership,
    d.postal_code,
    d.county,
    related.map((o) => o.name),
    Object.values(filters),
  ]
    .flat(3)
    .filter(Boolean)
    .join(" ");
  return {
    id,
    name,
    kind,
    path,
    summary,
    meta,
    leadership,
    basis,
    contacts: collaborators(e),
    terms,
    filters,
    point: point(d),
    thumb: image?.thumbnail_asset_path,
    alt: image?.alt_text,
  };
}
export type Card = ReturnType<typeof card>;
export const redirects = Object.entries(aliases.aliases).flatMap(
  ([old, id]) => {
    const target = find(id);
    if (!target) return [];
    const path = target.kind + "/" + old.slice(old.indexOf("_") + 1) + "/";
    return all.some((e) => e.path === path) ? [] : [{ path, target }];
  },
);
export const pages: Record<string, string> = {
  ...labels,
  map: "Church map",
  search: "Search the Atlas",
  about: "About Christendom Atlas",
  methodology: "Research methodology",
  corrections: "Corrections & image requests",
  submit: "Suggest a listing",
  changelog: "Release history",
  privacy: "Privacy",
  credits: "Image credits",
};
