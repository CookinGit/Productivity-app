"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { CalEvent, Occurrence, Task, TaskWithState, Todo, ViewKey } from "@/lib/types";
import { api } from "@/lib/api";
import {
  monthGrid,
  monthLabel,
  prettyDate,
  timeLabel,
  todayISO,
  weekdayNum,
  isWeekend,
} from "@/lib/dates";
import { EmptyPot } from "./Illustrations";
import { Rise } from "./ui";
import { useApp } from "./store";

export function CalendarView({ onNavigate }: { onNavigate: (v: ViewKey) => void }) {
  const { settings, revision, refresh, toast, today } = useApp();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selected, setSelected] = useState(todayISO());
  const [occurrences, setOccurrences] = useState<Occurrence[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [agenda, setAgenda] = useState<TaskWithState[]>([]);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [calError, setCalError] = useState("");
  const [loadingCal, setLoadingCal] = useState(false);

  const grid = useMemo(() => monthGrid(year, month), [year, month]);
  const monthStart = grid[0];
  const monthEnd = grid[grid.length - 1];

  const loadCalendar = useCallback(async () => {
    setLoadingCal(true);
    setCalError("");
    try {
      const list = await api.fetchCalendar();
      setEvents(list);
    } catch (e) {
      setCalError(String(e).replace(/^Error:\s*/, ""));
      setEvents([]);
    } finally {
      setLoadingCal(false);
    }
  }, []);

  useEffect(() => {
    const load = async () => {
      const [occ, list] = await Promise.all([
        api.occurrencesBetween(monthStart, monthEnd),
        api.listTasks(false),
      ]);
      setOccurrences(occ);
      setTasks(list);
    };
    load();
  }, [monthStart, monthEnd, revision]);

  useEffect(() => {
    if (settings.calendar_url) loadCalendar();
  }, [settings.calendar_url, loadCalendar]);

  useEffect(() => {
    const load = async () => {
      const [a, t] = await Promise.all([api.agenda(selected), api.listTodos(selected)]);
      setAgenda(a);
      setTodos(t);
    };
    load();
  }, [selected, revision]);

  const taskById = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);

  const eventsFor = (date: string) =>
    events.filter((e) => e.start.slice(0, 10) === date || (e.all_day && e.start.slice(0, 10) <= date && e.end.slice(0, 10) > date));

  const tasksFor = (date: string) =>
    occurrences.filter((o) => o.date === date);

  const move = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const toggle = async (taskId: number) => {
    const done = await api.toggleTask(taskId, selected);
    setAgenda((list) => list.map((x) => (x.task.id === taskId ? { ...x, done } : x)));
    setOccurrences((list) =>
      list.map((o) => (o.task_id === taskId && o.date === selected ? { ...o, done } : o)),
    );
    refresh();
    toast(done ? "Marked done" : "Marked not done");
  };

  const selectedEvents = eventsFor(selected);
  const doneCount = agenda.filter((a) => a.done).length;

  return (
    <>
      <Rise className="view-head">
        <div>
          <span className="eyebrow">Plan ahead</span>
          <h1 className="title">Calendar</h1>
          <p className="small muted" style={{ margin: "4px 0 0" }}>
            Routines and your Google Calendar in one place.
          </p>
        </div>
        <div className="row" style={{ gap: 8 }}>
          {settings.calendar_url && (
            <button className="btn sm" onClick={loadCalendar} disabled={loadingCal}>
              {loadingCal ? "Syncing…" : "⟳ Refresh calendar"}
            </button>
          )}
          <button className="btn sm" onClick={() => setSelected(todayISO())}>
            Today
          </button>
        </div>
      </Rise>

      <div className="grid-2 cal-layout" style={{ gridTemplateColumns: "1.6fr 0.9fr", alignItems: "start" }}>
        <Rise className="card">
          <div className="cal-head">
            <div className="row" style={{ gap: 10 }}>
              <button className="icon-btn" onClick={() => move(-1)} aria-label="Previous month">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button className="icon-btn" onClick={() => move(1)} aria-label="Next month">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <h3 style={{ fontSize: 20 }}>{monthLabel(year, month)}</h3>
            </div>
            <span className="pill">{occurrences.filter((o) => o.done).length} done this view</span>
          </div>

          <div className="cal-grid">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="cal-dow">
                {d}
              </div>
            ))}
            {grid.map((date) => {
              const d = Number(date.slice(8, 10));
              const inMonth = Number(date.slice(5, 7)) - 1 === month;
              const dayTasks = tasksFor(date);
              const dayEvents = eventsFor(date);
              const isToday = date === todayISO();
              return (
                <button
                  key={date}
                  className={[
                    "cal-day",
                    inMonth ? "" : "out",
                    isToday ? "today" : "",
                    selected === date ? "selected" : "",
                  ].join(" ")}
                  onClick={() => setSelected(date)}
                >
                  <span className="cal-num">{d}</span>
                  <div className="cal-dots">
                    {dayTasks.slice(0, 6).map((o, i) => {
                      const task = taskById.get(o.task_id);
                      return (
                        <span
                          key={`${o.task_id}-${i}`}
                          className="cal-dot"
                          style={{
                            background: task?.color ?? "#FF7A59",
                            opacity: o.done ? 0.35 : 1,
                          }}
                        />
                      );
                    })}
                  </div>
                  {dayEvents.slice(0, 1).map((e, i) => (
                    <span key={i} className="cal-event-bar" style={{ background: e.all_day ? "#4C9AFF" : "#7C6BF5" }}>
                      {e.all_day ? "• " : `${e.start.slice(11, 16)} `}
                      {e.title}
                    </span>
                  ))}
                  {dayEvents.length > 1 && (
                    <span className="tiny" style={{ color: "var(--ink-3)", fontWeight: 800, fontSize: 10 }}>
                      +{dayEvents.length - 1} more
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Rise>

        <Rise className="card pad">
          <div className="spread" style={{ marginBottom: 12 }}>
            <div>
              <span className="eyebrow">{weekdayNum(new Date(selected)) <= 5 ? "Weekday" : "Weekend"}</span>
              <h3 style={{ fontSize: 21 }}>{prettyDate(selected)}</h3>
            </div>
            {selected === todayISO() && <span className="pill done">Today</span>}
          </div>

          <div className="day-panel">
            {selectedEvents.map((e, i) => (
              <div className="day-item" key={`e${i}`}>
                <span className="bar" style={{ background: "#7C6BF5" }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 13.5 }}>{e.title}</div>
                  <div className="tiny muted">
                    {e.all_day ? "All day" : `${timeLabel(e.start.slice(11, 16))}`}
                    {e.location ? ` · ${e.location}` : ""}
                  </div>
                </div>
              </div>
            ))}

            {agenda.map((a) => (
              <div className="day-item" key={a.task.id}>
                <span className="bar" style={{ background: a.task.color }} />
                <button
                  className={`check${a.done ? " on" : ""}`}
                  style={{ width: 24, height: 24, borderRadius: 8 }}
                  onClick={() => toggle(a.task.id)}
                  aria-label="Toggle task"
                >
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden>
                    <path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: 13.5,
                      opacity: a.done ? 0.55 : 1,
                      textDecoration: a.done ? "line-through" : "none",
                    }}
                  >
                    {a.task.icon} {a.task.title}
                  </div>
                  <div className="tiny muted">
                    {a.task.time ? timeLabel(a.task.time) : "Anytime"}
                    {a.streak > 0 ? ` · 🔥 ${a.streak}` : ""}
                  </div>
                </div>
              </div>
            ))}

            {todos.map((todo) => (
              <div className="day-item" key={`t${todo.id}`}>
                <span className="bar" style={{ background: "#FFC93C" }} />
                <span
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 6,
                    border: "1.8px solid rgba(43,42,51,0.4)",
                    background: todo.done ? "#2EC4B6" : "transparent",
                    display: "grid",
                    placeItems: "center",
                    fontSize: 11,
                    color: "#fff",
                  }}
                >
                  {todo.done ? "✓" : ""}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 700,
                      fontSize: 13,
                      opacity: todo.done ? 0.55 : 1,
                      textDecoration: todo.done ? "line-through" : "none",
                    }}
                  >
                    {todo.text}
                  </div>
                  <div className="tiny muted">Daily todo</div>
                </div>
              </div>
            ))}

            {selectedEvents.length === 0 && agenda.length === 0 && todos.length === 0 && (
              <div className="empty" style={{ padding: "10px 0 4px" }}>
                <EmptyPot size={92} />
                <h4>A quiet day</h4>
                <p>No tasks or events. Rest is part of the plan.</p>
              </div>
            )}
          </div>

          <div className="tiny muted" style={{ marginTop: 12 }}>
            {agenda.length > 0 && `${doneCount}/${agenda.length} routines done · `}
            {isWeekend(selected) ? "Weekend pace" : "Weekday pace"}
          </div>

          {!settings.calendar_url && (
            <div
              style={{
                marginTop: 14,
                padding: 12,
                borderRadius: 14,
                background: "#EAF2FF",
                border: "1.5px dashed rgba(76,154,255,0.6)",
              }}
            >
              <div style={{ fontWeight: 800, fontSize: 13.5 }}>📅 Connect Google Calendar</div>
              <p className="tiny muted" style={{ margin: "4px 0 8px" }}>
                Daylight reads your calendar from a private iCal link. No password needed.
              </p>
              <button className="btn sm" onClick={() => onNavigate("settings")}>
                Open settings
              </button>
            </div>
          )}

          {calError && (
            <p className="tiny" style={{ color: "#c8402a", fontWeight: 700, marginTop: 10 }}>
              {calError}
            </p>
          )}
          {settings.calendar_url && !calError && events.length === 0 && !loadingCal && (
            <p className="tiny muted" style={{ marginTop: 10 }}>
              Calendar linked, but no events came back for this feed.
            </p>
          )}
        </Rise>
      </div>

      <AnimatePresence>
        {events.length > 0 && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="tiny muted"
            style={{ marginTop: 12 }}
          >
            {events.length} events read from your Google Calendar. Times follow this computer’s clock.
          </motion.p>
        )}
      </AnimatePresence>
    </>
  );
}
