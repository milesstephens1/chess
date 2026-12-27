import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: "src/online",
  envDir: false,
  publicDir: false,
  plugins: [react()],
  build: { outDir: "../../dist/online", emptyOutDir: true },
});
