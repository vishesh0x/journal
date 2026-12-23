import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { mkdirSync, readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { connect } from "node:net";

// Plain client-side SPA build — no SSR, no Node server plugins.
// The output in dist/ is served by Cloudflare's Worker "assets" binding.
// The entry stylesheet is small; putting it in the HTML removes a render-blocking request.
function inlineCss(): Plugin {
  return {
    name: "inline-entry-css",
    enforce: "post",
    apply: "build",
    generateBundle(_options, bundle) {
      const html = bundle["index.html"];
      if (!html || html.type !== "asset") return;
      let source = String(html.source);
      for (const [name, file] of Object.entries(bundle)) {
        if (file.type !== "asset" || !name.endsWith(".css")) continue;
        const link = new RegExp(`<link[^>]*href="[^"]*${name.split("/").pop()!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*>`);
        if (link.test(source)) {
          source = source.replace(link, () => `<style>${String(file.source).replace(/<\/style/gi, "<\\/style")}</style>`);
          // The file stays in the bundle: lazy route chunks list it as a preload dependency.
        }
      }
      // The theme script must run before first paint; inline it to save a render-blocking request.
      // Inserted byte for byte: the CSP allows it by hash (BOOT_SCRIPT_HASH in worker/middleware/security.ts).
      const boot = readFileSync(path.resolve(__dirname, "public/theme-boot.js"), "utf8");
      source = source.replace('<script src="/theme-boot.js"></script>', () => `<script>${boot}</script>`);
      html.source = source;
    },
  };
}

/** Every Phosphor icon carries six weights. The site draws only "bold" (IconContext in main.tsx), so the rest are left out. */
function boldIconsOnly(): Plugin {
  return {
    name: "bold-icons-only",
    apply: "build",
    transform(code, id) {
      if (!/@phosphor-icons\/react\/dist\/defs\//.test(id)) return null;
      return { code: code.replace(/\n  \[\n    "(?:duotone|fill|light|regular|thin)",[\s\S]*?\n  \],?(?=\n)/g, ""), map: null };
    },
  };
}

/** `npm run dev` needs the Worker for its data. If nothing answers on its port, start it here and stop it again on exit. */
function localWorker(): Plugin {
  return {
    name: "local-worker",
    apply: "serve",
    configureServer(server) {
      if (server.config.server.middlewareMode || !server.config.server.proxy) return;
      const probe = connect(8787, "127.0.0.1");
      probe.on("connect", () => probe.destroy());
      probe.on("error", () => {
        mkdirSync("dist", { recursive: true }); // wrangler refuses to start without its assets folder
        const worker = spawn("npm", ["run", "dev:worker"], { stdio: ["ignore", "inherit", "inherit"], detached: true });
        const stop = () => {
          try {
            process.kill(-worker.pid!);
          } catch {
            // already gone
          }
        };
        process.once("exit", stop);
        for (const signal of ["SIGINT", "SIGTERM"] as const) process.once(signal, () => process.exit());
      });
    },
  };
}

export default defineConfig({
  plugins: [inlineCss(), boldIconsOnly(), localWorker(), react(), tailwindcss()],
  // Licence comments go once to the end of each file instead of before every icon (25 KB of repeats in the entry).
  esbuild: { legalComments: "eof" },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src"), "@shared": path.resolve(__dirname, "./shared") },
  },
  server: {
    port: 5173,
    proxy: {
      // During `vite` dev, forward API calls to `wrangler dev` (run separately).
      // Host is kept as-is (changeOrigin: false) so the worker's same-origin check sees the browser's real origin.
      "/api": { target: "http://127.0.0.1:8787", changeOrigin: false },
      "/rss.xml": { target: "http://127.0.0.1:8787", changeOrigin: false },
      "/sitemap.xml": { target: "http://127.0.0.1:8787", changeOrigin: false },
      "/llms.txt": { target: "http://127.0.0.1:8787", changeOrigin: false },
    },
  },
  build: {
    outDir: "dist",
    // The CSP allows fonts from this origin only, so a small font must stay a file and not become a data: URL.
    assetsInlineLimit: (file) => (file.endsWith(".woff2") ? false : undefined),
    // The biggest chunks are Mermaid layout and diagram modules, fetched only when a post contains a diagram.
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        // Keep the entry chunk small: framework, data layer and the markdown stack load as separate, cacheable files.
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom)\//.test(id)) return "react";
          if (id.includes("@tanstack")) return "query";
          if (id.includes("node_modules/animejs")) return "motion";
          if (/node_modules\/(unified|remark|rehype|mdast|hast|micromark|unist|vfile|bail|trough|devlop|property-information|space-separated-tokens|comma-separated-tokens|decode-named-character-reference|character-entities|html-void-elements|zwitch|ccount|longest-streak|markdown-table|github-slugger|remark-breaks|mdast-util-newline-to-break|mdast-util-find-and-replace|escape-string-regexp|hast-util|mdast-util|micromark-util|unist-util|trim-lines|estree-util|is-plain-obj|extend|parse-entities|stringify-entities|ungap)/.test(id)) return "markdown";
          return undefined;
        },
      },
    },
  },
});
