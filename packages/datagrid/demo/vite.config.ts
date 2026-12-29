import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** Preloads the hashed Inter Latin variable font emitted by Vite to reduce FOIT/CLS. */
function preloadInterLatinPlugin(base: string): Plugin {
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  return {
    name: "preload-inter-latin",
    enforce: "post",
    transformIndexHtml(html, ctx) {
      const bundle = ctx.bundle;
      if (!bundle) return html;
      const fontAsset = Object.keys(bundle).find(
        (key) => key.includes("inter-latin-wght-normal") && key.endsWith(".woff2"),
      );
      if (!fontAsset) return html;
      return [
        {
          tag: "link",
          attrs: {
            rel: "preload",
            as: "font",
            type: "font/woff2",
            crossorigin: "",
            href: `${normalizedBase}${fontAsset}`,
          },
          injectTo: "head",
        },
      ];
    },
  };
}

const base = process.env.BASE_PATH ?? "/";

export default defineConfig({
  // Set by the GitHub Pages deploy workflow so this builds for
  // https://bmsuisse.github.io/bmsui/demo/datagrid/ instead of the site root.
  base,
  plugins: [react(), tailwindcss(), preloadInterLatinPlugin(base)],
  resolve: {
    alias: {
      // Points straight at source (no build step needed for local dev / the
      // Playwright suite) — this is what makes `import { DataGrid } from
      // "@bmsuisse/datagrid"` in App.tsx below resolve, exactly like a real
      // consumer app would write it against the published package.
      "@bmsuisse/datagrid": fileURLToPath(new URL("../src/index.ts", import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/react-dom") || id.includes("node_modules/react/") || id.includes("node_modules/scheduler")) {
            return "react-vendor";
          }
          if (id.includes("node_modules/@base-ui/") || id.includes("node_modules/@floating-ui/")) {
            return "base-ui";
          }
          if (id.includes("node_modules/@tanstack/")) {
            return "tanstack";
          }
          if (id.includes("node_modules/date-fns") || id.includes("node_modules/react-day-picker")) {
            return "date-vendor";
          }
          if (id.includes("node_modules/tailwind-merge") || id.includes("node_modules/clsx") || id.includes("node_modules/class-variance-authority")) {
            return "styles-vendor";
          }
          return undefined;
        },
      },
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: {
      // The FastAPI harness in e2e/server (see main.py) — POST /api/sql/...
      // and /api/meili/... both proxy straight through.
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
});
