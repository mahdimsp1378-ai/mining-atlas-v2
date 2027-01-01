import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: {
    assetsInlineLimit: 100000,
    copyPublicDir: false,
    assetsDir: "ui",
    outDir: "release",
  },
});
