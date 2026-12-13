"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { FocusDay, PomodoroStats, TaskWithState } from "@/lib/types";
import { api } from "@/lib/api";
import { addDays, prettyDate, todayISO } from "@/lib/dates";
import { TomatoFocus } from "./Illustrations";
import { Ring, Rise, Stagger } from "./ui";
import { useApp } from "./store";

type Mode = "focus" | "short" | "long";

const MODE_LABEL: Record<Mode, string> = {
  focus: "Focus",
  short: "Short break",
  long: "Long break",
};

function beep(times = 2) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    for (let i = 0; i < times; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = i === 0 ? 660 : 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.28);
      gain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + i * 0.28 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.28 + 0.26);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.28);
      osc.stop(ctx.currentTime + i * 0.28 + 0.3);
    }
    window.setTimeout(() => ctx.close(), 1200);
  } catch {
    /* sound is a bonus */
  }
}

export function FocusView() {
  const { settings, revision, refresh, toast, celebrate, today } = useApp();

  const durations: Record<Mode, number> = {
    focus: Math.max(1, Number(settings.focus_minutes) || 25),
    short: Math.max(1, Number(settings.break_minutes) || 5),
    long: Math.max(1, Number(settings.long_break_minutes) || 15),
  };

  const [mode, setMode] = useState<Mode>("focus");
  const [remaining, setRemaining] = useState(durations.focus * 60);
  const [running, setRunning] = useState(false);
  const [rounds, setRounds] = useState(0);
  const [stats, setStats] = useState<PomodoroStats | null>(null);
  const [week, setWeek] = useState<FocusDay[]>([]);
  const [agenda, setAgenda] = useState<TaskWithState[]>([]);
  const [taskId, setTaskId] = useState<number | null>(null);
  const endRef = useRef<number>(0);
  const completeRef = useRef<() => void>(() => {});

  const total = durations[mode] * 60;
  const progress = 1 - remaining / total;

  const load = useCallback(async () => {
    const [s, w, a] = await Promise.all([
      api.pomodoroStats(),
      api.focusDays(addDays(todayISO(), -6), todayISO()),
      api.agenda(today),
    ]);
    setStats(s);
    setWeek(w);
    setAgenda(a.filter((x) => !x.done));
  }, [today]);

  useEffect(() => {
    load();
  }, [load, revision]);

  useEffect(() => {
    if (!running) setRemaining(durations.focus * 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durations.focus]);

  const switchMode = (m: Mode) => {
    setMode(m);
    setRunning(false);
    setRemaining(durations[m] * 60);
  };

  const finish = async () => {
    setRunning(false);
    const sound = settings.sound !== "off";
    if (mode === "focus") {
      await api.logPomodoro(durations.focus, "focus", taskId);
      if (sound) beep(2);
      setRounds((r) => r + 1);
      const nextRound = rounds + 1;
      toast(`Focus block done. ${nextRound % 4 === 0 ? "Take a long break." : "Take a short break."}`);
      celebrate();
      const nextMode: Mode = nextRound % 4 === 0 ? "long" : "short";
      setMode(nextMode);
      setRemaining(durations[nextMode] * 60);
    } else {
      if (sound) beep(1);
      toast("Break is over. Ready for another focus block?");
      setMode("focus");
      setRemaining(durations.focus * 60);
    }
    refresh();
    load();
  };

  completeRef.current = finish;

  useEffect(() => {
    if (!running) return;
    endRef.current = Date.now() + remaining * 1000;
    const id = window.setInterval(() => {
      const left = Math.round((endRef.current - Date.now()) / 1000);
      if (left <= 0) {
        window.clearInterval(id);
        completeRef.current();
      } else {
        setRemaining(left);
      }
    }, 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const maxWeek = Math.max(30, ...week.map((d) => d.minutes));

  return (
    <>
      <Stagger>
        <Rise className="view-head">
          <div>
            <span className="eyebrow">One thing at a time</span>
            <h1 className="title">Focus</h1>
            <p className="small muted" style={{ margin: "4px 0 0" }}>
              A pomodoro timer with a friendly tomato. {rounds > 0 ? `${rounds} blocks in this sitting.` : ""}
            </p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <span className="pill">{stats?.today_sessions ?? 0} sessions today</span>
            <span className="pill flame">🔥 {stats?.today_minutes ?? 0} min</span>
          </div>
        </Rise>

        <div className="focus-wrap">
          <Rise className="card timer-card">
            <div className="mode-tabs" style={{ marginBottom: 14 }}>
              {(Object.keys(MODE_LABEL) as Mode[]).map((m) => (
                <button key={m} className={mode === m ? "on" : ""} onClick={() => switchMode(m)}>
                  {MODE_LABEL[m]}
                </button>
              ))}
            </div>

            <div className="timer-ring">
              <Ring
                size={320}
                stroke={16}
                value={progress}
                color={mode === "focus" ? "#FF7A59" : "#2EC4B6"}
                track="rgba(43,42,51,0.09)"
              >
                <div style={{ textAlign: "center" }}>
                  <div className="timer-time">{mm}:{ss}</div>
                  <div className="timer-mode">{running ? MODE_LABEL[mode] : "ready"}</div>
                </div>
              </Ring>
              <motion.div
                style={{ position: "absolute", right: -6, bottom: 6 }}
                animate={running ? { scale: [1, 1.04, 1] } : { scale: 1 }}
                transition={{ repeat: running ? Infinity : 0, duration: 2.4 }}
              >
                <TomatoFocus size={96} running={running} />
              </motion.div>
            </div>

            <div className="timer-controls">
              <button
                className="btn primary"
                style={{ minWidth: 132 }}
                onClick={() => setRunning((r) => !r)}
              >
                {running ? "Pause" : remaining === total ? "Start focus" : "Resume"}
              </button>
              <button
                className="btn"
                onClick={() => {
                  setRunning(false);
                  setRemaining(durations[mode] * 60);
                }}
              >
                Reset
              </button>
              <button className="btn ghost" onClick={() => finish()}>
                Skip
              </button>
            </div>

            <div style={{ marginTop: 18, width: "100%", maxWidth: 420 }}>
              <div className="field">
                <label htmlFor="focus-task">Working on</label>
                <select
                  id="focus-task"
                  className="select"
                  value={taskId ?? ""}
                  onChange={(e) => setTaskId(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">No task, just focus</option>
                  {agenda.map((a) => (
                    <option key={a.task.id} value={a.task.id}>
                      {a.task.icon} {a.task.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </Rise>

          <div className="stack">
            <Rise className="grid-3" style={{ gap: 12 }}>
              <div className="stat-tile">
                <div className="n">{stats?.today_minutes ?? 0}</div>
                <div className="l">Minutes today</div>
              </div>
              <div className="stat-tile">
                <div className="n">{stats?.week_minutes ?? 0}</div>
                <div className="l">This week</div>
              </div>
              <div className="stat-tile">
                <div className="n">{stats?.total_sessions ?? 0}</div>
                <div className="l">All sessions</div>
              </div>
            </Rise>

            <Rise className="card pad">
              <div className="spread" style={{ marginBottom: 4 }}>
                <h3 style={{ fontSize: 16 }}>Last 7 days</h3>
                <span className="tiny muted">focus minutes</span>
              </div>
              <div className="bars">
                {week.map((d) => (
                  <div className="bar-col" key={d.date} title={`${prettyDate(d.date)}: ${d.minutes} min`}>
                    <div
                      className="bar-fill"
                      style={{ height: `${Math.max(4, (d.minutes / maxWeek) * 100)}%` }}
                    />
                    <span className="bar-label">{prettyDate(d.date).slice(0, 3)}</span>
                  </div>
                ))}
              </div>
            </Rise>

            <Rise className="card pad">
              <h3 style={{ fontSize: 16, marginBottom: 6 }}>How it works</h3>
              <p className="small muted" style={{ margin: 0 }}>
                Work for {durations.focus} minutes, rest for {durations.short}. After four blocks, take a
                longer break of {durations.long} minutes. Change these lengths in Settings.
              </p>
            </Rise>
          </div>
        </div>
      </Stagger>
    </>
  );
}
