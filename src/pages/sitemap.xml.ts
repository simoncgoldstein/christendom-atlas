import { pages, all, url } from "../catalog";
export function GET({ site }: { site: URL }) {
  const links = [
    "",
    ...Object.keys(pages).map((k) => k + "/"),
    ...all.map((e) => e.path),
  ];
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      links
        .map((p) => "<url><loc>" + new URL(url(p), site).href + "</loc></url>")
        .join("") +
      "</urlset>",
  );
}
