import { fileURLToPath } from "node:url";
import { Eta } from "eta";
import type { Plugin } from "vite";
import { siteConfig } from "./config.ts";
import { CONTENT_DIR, loadContent } from "./content.ts";
import { buildViewModel } from "./view-model.ts";

export const TEMPLATES_DIR = fileURLToPath(new URL("../templates/", import.meta.url));

export function etaPages(): Plugin {
  // Cache off: dev must pick up template edits; build renders each page once anyway.
  const eta = new Eta({ views: TEMPLATES_DIR, cache: false });
  return {
    name: "eta-pages",
    transformIndexHtml: {
      // Eta must run before Vite parses the HTML, or <% %> tags reach Vite's parser.
      order: "pre",
      handler(html) {
        const model = buildViewModel(loadContent(), siteConfig, {
          sha: process.env.VERCEL_GIT_COMMIT_SHA,
          year: new Date().getFullYear(),
        });
        return eta.renderString(html, model);
      },
    },
    configureServer(server) {
      server.watcher.add([TEMPLATES_DIR, CONTENT_DIR]);
      server.watcher.on("change", (file) => {
        if (file.startsWith(TEMPLATES_DIR) || file.startsWith(CONTENT_DIR)) {
          server.hot.send({ type: "full-reload" });
        }
      });
      // Vite's SPA fallback would answer /admin/ with the site's own index.html.
      server.middlewares.use((req, _res, next) => {
        if (req.url === "/admin" || req.url === "/admin/") req.url = "/admin/index.html";
        next();
      });
    },
  };
}
