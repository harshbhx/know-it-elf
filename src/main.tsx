import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Fonts (see "Typography" in DESIGN.md). A face only downloads on a screen that uses it.
import "@fontsource-variable/fraunces/soft.css";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/caveat/index.css";
import "@fontsource/jetbrains-mono/500.css";
import "./styles/tokens.css";
import "./styles/app.css";
import { App } from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
