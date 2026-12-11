import { defineConfig } from "vite";

export default defineConfig({
  base: "/tog/",
  publicDir: false,
  build: {
    outDir: "dist",
    emptyOutDir: true,
    minify: "oxc",
    cssMinify: true,
  },
});
