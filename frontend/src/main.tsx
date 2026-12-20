import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles/global.css";
import "./styles/catalog.css";
import "./styles/storefront.css";
const root = document.getElementById("root");
if (!root) throw new Error("Не найден элемент #root");
createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
import "./styles/insights.css";
