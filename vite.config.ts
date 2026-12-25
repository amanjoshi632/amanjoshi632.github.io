import { defineConfig } from "vite";
import { etaPages } from "./lib/eta-plugin.ts";

export default defineConfig({
  plugins: [etaPages()],
  build: {
    rolldownOptions: {
      input: { main: "index.html", notFound: "404.html" },
    },
  },
});
