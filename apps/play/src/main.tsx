import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { Player } from "./screens/Player";
import "./index.css";

// Three routes and no router library. TV and host load separately,
// so phones only download the player code.
const Tv = lazy(() => import("./screens/Tv"));
const Host = lazy(() => import("./screens/Host"));

const path = window.location.pathname;
const screen = path === "/tv" ? <Tv /> : path === "/host" ? <Host /> : <Player />;

const root = document.getElementById("root");
if (!root) throw new Error("missing #root");

createRoot(root).render(
    <StrictMode>
        <Suspense fallback={null}>{screen}</Suspense>
    </StrictMode>,
);
