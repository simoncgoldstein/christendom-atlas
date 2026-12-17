import { focused, networks, review, areas, classification } from "./focus";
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
  c.end_date ? "Historical" : c.current_status || "Unknown";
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
const edgeById = new Map(connections.map((c) => [c.connection_id, c]));
const networkNames = new Map(networks.map((n) => [n.anchor, n.name]));
// Only an editor can select a relationship. An officer link follows at most
// one further reviewed edge and never implies a corporate commitment.
function groupsFor(id: string, officers = true): string[] {
  const own = networkNames.get(id);
  const selected = (review(id)?.links || []).flatMap((key) => {
    const c = edgeById.get(key);
    if (!c || status(c) !== "Current") return [];
    if (c.source_entity_id === id)
      return networkNames.get(c.target_entity_id) || [];
    if (officers && id.startsWith("church_") && focused(c.source_entity_id))
      return groupsFor(c.source_entity_id, false);
    return [];
  });
  return unique([own || "", ...selected]);
}
export function reasons(id: string): Basis[] {
  if (!focused(id)) return [];
  const entry = review(id)!;
  const result: Basis[] = [
    { text: entry.rationale, path: "methodology/#focus" },
  ];
  for (const group of groupsFor(id)) {
    const n = networks.find((n) => n.name === group)!;
    result.push({ text: group, group, path: find(n.anchor)!.path });
  }
  return result;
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
    unique(current.filter((o) => o.kind === key).map((o) => o.name));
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
              ...current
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
  if (kind !== "denominations") {
    facets.network = groupsFor(id);
    facets.pillar = review(id)?.pillars;
    facets.region = areas(id);
    facets.classification = classification(id);
  }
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
    search.get(id)?.search_text,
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
    classification: classification(id),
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
  networks: "Networks & regions",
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
