"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Task, TaskWithState } from "@/lib/types";
import { api } from "@/lib/api";
import { describePattern, nextForTask } from "@/lib/recurrence";
import { prettyDate, relativeDays, timeLabel, todayISO } from "@/lib/dates";
import { EmptyPot, Flame } from "./Illustrations";
import { TaskForm } from "./TaskForm";
import { Rise, Stagger } from "./ui";
import { useApp } from "./store";

const QUAD_LABEL: Record<number, string> = {
  1: "Do first",
  2: "Schedule",
  3: "Delegate",
  4: "Drop",
};

const QUAD_COLOR: Record<number, string> = {
  1: "#FF7A59",
  2: "#4C9AFF",
  3: "#7C6BF5",
  4: "#B0ADA0",
};

export function TasksView() {
  const { revision, refresh, toast, celebrate, today } = useApp();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [agenda, setAgenda] = useState<TaskWithState[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  const load = useCallback(async () => {
    const [list, todayList] = await Promise.all([api.listTasks(true), api.agenda(today)]);
    setTasks(list);
    setAgenda(todayList);
  }, [today]);

  useEffect(() => {
    load();
  }, [load, revision]);

  const visible = useMemo(() => {
    return tasks
      .filter((t) => t.archived === showArchived)
      .filter((t) => t.title.toLowerCase().includes(query.toLowerCase()))
      .sort((a, b) => Number(b.archived) - Number(a.archived) || a.title.localeCompare(b.title));
  }, [tasks, showArchived, query]);

  const stateFor = (id: number) => agenda.find((a) => a.task.id === id);

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditing(task);
    setFormOpen(true);
  };

  const toggleToday = async (task: Task) => {
    const done = await api.toggleTask(task.id, today);
    if (done) celebrate();
    refresh();
    load();
    toast(done ? "Nice. One more done." : "Marked as not done");
  };

  const archive = async (task: Task, archived: boolean) => {
    await api.archiveTask(task.id, archived);
    refresh();
    load();
    toast(archived ? "Task archived" : "Task restored");
  };

  const activeCount = tasks.filter((t) => !t.archived).length;

  return (
    <>
      <Stagger>
        <Rise className="view-head">
          <div>
            <span className="eyebrow">Your collection</span>
            <h1 className="title">Tasks</h1>
            <p className="small muted" style={{ margin: "4px 0 0" }}>
              {activeCount} active {activeCount === 1 ? "task" : "tasks"} · each one can repeat on its own rhythm.
            </p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <div className="seg">
              <button className={!showArchived ? "on" : ""} onClick={() => setShowArchived(false)}>
                Active
              </button>
              <button className={showArchived ? "on" : ""} onClick={() => setShowArchived(true)}>
                Archived
              </button>
            </div>
            <button className="btn primary" onClick={openNew}>
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
              New task
            </button>
          </div>
        </Rise>

        <Rise style={{ marginBottom: 14 }}>
          <input
            className="input"
            placeholder="Search tasks…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ maxWidth: 320 }}
          />
        </Rise>

        <div className="stack">
          <AnimatePresence initial={false}>
            {visible.map((task) => {
              const state = stateFor(task.id);
              const next = nextForTask(task);
              return (
                <motion.div
                  key={task.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="card hoverable"
                  style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 16px" }}
                >
                  <button
                    className={`check${state?.done ? " on" : ""}`}
                    onClick={() => toggleToday(task)}
                    disabled={task.archived}
                    title={state ? "Mark done for today" : "Not scheduled today"}
                    style={{ opacity: state ? 1 : 0.35 }}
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

                  <div className="task-icon" style={{ background: `${task.color}33`, borderColor: task.color, width: 46, height: 46, fontSize: 22 }}>
                    {task.icon}
                  </div>

                  <div className="task-main" onClick={() => openEdit(task)} style={{ cursor: "pointer" }}>
                    <div className="task-title" style={{ fontSize: 15.5 }}>
                      {task.title}
                    </div>
                    <div className="task-meta">
                      <span>{describePattern(task.pattern)}</span>
                      {task.time && (
                        <>
                          <span className="dot" />
                          <span>{timeLabel(task.time)}</span>
                        </>
                      )}
                      <span className="dot" />
                      <span>
                        {task.start_date === task.end_date
                          ? prettyDate(task.start_date)
                          : `${prettyDate(task.start_date)} → ${task.end_date ? prettyDate(task.end_date) : "no end"}`}
                      </span>
                      {next && !task.archived && (
                        <>
                          <span className="dot" />
                          <span style={{ color: "var(--ink-2)", fontWeight: 700 }}>next {relativeDays(next).toLowerCase()}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="row" style={{ gap: 6 }}>
                    {task.quadrant && (
                      <span
                        className="pill"
                        style={{ background: `${QUAD_COLOR[task.quadrant]}22`, color: "#3a3742" }}
                      >
                        {QUAD_LABEL[task.quadrant]}
                      </span>
                    )}
                    {(state?.streak ?? 0) > 0 && (
                      <span className="pill flame">
                        <Flame size={12} /> {state?.streak}
                      </span>
                    )}
                    <div className="row-actions" style={{ opacity: 1 }}>
                      <button className="icon-btn" onClick={() => openEdit(task)} title="Edit">
                        <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                          <path d="M11.2 2.4l2.4 2.4-8 8H3.2v-2.4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                        </svg>
                      </button>
                      <button
                        className="icon-btn"
                        onClick={() => archive(task, !task.archived)}
                        title={task.archived ? "Restore" : "Archive"}
                      >
                        <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                          <path d="M2.5 3.5h11v2.5h-11zM3.5 6v6.5h9V6M6.5 8.5h3" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {visible.length === 0 && (
            <Rise className="card pad">
              <div className="empty">
                <EmptyPot size={116} />
                <h4>{showArchived ? "No archived tasks" : "No tasks here yet"}</h4>
                <p>
                  {showArchived
                    ? "Old tasks you archive will rest here."
                    : "Create a task and give it a rhythm: daily, weekly, or a custom on/off cycle."}
                </p>
                {!showArchived && (
                  <button className="btn primary sm" style={{ marginTop: 8 }} onClick={openNew}>
                    Create the first task
                  </button>
                )}
              </div>
            </Rise>
          )}
        </div>
      </Stagger>

      <TaskForm
        open={formOpen}
        task={editing}
        onClose={() => {
          setFormOpen(false);
          load();
        }}
      />
    </>
  );
}
