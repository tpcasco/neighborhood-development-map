import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

/**
 * Reads area.config.json and fills the %TOKENS% in index.html, then writes manifest.webmanifest.
 * Absolute share-preview URLs use siteUrl, or Vercel's production URL when deployed there.
 */
function areaConfig(): Plugin {
  const load = () => JSON.parse(readFileSync(new URL("./area.config.json", import.meta.url), "utf8"));
  const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);
  const siteUrl = (c: { siteUrl?: string }) => {
    const raw = c.siteUrl || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
    return raw ? raw.replace(/\/+$/, "") + "/" : "";
  };
  const manifest = () => {
    const c = load();
    return JSON.stringify(
      {
        name: c.appName,
        short_name: c.shortName,
        description: c.description,
        start_url: "./",
        display: "standalone",
        background_color: "#06101c",
        theme_color: "#06101c",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
      null,
      2,
    );
  };
  return {
    name: "area-config",
    transformIndexHtml(html) {
      const c = load();
      const url = siteUrl(c);
      const img = c.og?.image ? (/^https?:/.test(c.og.image) ? c.og.image : url + c.og.image.replace(/^\.?\//, "")) : "";
      const tokens: Record<string, string> = {
        APP_NAME: c.appName,
        SHORT_NAME: c.shortName,
        AREA_NAME: c.areaName,
        TAGLINE: c.tagline,
        DESCRIPTION: c.description,
        OG_TITLE: c.og?.title || c.appName,
        OG_DESCRIPTION: c.og?.description || c.description,
        OG_IMAGE: img,
        OG_IMAGE_ALT: c.og?.imageAlt || "",
        SITE_URL: url,
      };
      let out = html.replace(/%([A-Z_]+)%/g, (m, k: string) => (k in tokens ? esc(tokens[k]) : m));
      if (!url) out = out.replace(/\s*<meta property="og:url" content="" \/>/, "");
      if (!img) out = out.replace(/\s*<meta (property|name)="(og|twitter):image[^>]*>/g, "");
      return out;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url && req.url.split("?")[0].endsWith("/manifest.webmanifest")) {
          res.setHeader("Content-Type", "application/manifest+json");
          res.end(manifest());
          return;
        }
        next();
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "manifest.webmanifest", source: manifest() });
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [areaConfig()],
  server: { host: "127.0.0.1", port: 5173 },
  preview: { host: "127.0.0.1", port: 4173 },
  build: {
    target: "es2022",
    cssCodeSplit: false,
    sourcemap: false,
    chunkSizeWarningLimit: 1300,
  },
});
