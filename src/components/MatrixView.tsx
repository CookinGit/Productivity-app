"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Task, TaskWithState } from "@/lib/types";
import { api } from "@/lib/api";
import { describePattern } from "@/lib/recurrence";
import { QuadArt } from "./Illustrations";
import { TaskForm } from "./TaskForm";
import { Rise } from "./ui";
import { useApp } from "./store";

const QUADS = [
  {
    n: 1,
    title: "Do first",
    desc: "Important and urgent",
    bg: "linear-gradient(165deg,#FFE3D8,#FFCFC0)",
    art: "do" as const,
  },
  {
    n: 2,
    title: "Schedule",
    desc: "Important, not urgent",
    bg: "linear-gradient(165deg,#E2EEFF,#CFE3FF)",
    art: "schedule" as const,
  },
  {
    n: 3,
    title: "Delegate",
    desc: "Urgent, not important",
    bg: "linear-gradient(165deg,#F0E9FF,#E1D6FF)",
    art: "delegate" as const,
  },
  {
    n: 4,
    title: "Drop",
    desc: "Neither, let it go",
    bg: "linear-gradient(165deg,#F2F0EA,#E7E4DB)",
    art: "delete" as const,
  },
];

export function MatrixView() {
  const { revision, refresh, toast, today } = useApp();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [agenda, setAgenda] = useState<TaskWithState[]>([]);
  const [dragId, setDragId] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [defaultQuadrant, setDefaultQuadrant] = useState<number | null>(1);

  const load = useCallback(async () => {
    const [list, a] = await Promise.all([api.listTasks(false), api.agenda(today)]);
    setTasks(list);
    setAgenda(a);
  }, [today]);

  useEffect(() => {
    load();
  }, [load, revision]);

  const doneToday = (id: number) => agenda.find((a) => a.task.id === id)?.done ?? false;

  const inQuad = (n: number) => tasks.filter((t) => t.quadrant === n);
  const unsorted = tasks.filter((t) => !t.quadrant);

  const move = async (taskId: number, quadrant: number | null) => {
    await api.setQuadrant(taskId, quadrant);
    setTasks((list) => list.map((t) => (t.id === taskId ? { ...t, quadrant } : t)));
    refresh();
  };

  const openNew = (quadrant: number) => {
    setDefaultQuadrant(quadrant);
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditing(task);
    setFormOpen(true);
  };

  return (
    <>
      <Rise className="view-head">
        <div>
          <span className="eyebrow">Decide with care</span>
          <h1 className="title">Eisenhower matrix</h1>
          <p className="small muted" style={{ margin: "4px 0 0" }}>
            Drag a task to another box, or add a new one straight into a box.
          </p>
        </div>
        <button className="btn primary" onClick={() => openNew(1)}>
          + New task
        </button>
      </Rise>

      <div className="matrix">
        {QUADS.map((q) => (
          <div
            key={q.n}
            className={`quad${over === q.n ? " drag-over" : ""}`}
            style={{ background: q.bg }}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(q.n);
            }}
            onDragLeave={() => setOver((o) => (o === q.n ? null : o))}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              if (dragId != null) move(dragId, q.n);
              setDragId(null);
            }}
          >
            <div className="quad-head">
              <span className="num">{q.n}</span>
              <QuadArt kind={q.art} />
              <div style={{ flex: 1 }}>
                <h3>{q.title}</h3>
                <div className="quad-desc">{q.desc}</div>
              </div>
              <button className="btn sm" onClick={() => openNew(q.n)} title={`Add to ${q.title}`}>
                +
              </button>
            </div>

            <div className="quad-tasks">
              <AnimatePresence initial={false}>
                {inQuad(q.n).map((task) => (
                  <motion.button
                    key={task.id}
                    layout
                    className="q-task"
                    draggable
                    onDragStart={() => setDragId(task.id)}
                    onDragEnd={() => setDragId(null)}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    onClick={() => openEdit(task)}
                    style={{ opacity: doneToday(task.id) ? 0.55 : 1 }}
                  >
                    <span
                      className="task-icon"
                      style={{
                        width: 26,
                        height: 26,
                        fontSize: 13,
                        borderRadius: 9,
                        background: `${task.color}55`,
                        borderColor: "rgba(43,42,51,0.6)",
                        boxShadow: "none",
                      }}
                    >
                      {task.icon}
                    </span>
                    <span className="t">
                      {doneToday(task.id) ? "✓ " : ""}
                      {task.title}
                    </span>
                    <span className="tiny muted" style={{ whiteSpace: "nowrap" }}>
                      {task.pattern ? describePattern(task.pattern).replace("Every ", "") : ""}
                    </span>
                  </motion.button>
                ))}
              </AnimatePresence>
              {inQuad(q.n).length === 0 && (
                <div className="q-empty">Drop a task here</div>
              )}
            </div>
          </div>
        ))}
      </div>

      <Rise className="card pad" style={{ marginTop: 18 }}>
        <div className="spread" style={{ marginBottom: 10 }}>
          <div>
            <h3 style={{ fontSize: 16.5 }}>Not in the matrix yet</h3>
            <p className="small muted" style={{ margin: "2px 0 0" }}>
              Every task can also live in a box. Pick one and it appears above.
            </p>
          </div>
          <span className="pill">{unsorted.length}</span>
        </div>

        <div className="row wrap" style={{ gap: 8 }}>
          {unsorted.map((task) => (
            <div
              key={task.id}
              className="row"
              style={{
                gap: 8,
                background: "var(--paper-2)",
                border: "1.5px solid rgba(43,42,51,0.14)",
                borderRadius: 14,
                padding: "6px 10px",
              }}
            >
              <span>{task.icon}</span>
              <span style={{ fontWeight: 700, fontSize: 13.5 }}>{task.title}</span>
              <select
                className="select"
                style={{ width: 128, padding: "4px 26px 4px 8px", height: 28, borderRadius: 9, fontSize: 12 }}
                value=""
                onChange={(e) => move(task.id, Number(e.target.value))}
              >
                <option value="">Add to…</option>
                {QUADS.map((q) => (
                  <option key={q.n} value={q.n}>
                    {q.title}
                  </option>
                ))}
              </select>
            </div>
          ))}
          {unsorted.length === 0 && <span className="small muted">Every task has a home. Nice.</span>}
        </div>
      </Rise>

      <TaskForm
        open={formOpen}
        task={editing}
        defaultQuadrant={defaultQuadrant}
        onClose={() => {
          setFormOpen(false);
          load();
          toast("Matrix updated");
        }}
      />
    </>
  );
}
