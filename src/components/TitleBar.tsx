"use client";

import { useEffect, useState } from "react";
import { isTauri } from "@/lib/api";

export function TitleBar() {
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    if (!isTauri()) return;
    let unlisten: (() => void) | undefined;
    import("@tauri-apps/api/window").then(async ({ getCurrentWindow }) => {
      const win = getCurrentWindow();
      setMaximized(await win.isMaximized());
      unlisten = await win.onResized(async () => setMaximized(await win.isMaximized()));
    });
    return () => unlisten?.();
  }, []);

  const act = async (kind: "min" | "max" | "close") => {
    if (!isTauri()) return;
    const { getCurrentWindow } = await import("@tauri-apps/api/window");
    const win = getCurrentWindow();
    if (kind === "min") await win.minimize();
    if (kind === "max") await win.toggleMaximize();
    if (kind === "close") await win.close();
  };

  return (
    <div className="titlebar" data-tauri-drag-region>
      <div data-tauri-drag-region style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span
          data-tauri-drag-region
          style={{
            fontFamily: "var(--font-display)",
            fontWeight: 800,
            fontSize: 12.5,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: "var(--ink-3)",
          }}
        >
          Daylight
        </span>
      </div>
      <div className="titlebar-actions">
        <button className="win-btn" onClick={() => act("min")} aria-label="Minimize" title="Minimize">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M2 6h8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
        <button className="win-btn" onClick={() => act("max")} aria-label="Maximize" title="Maximize">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            {maximized ? (
              <>
                <rect x="1.8" y="3.4" width="6.6" height="6.6" rx="1.6" stroke="currentColor" strokeWidth="1.5" />
                <path d="M4 3.2V2.6A1 1 0 015 1.6h4.4a1 1 0 011 1V7a1 1 0 01-1 1h-.6" stroke="currentColor" strokeWidth="1.5" />
              </>
            ) : (
              <rect x="2" y="2" width="8" height="8" rx="1.8" stroke="currentColor" strokeWidth="1.5" />
            )}
          </svg>
        </button>
        <button className="win-btn close" onClick={() => act("close")} aria-label="Close" title="Close">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M2.6 2.6l6.8 6.8M9.4 2.6l-6.8 6.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
