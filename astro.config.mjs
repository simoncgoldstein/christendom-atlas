import { defineConfig } from "astro/config";
export default defineConfig({
  site: process.env.SITE_URL || "https://simoncgoldstein.github.io",
  base: process.env.BASE_PATH || "/christendom-atlas/",
  trailingSlash: "always",
  output: "static",
  build: { format: "directory" },
});
