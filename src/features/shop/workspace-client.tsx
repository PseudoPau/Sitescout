"use client";
import { useSyncExternalStore } from "react";
import { MapWorkspace } from "./components/MapWorkspace";
import { EMPTY_WORKSPACE } from "./lib/workspace";

const subscribe = (listener: () => void) => {
  window.addEventListener("resize", listener);
  return () => window.removeEventListener("resize", listener);
};
const mobileSnapshot = () => window.innerWidth <= 760;
const serverSnapshot = () => false;
export default function WorkspaceClient() {
  const mobile = useSyncExternalStore(
    subscribe,
    mobileSnapshot,
    serverSnapshot,
  );
  return (
    <div className="h-dvh w-full overflow-hidden">
      <MapWorkspace
        initialWorkspace={EMPTY_WORKSPACE}
        isMobileViewport={mobile}
      />
    </div>
  );
}
