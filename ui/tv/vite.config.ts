import { defineConfig } from "vite";

// The catalog-driven FreeTitan Home, built into the dashboard root at /.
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
