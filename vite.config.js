import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// "npm run build:single" puts all code and styles inside index.html, so the page
// also works when opened straight from a folder.
const singleFile = {
  name: "single-file",
  enforce: "post",
  generateBundle(_, bundle) {
    const html = bundle["index.html"];
    for (const [name, f] of Object.entries(bundle)) {
      const file = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (name.endsWith(".js")) {
        html.source = html.source.replace(new RegExp(`\\s*<script[^>]*${file}[^>]*></script>`), "").replace("</body>", () => `<script type="module">${f.code.replaceAll("__VITE_PRELOAD__", "void 0").replace(/<\/script/g, "<\\/script")}</script>\n  </body>`);
        delete bundle[name];
      } else if (name.endsWith(".css")) {
        html.source = html.source.replace(new RegExp(`<link[^>]*${file}[^>]*>`), () => `<style>${f.source}</style>`);
        delete bundle[name];
      }
    }
  },
};

// base "./" lets the built site work from any folder or hosting path
export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === "single" && singleFile],
  base: "./",
  server: { watch: { ignored: ["**/ready-to-upload/**", "**/dist/**"] } }, // built files
  build: {
    chunkSizeWarningLimit: 700, // the 3D engine is one lazy-loaded chunk
    ...(mode === "single" && { modulePreload: false, assetsInlineLimit: 8e6, rollupOptions: { output: { inlineDynamicImports: true } } }),
  },
}));
