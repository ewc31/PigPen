import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PigDemo } from "./PigDemo";
import "./pig-demo.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PigDemo />
  </StrictMode>,
);
