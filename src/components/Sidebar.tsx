"use client";

import { motion } from "framer-motion";
import type { ViewKey } from "@/lib/types";
import { Flame, Logo, NavIcon, Plant } from "./Illustrations";
import { useApp } from "./store";

const ITEMS: { key: ViewKey; label: string; icon: string }[] = [
  { key: "today", label: "Today", icon: "today" },
  { key: "tasks", label: "Tasks", icon: "tasks" },
  { key: "calendar", label: "Calendar", icon: "calendar" },
  { key: "focus", label: "Focus", icon: "focus" },
  { key: "matrix", label: "Matrix", icon: "matrix" },
];

export function Sidebar({ view, onNavigate }: { view: ViewKey; onNavigate: (v: ViewKey) => void }) {
  const { summary } = useApp();
  const streak = summary?.perfect_streak ?? 0;
  const left = summary ? summary.today_todos_total - summary.today_todos_done : 0;

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">
          <Logo size={42} />
        </div>
        <div className="brand-text">
          <div className="brand-name">Daylight</div>
          <div className="brand-sub">make it count</div>
        </div>
      </div>

      <nav className="nav">
        {ITEMS.map((item) => {
          const active = view === item.key;
          return (
            <button
              key={item.key}
              className={`nav-item${active ? " active" : ""}`}
              onClick={() => onNavigate(item.key)}
            >
              {active && (
                <motion.span
                  layoutId="nav-pill"
                  className="nav-pill"
                  transition={{ type: "spring", stiffness: 460, damping: 34 }}
                />
              )}
              <NavIcon name={item.icon} active={active} />
              <span className="nav-label">{item.label}</span>
              {item.key === "today" && left > 0 && <span className="nav-badge">{left}</span>}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-foot">
        <div className="streak-card">
          <div className="label">Perfect streak</div>
          <div className="value">
            {streak} {streak === 1 ? "day" : "days"}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2, maxWidth: "68%" }}>
            <Flame size={20} />
            <span style={{ fontSize: 11.5, fontWeight: 700, color: "#a8683f", lineHeight: 1.25 }}>
              {streak > 0 ? "Keep the garden alive" : "Finish every todo today"}
            </span>
          </div>
          <div className="streak-art">
            <Plant stage={Math.min(6, streak)} size={72} />
          </div>
        </div>

        <button
          className={`nav-item${view === "settings" ? " active" : ""}`}
          onClick={() => onNavigate("settings")}
        >
          {view === "settings" && (
            <motion.span
              layoutId="nav-pill"
              className="nav-pill"
              transition={{ type: "spring", stiffness: 460, damping: 34 }}
            />
          )}
          <NavIcon name="settings" active={view === "settings"} />
          <span className="nav-label">Settings</span>
        </button>
      </div>
    </aside>
  );
}
