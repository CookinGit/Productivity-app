"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { DayProgress, TaskWithState, Todo, ViewKey } from "@/lib/types";
import { api } from "@/lib/api";
import { addDays, greeting, longDate, prettyDate, timeLabel, todayISO } from "@/lib/dates";
import { Flame, HillScene, Plant, SunMascot } from "./Illustrations";
import { TaskForm } from "./TaskForm";
import { Ring, Rise, Stagger } from "./ui";
import { useApp } from "./store";

export function TodayView({ onNavigate }: { onNavigate: (v: ViewKey) => void }) {
  const { day, revision, refresh, summary, toast, celebrate, confettiKey, settings } = useApp();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [agenda, setAgenda] = useState<TaskWithState[]>([]);
  const [text, setText] = useState("");
  const [history, setHistory] = useState<DayProgress[]>([]);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    const [t, a, h] = await Promise.all([
      api.listTodos(day),
      api.agenda(day),
      api.perfectDays(addDays(day, -20), day),
    ]);
    setTodos(t);
    setAgenda(a);
    setHistory(h);
  }, [day]);

  useEffect(() => {
    load();
  }, [load, revision]);

  const doneTodos = todos.filter((t) => t.done).length;
  const pct = todos.length ? doneTodos / todos.length : 0;
  const allDone = todos.length > 0 && doneTodos === todos.length;
  const tasksDone = agenda.filter((a) => a.done).length;

  const mood = allDone ? "proud" : doneTodos > 0 ? "cheer" : "happy";
  const streak = summary?.perfect_streak ?? 0;

  const addTodo = async () => {
    if (!text.trim()) return;
    await api.addTodo(day, text);
    setText("");
    await load();
    refresh();
  };

  const toggleTodo = async (todo: Todo) => {
    await api.toggleTodo(todo.id);
    const next = todos.map((t) => (t.id === todo.id ? { ...t, done: !t.done } : t));
    setTodos(next);
    const nowDone = next.filter((t) => t.done).length;
    if (next.length > 0 && nowDone === next.length) {
      celebrate();
      toast("Perfect day. All todos done!");
    }
    refresh();
  };

  const removeTodo = async (id: number) => {
    await api.deleteTodo(id);
    setTodos((t) => t.filter((x) => x.id !== id));
    refresh();
  };

  const toggleTask = async (item: TaskWithState) => {
    const done = await api.toggleTask(item.task.id, day);
    setAgenda((list) =>
      list.map((x) =>
        x.task.id === item.task.id
          ? { ...x, done, streak: done ? x.streak + 1 : Math.max(0, x.streak - 1) }
          : x,
      ),
    );
    if (done) celebrate();
    refresh();
  };

  const focusMinutes = useMemo(() => {
    const block = Math.max(1, Number(settings.focus_minutes) || 25);
    return agenda.reduce((n, a) => (a.done ? n : n + block), 0);
  }, [agenda, settings.focus_minutes]);

  return (
    <>
      <Stagger>
        <Rise className="hero">
          <HillScene />
          <div className="hero-copy">
            <span className="eyebrow" style={{ color: "#4d7d78" }}>
              {longDate(todayISO())}
            </span>
            <h1>
              {greeting()},{" "}
              <span style={{ whiteSpace: "nowrap" }}>
                {allDone ? "garden keeper" : "let’s grow"} <span style={{ fontSize: 30 }}>🌤️</span>
              </span>
            </h1>
            <p className="sub">
              {todos.length === 0
                ? "A fresh page. Write one small thing you want to finish today."
                : allDone
                  ? "Every todo is done. That is a perfect day, keep the streak warm."
                  : `${todos.length - doneTodos} ${todos.length - doneTodos === 1 ? "todo" : "todos"} left and ${agenda.length - tasksDone} repeating tasks to go.`}
            </p>
            <div className="hero-stats">
              <div className="mini-stat">
                <div className="n">
                  {streak}
                  <span style={{ fontSize: 12, marginLeft: 3 }}>🔥</span>
                </div>
                <div className="l">Perfect streak</div>
              </div>
              <div className="mini-stat">
                <div className="n">
                  {tasksDone}/{agenda.length}
                </div>
                <div className="l">Routines</div>
              </div>
              <div className="mini-stat">
                <div className="n">{summary?.longest_task_streak ?? 0}</div>
                <div className="l">Best task streak</div>
              </div>
            </div>
          </div>
          <div className="hero-right">
            <SunMascot size={92} mood={mood as "happy" | "proud" | "cheer"} />
            <Ring
              size={116}
              stroke={12}
              value={pct}
              color={allDone ? "#1E9E8F" : "#FF7A59"}
              track="rgba(255,255,255,0.9)"
            >
              <div className="ring-label">
                <div className="big" style={{ fontSize: 23 }}>
                  {doneTodos}/{todos.length || 0}
                </div>
                <div className="cap">todos</div>
              </div>
            </Ring>
          </div>
        </Rise>

        <div className="grid-2" style={{ marginTop: 18 }}>
          {/* ---------------------------------------------------- todos */}
          <Rise className="card" style={{ overflow: "hidden" }}>
            <div className="card-head">
              <h3>
                <span style={{ fontSize: 18 }}>📝</span> Today’s list
              </h3>
              <div className="row" style={{ gap: 8 }}>
                {allDone && <span className="pill done">Perfect day ✓</span>}
                <span className="pill flame">
                  <Flame size={13} /> {streak} days
                </span>
              </div>
            </div>

            <div style={{ padding: "0 14px" }}>
              <div
                style={{
                  height: 8,
                  borderRadius: 99,
                  background: "rgba(43,42,51,0.08)",
                  overflow: "hidden",
                }}
              >
                <motion.div
                  animate={{ width: `${Math.round(pct * 100)}%` }}
                  transition={{ type: "spring", stiffness: 200, damping: 26 }}
                  style={{
                    height: "100%",
                    borderRadius: 99,
                    background: allDone
                      ? "linear-gradient(90deg,#2EC4B6,#5DBB63)"
                      : "linear-gradient(90deg,#FFC93C,#FF7A59)",
                  }}
                />
              </div>
            </div>

            <div className="stack" style={{ padding: "10px 8px 4px", gap: 2 }}>
              <AnimatePresence initial={false}>
                {todos.map((todo) => (
                  <motion.div
                    key={todo.id}
                    layout
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                    className="todo-row"
                    style={{ paddingLeft: 6, paddingRight: 6 }}
                  >
                    <button
                      className={`check${todo.done ? " on" : ""}`}
                      onClick={() => toggleTodo(todo)}
                      aria-label={todo.done ? "Mark as not done" : "Mark as done"}
                    >
                      <svg viewBox="0 0 24 24" fill="none" aria-hidden>
                        <path
                          d="M5 12.5l4.5 4.5L19 7.5"
                          stroke="#fff"
                          strokeWidth="3.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                    <span className={`todo-text${todo.done ? " done" : ""}`}>{todo.text}</span>
                    <div className="row-actions">
                      <button className="icon-btn danger" onClick={() => removeTodo(todo.id)} aria-label="Delete todo">
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                          <path d="M3.5 4.5h9M6 4.5V3h4v1.5M5 4.5l.6 8h4.8l.6-8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {todos.length === 0 && (
                <div className="empty">
                  <Plant stage={1} size={78} />
                  <h4>Nothing on the list yet</h4>
                  <p>Three small todos make a perfect day.</p>
                </div>
              )}
            </div>

            <form
              className="add-row"
              onSubmit={(e) => {
                e.preventDefault();
                addTodo();
              }}
            >
              <input
                className="input"
                placeholder="Add a todo for today…"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <button className="btn primary" type="submit" style={{ height: 44, padding: "0 16px" }}>
                Add
              </button>
            </form>
          </Rise>

          {/* ---------------------------------------------------- routines */}
          <Rise className="card" style={{ overflow: "hidden" }}>
            <div className="card-head">
              <h3>
                <span style={{ fontSize: 18 }}>🔁</span> Repeating tasks
              </h3>
              <button className="btn sm" onClick={() => setFormOpen(true)}>
                + New
              </button>
            </div>

            <div className="stack" style={{ padding: "4px 8px 14px", gap: 2 }}>
              {agenda.map((item) => (
                <div key={item.task.id} className="task-row">
                  <button
                    className={`check${item.done ? " on" : ""}`}
                    onClick={() => toggleTask(item)}
                    aria-label={item.done ? "Mark as not done" : "Mark as done"}
                  >
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden>
                      <path
                        d="M5 12.5l4.5 4.5L19 7.5"
                        stroke="#fff"
                        strokeWidth="3.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  <div className="task-icon" style={{ background: `${item.task.color}33`, borderColor: item.task.color }}>
                    {item.task.icon}
                  </div>
                  <div className="task-main">
                    <div className="task-title" style={{ opacity: item.done ? 0.55 : 1 }}>
                      {item.task.title}
                    </div>
                    <div className="task-meta">
                      {item.task.time && <span>{timeLabel(item.task.time)}</span>}
                      {item.task.time && <span className="dot" />}
                      <span>{item.task.pattern ? describeShort(item.task.pattern.kind) : ""}</span>
                    </div>
                  </div>
                  {item.streak > 0 && (
                    <span className="pill flame" title={`Best: ${item.best_streak}`}>
                      🔥 {item.streak}
                    </span>
                  )}
                </div>
              ))}

              {agenda.length === 0 && (
                <div className="empty">
                  <SunMascot size={74} mood="happy" />
                  <h4>No routines today</h4>
                  <p>Tasks can repeat daily, on chosen days, or in a custom cycle.</p>
                  <button className="btn sm teal" style={{ marginTop: 6 }} onClick={() => setFormOpen(true)}>
                    Create a routine
                  </button>
                </div>
              )}
            </div>
          </Rise>
        </div>

        {/* ------------------------------------------------------ momentum */}
        <Rise className="card pad" style={{ marginTop: 18 }}>
          <div className="spread" style={{ marginBottom: 12 }}>
            <div>
              <h3 style={{ fontSize: 17 }}>This month’s garden</h3>
              <p className="small muted" style={{ margin: "2px 0 0" }}>
                Each leaf is a perfect day. {summary?.total_perfect_days ?? 0} perfect days so far.
              </p>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <button className="btn sm" onClick={() => onNavigate("focus")}>
                Start a focus block
              </button>
              <button className="btn sm teal" onClick={() => onNavigate("matrix")}>
                Open matrix
              </button>
            </div>
          </div>

          <div className="row wrap" style={{ gap: 6 }}>
            {Array.from({ length: 21 }).map((_, i) => {
              const date = addDays(day, -20 + i);
              const entry = history.find((h) => h.date === date);
              const perfect = entry && entry.total > 0 && entry.done >= entry.total;
              const partial = entry && entry.done > 0 && !perfect;
              const isToday = date === todayISO();
              return (
                <div
                  key={date}
                  title={`${prettyDate(date)}${entry ? ` · ${entry.done}/${entry.total}` : " · empty"}`}
                  style={{
                    flex: "1 1 26px",
                    minWidth: 22,
                    height: 34,
                    borderRadius: 9,
                    border: `1.6px solid ${isToday ? "var(--ink)" : "rgba(43,42,51,0.14)"}`,
                    background: perfect ? "#5DBB63" : partial ? "#FFC93C88" : "rgba(43,42,51,0.05)",
                    display: "grid",
                    placeItems: "center",
                    fontSize: 12,
                    transform: perfect ? "translateY(-2px)" : "none",
                    transition: "transform .25s ease",
                  }}
                >
                  {perfect ? "🌱" : ""}
                </div>
              );
            })}
          </div>
          <div className="tiny muted" style={{ marginTop: 10 }}>
            {focusMinutes > 0
              ? `About ${focusMinutes} minutes of focus left in your routines today.`
              : "All routines are done. Enjoy the rest of the day."}
          </div>
        </Rise>
      </Stagger>

      <TaskForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          load();
        }}
      />
      <span style={{ display: "none" }}>{confettiKey}</span>
    </>
  );
}

function describeShort(kind: string): string {
  switch (kind) {
    case "daily":
      return "Every day";
    case "weekdays":
      return "Weekdays";
    case "every_n_days":
      return "Every few days";
    case "weekly":
      return "Some days a week";
    case "monthly_day":
      return "Monthly";
    case "cycle":
      return "Custom cycle";
    default:
      return "";
  }
}
