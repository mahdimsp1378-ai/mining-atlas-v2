import { build } from "vite";
import { copyFileSync, cpSync } from "node:fs";
await build({ build: { rollupOptions: { input: "page.html" } } });
copyFileSync("release/page.html", "index.html");
cpSync("release/ui", "ui", { recursive: true });
