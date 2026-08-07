import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // The canonical contract examples live in ../contract, outside this app root.
  server: { fs: { allow: [".", ".."] } },
});
