"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Summary } from "@/lib/types";
import { api } from "@/lib/api";
import { todayISO } from "@/lib/dates";

type Toast = { id: number; text: string };

type Ctx = {
  today: string;
  day: string;
  setDay: (d: string) => void;
  revision: number;
  refresh: () => void;
  settings: Record<string, string>;
  saveSetting: (key: string, value: string) => Promise<void>;
  summary: Summary | null;
  toast: (text: string) => void;
  celebrate: () => void;
  confettiKey: number;
};

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const today = useMemo(() => todayISO(), []);
  const [day, setDay] = useState(today);
  const [revision, setRevision] = useState(0);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<Summary | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confettiKey, setConfettiKey] = useState(0);

  const refresh = useCallback(() => setRevision((r) => r + 1), []);

  const toast = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  const celebrate = useCallback(() => {
    setConfettiKey((k) => k + 1);
    window.setTimeout(() => setConfettiKey(0), 1300);
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const [s, sum] = await Promise.all([api.getSettings(), api.summary()]);
        setSettings(s);
        setSummary(sum);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, [revision]);

  const saveSetting = useCallback(async (key: string, value: string) => {
    await api.setSetting(key, value);
    setSettings((s) => ({ ...s, [key]: value }));
  }, []);

  const value: Ctx = {
    today,
    day,
    setDay,
    revision,
    refresh,
    settings,
    saveSetting,
    summary,
    toast,
    celebrate,
    confettiKey,
  };

  return (
    <AppCtx.Provider value={value}>
      {children}
      <div className="toast-wrap">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              className="toast"
              initial={{ opacity: 0, y: 14, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 420, damping: 28 }}
            >
              <span>✨</span>
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </AppCtx.Provider>
  );
}

export function useApp(): Ctx {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
