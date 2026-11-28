import "./tokens.css";
import "./styles.css";

import { RebootClientProvider } from "@reboot-dev/reboot-react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";

// The web app is served at the backend's own origin, in development
// (`rbt dev run --web-app`) and built alike, so the client uses the
// page's origin. `VITE_REBOOT_URL` is only for a deploy on another
// origin (`web/.env.production`).
const REBOOT_URL =
  (import.meta.env.VITE_REBOOT_URL as string | undefined) ?? window.location.origin;

createRoot(document.getElementById("root")!).render(
  <RebootClientProvider url={REBOOT_URL}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </RebootClientProvider>,
);
