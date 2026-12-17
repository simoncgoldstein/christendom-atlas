import reviews from "../data/editorial.json";
import networks from "../data/networks.json";
import ecosystems from "../data/ecosystems.json";
export { networks, ecosystems };
const decisions = new Map(reviews.map((d) => [d.entity_id, d]));
export const review = (id: string) => decisions.get(id);
export const classification = (id: string) =>
  review(id)?.classification ?? "Extended";
export const focused = (id: string) =>
  ["Core", "Associated"].includes(classification(id)) ||
  (id.startsWith("org_") && classification(id) === "Supporting");
export const areas = (id: string) =>
  ecosystems
    .filter((a) => (a.entity_ids as string[]).includes(id))
    .map((a) => a.metro);
