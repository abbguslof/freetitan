import { defineConfig } from "vite";

// The catalog-driven Cinema v2 preview, served under /tv/ by the daemon.
export default defineConfig({
  base: "/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    assetsDir: "static",
    target: "es2020",
  },
  server: {
    proxy: { "/api": "http://127.0.0.1:8088", "/fonts": "http://127.0.0.1:8088" },
  },
});
