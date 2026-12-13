"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { ViewKey } from "@/lib/types";
import { Sidebar } from "@/components/Sidebar";
import { TitleBar } from "@/components/TitleBar";
import { TodayView } from "@/components/TodayView";
import { TasksView } from "@/components/TasksView";
import { CalendarView } from "@/components/CalendarView";
import { FocusView } from "@/components/FocusView";
import { MatrixView } from "@/components/MatrixView";
import { SettingsView } from "@/components/SettingsView";
import { Confetti } from "@/components/Illustrations";
import { useApp } from "@/components/store";

export default function Home() {
  const [view, setView] = useState<ViewKey>("today");
  const { confettiKey } = useApp();

  // Deep link: /?view=tasks opens the tasks tab.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("view");
    if (wanted && ["today", "tasks", "calendar", "focus", "matrix", "settings"].includes(wanted)) {
      setView(wanted as ViewKey);
    }
  }, []);

  return (
    <div className="app">
      <TitleBar />
      <div className="shell">
        <Sidebar view={view} onNavigate={setView} />
        <main className="content">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="view"
            >
              {view === "today" && <TodayView onNavigate={setView} />}
              {view === "tasks" && <TasksView />}
              {view === "calendar" && <CalendarView onNavigate={setView} />}
              {view === "focus" && <FocusView />}
              {view === "matrix" && <MatrixView />}
              {view === "settings" && <SettingsView />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <Confetti show={confettiKey > 0} />
    </div>
  );
}
