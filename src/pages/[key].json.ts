import { labels, all, card } from "../catalog";
export function getStaticPaths() {
  return [...Object.keys(labels), "search"].map((key) => ({ params: { key } }));
}
export function GET({ params }: { params: { key: string } }) {
  const items = all
    .filter((e) => params.key === "search" || e.kind === params.key)
    .map(card);
  return Response.json(
    params.key === "search"
      ? items.map(({ filters, point, ...rest }) => ({
          ...rest,
          filters: {
            network: filters.network || [],
            pillar: filters.pillar || [],
            region: filters.region || [],
            classification: filters.classification || [],
          },
        }))
      : items,
  );
}
