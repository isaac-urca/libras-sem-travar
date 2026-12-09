import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
// @ts-expect-error — plugin local em ESM puro (sem tipos .d.ts próprios)
import { authApiPlugin } from "./server/auth-api.mjs";
// @ts-expect-error — plugin local em ESM puro (sem tipos .d.ts próprios)
import { adminApiPlugin } from "./server/admin-api.mjs";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), authApiPlugin(), adminApiPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: true,
    port: 5173,
  },
});
