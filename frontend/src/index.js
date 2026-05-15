import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { NetworkProvider } from "./NetworkContext";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <NetworkProvider>
      <App />
    </NetworkProvider>
  </React.StrictMode>
);