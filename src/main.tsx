import React from "react";
import ReactDOM from "react-dom/client";
import { MotionConfig } from "motion/react";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/ibm-plex-mono/latin-600.css";
import App from "./App";
import { StoreProvider } from "./store";
import { ConfirmProvider } from "./confirm";
import { PaletteProvider } from "./palette-context";
import "./styles.css";
import "./layout.css";
import "./glass.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <ConfirmProvider>
          <PaletteProvider>
            <App />
          </PaletteProvider>
        </ConfirmProvider>
      </StoreProvider>
    </MotionConfig>
  </React.StrictMode>,
);
