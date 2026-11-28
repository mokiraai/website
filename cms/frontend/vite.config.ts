import react from "@vitejs/plugin-react";
import { reboot } from "@reboot-dev/reboot-react/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), reboot({ webAppPath: "web", apiPath: "api" })],
  // 5174: another project's web app holds Vite's default 5173. The
  // `.rbtrc`'s `dev run:ports --frontend-url` names the same port.
  server: { port: 5174 },
});
