import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/dm-sans/index.css";
import "./styles.css";
import App from "./App";
import { Recovery } from "./Recovery";

const root = document.getElementById("root");
// GitHub Pages cannot set a frame-ancestors response header. Stop before
// mounting any interactive UI or reading this device’s workspace in a frame.
const embedded = window.self !== window.top;
if (root && embedded) {
  root.textContent = "Open Overlap in its own tab to use your private workspace.";
} else if (root) {
  createRoot(root).render(
    <StrictMode>
      <Recovery>
        <App />
      </Recovery>
    </StrictMode>,
  );
}

// A local HTML file and the development server should never install a worker.
if (
  !embedded &&
  import.meta.env.PROD &&
  window.isSecureContext &&
  document.querySelector('link[rel="manifest"]') &&
  ["https:", "http:"].includes(window.location.protocol) &&
  "serviceWorker" in navigator
) {
  void navigator.serviceWorker
    .register("./sw.js", { scope: "./", updateViaCache: "none" })
    .catch(() => {
      // In private or managed browsers the hosted app can still run online.
      console.warn("Offline startup is unavailable in this browser.");
    });
}
