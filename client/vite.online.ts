import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";

export default defineConfig({
  root: "src/online",
  envDir: false,
  publicDir: false,
  plugins: [react(), {
    name: "tempo-font-licenses",
    generateBundle() {
      const fonts = ["@fontsource/press-start-2p", "@fontsource-variable/space-grotesk"];
      const source = fonts.map(font => readFileSync(`node_modules/${font}/LICENSE`, "utf8")).join("\n\n");
      this.emitFile({ type: "asset", fileName: "font-licenses.txt", source });
    },
  }],
  build: { outDir: "../../dist/online", emptyOutDir: true },
});
