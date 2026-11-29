import { defineConfig } from "vite";

// Served under /setup/ by the FreeTitan daemon, alongside the Cinema page.
export default defineConfig({
  base: "/setup/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2020",
  },
  // `pnpm dev` talks to a daemon on the TV or this host.
  server: {
    proxy: { "/api": "http://127.0.0.1:8088", "/fonts": "http://127.0.0.1:8088" },
  },
});
