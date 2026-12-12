import React, { useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.jsx";
import "./styles.css";
import "./interactions.css";
import "./visual-refinements.css";
import "./brand-refinements.css";
import "./navigation-refinements.css";
import "./services-expanded.css";
import "./about-refinements.css";
import "./section-system.css";
import "./typography-system.css";
import "./hero-reference.css";
import "./selected-brand.css";

// The build puts a static copy of the page inside #root for search engines and
// AI crawlers. It stays hidden while scripts are on (see index.html) and is
// replaced here; the page is shown again in the same frame the app appears.
function Boot({ children }) {
  useLayoutEffect(() => { document.documentElement.classList.remove("js-boot"); }, []);
  return children;
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Boot><App /></Boot>
  </React.StrictMode>,
);
