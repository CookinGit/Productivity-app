"use client";

import { useEffect, useMemo, useState } from "react";
import type { Pattern, Task, TaskDraft } from "@/lib/types";
import { api } from "@/lib/api";
import { describePattern, nextDates } from "@/lib/recurrence";
import { parseISO, prettyDate, todayISO, weekdayNum } from "@/lib/dates";
import { Modal } from "./ui";
import { useApp } from "./store";

const ICONS = [
  "✨", "💻", "📚", "🧘", "🏃", "💧", "🌿", "🍎", "🧹", "✍️",
  "🎨", "🎸", "🧠", "☎️", "📮", "🧾", "🛠️", "🪴", "☀️", "🌙",
  "🔥", "🧊", "🗺️", "🎯", "🧪", "💊", "🛒", "🧺", "🐕", "🍳",
  "🎧", "📝", "🔬", "🚲", "🧴", "🪥", "💤", "🌱", "🏆", "⭐",
];

const COLORS = [
  "#FF7A59", "#FFC93C", "#5DBB63", "#2EC4B6",
  "#4C9AFF", "#7C6BF5", "#FF8FB1", "#B08968",
];

type Preset = "daily" | "weekdays" | "every_n_days" | "weekly" | "monthly_day" | "cycle";

const PRESETS: { key: Preset; label: string; hint: string }[] = [
  { key: "daily", label: "Every day", hint: "A quiet daily habit" },
  { key: "weekdays", label: "Weekdays", hint: "Monday to Friday" },
  { key: "every_n_days", label: "Every N days", hint: "Like every 3 days" },
  { key: "weekly", label: "Pick days", hint: "Some days each week" },
  { key: "monthly_day", label: "Day of month", hint: "The 1st or the 15th" },
  { key: "cycle", label: "Custom cycle", hint: "2 on, 1 off, your call" },
];

const QUADRANTS = [
  { v: null, label: "None" },
  { v: 1, label: "Do first" },
  { v: 2, label: "Schedule" },
  { v: 3, label: "Delegate" },
  { v: 4, label: "Drop" },
];

function blank(): TaskDraft {
  return {
    title: "",
    notes: "",
    icon: "✨",
    color: "#FF7A59",
    pattern: { kind: "daily" },
    start_date: todayISO(),
    end_date: null,
    quadrant: 1,
    time: null,
  };
}

export function TaskForm({
  open,
  task,
  onClose,
  defaultQuadrant,
}: {
  open: boolean;
  task?: Task | null;
  onClose: () => void;
  defaultQuadrant?: number | null;
}) {
  const { refresh, toast, celebrate } = useApp();
  const [draft, setDraft] = useState<TaskDraft>(blank);
  const [preset, setPreset] = useState<Preset>("daily");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (task) {
      setDraft({
        title: task.title,
        notes: task.notes,
        icon: task.icon,
        color: task.color,
        pattern: task.pattern,
        start_date: task.start_date,
        end_date: task.end_date,
        quadrant: task.quadrant,
        time: task.time,
      });
      setPreset((task.pattern.kind === "cycle" ? "cycle" : task.pattern.kind) as Preset);
    } else {
      const d = blank();
      if (defaultQuadrant !== undefined) d.quadrant = defaultQuadrant;
      setDraft(d);
      setPreset("daily");
    }
  }, [open, task, defaultQuadrant]);

  const set = <K extends keyof TaskDraft>(key: K, value: TaskDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const choosePreset = (p: Preset) => {
    setPreset(p);
    const start = draft.start_date || todayISO();
    switch (p) {
      case "daily":
        set("pattern", { kind: "daily" });
        break;
      case "weekdays":
        set("pattern", { kind: "weekdays" });
        break;
      case "every_n_days":
        set("pattern", { kind: "every_n_days", n: 2 });
        break;
      case "weekly":
        set("pattern", { kind: "weekly", days: [weekdayNum(parseISO(start))] });
        break;
      case "monthly_day":
        set("pattern", { kind: "monthly_day", day: parseISO(start).getDate() });
        break;
      case "cycle":
        set("pattern", { kind: "cycle", on: [true, true, false] });
        break;
    }
  };

  const upcoming = useMemo(
    () => nextDates(draft.pattern, draft.start_date || todayISO(), 6),
    [draft.pattern, draft.start_date],
  );

  const cycle = draft.pattern.kind === "cycle" ? draft.pattern.on : [];
  const setCycle = (next: boolean[]) => set("pattern", { kind: "cycle", on: next });

  const toggleDay = (n: number) => {
    if (draft.pattern.kind !== "weekly") return;
    const days = draft.pattern.days.includes(n)
      ? draft.pattern.days.filter((d) => d !== n)
      : [...draft.pattern.days, n];
    set("pattern", { kind: "weekly", days });
  };

  const save = async () => {
    if (!draft.title.trim()) {
      setError("The task needs a title.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (task) {
        await api.updateTask(task.id, { ...draft, title: draft.title.trim() });
        toast("Task updated");
      } else {
        await api.createTask({ ...draft, title: draft.title.trim() });
        toast("Task added");
        celebrate();
      }
      refresh();
      onClose();
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!task) return;
    if (!window.confirm(`Delete "${task.title}" and its streak?`)) return;
    await api.deleteTask(task.id);
    refresh();
    toast("Task deleted");
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose}>
      <div className="modal-head">
        <div>
          <div className="eyebrow">{task ? "Edit task" : "New task"}</div>
          <h2>{task ? "Tune this task" : "What will you do?"}</h2>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="form-grid">
        <div className="field full">
          <label htmlFor="task-title">Title</label>
          <input
            id="task-title"
            className="input"
            autoFocus
            placeholder="Read 20 pages"
            value={draft.title}
            onChange={(e) => set("title", e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
            }}
          />
        </div>

        <div className="field full">
          <label>Icon</label>
          <div className="emoji-grid">
            {ICONS.map((icon) => (
              <button
                key={icon}
                className={`emoji-btn${draft.icon === icon ? " on" : ""}`}
                onClick={() => set("icon", icon)}
                type="button"
              >
                {icon}
              </button>
            ))}
          </div>
        </div>

        <div className="field full">
          <label>Colour</label>
          <div className="swatches">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`swatch${draft.color.toLowerCase() === c.toLowerCase() ? " on" : ""}`}
                style={{ background: c }}
                onClick={() => set("color", c)}
                aria-label={c}
              />
            ))}
            <input
              type="color"
              value={draft.color}
              onChange={(e) => set("color", e.target.value)}
              style={{ width: 34, height: 32, border: "none", background: "none", padding: 0, cursor: "pointer" }}
              aria-label="Custom colour"
            />
          </div>
        </div>

        <div className="field full">
          <label>Repeat</label>
          <div className="row wrap" style={{ gap: 7, marginBottom: 10 }}>
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                className={`chip${preset === p.key ? " on" : ""}`}
                onClick={() => choosePreset(p.key)}
                title={p.hint}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="pattern-box">
            {preset === "every_n_days" && (
              <div className="row" style={{ gap: 10 }}>
                <span className="small" style={{ fontWeight: 800 }}>Every</span>
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={90}
                  style={{ width: 86 }}
                  value={draft.pattern.kind === "every_n_days" ? draft.pattern.n : 2}
                  onChange={(e) =>
                    set("pattern", { kind: "every_n_days", n: Math.max(1, Number(e.target.value) || 1) })
                  }
                />
                <span className="small" style={{ fontWeight: 800 }}>days</span>
                <span className="tiny muted">Counted from the start date.</span>
              </div>
            )}

            {preset === "weekly" && (
              <div className="weekday-toggles">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
                  <button
                    key={d}
                    type="button"
                    className={`wd${draft.pattern.kind === "weekly" && draft.pattern.days.includes(i + 1) ? " on" : ""}`}
                    onClick={() => toggleDay(i + 1)}
                  >
                    {d}
                  </button>
                ))}
              </div>
            )}

            {preset === "monthly_day" && (
              <div className="row" style={{ gap: 10 }}>
                <span className="small" style={{ fontWeight: 800 }}>Day</span>
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={31}
                  style={{ width: 86 }}
                  value={draft.pattern.kind === "monthly_day" ? draft.pattern.day : 1}
                  onChange={(e) =>
                    set("pattern", { kind: "monthly_day", day: Math.min(31, Math.max(1, Number(e.target.value) || 1)) })
                  }
                />
                <span className="tiny muted">Short months use their last day.</span>
              </div>
            )}

            {preset === "cycle" && (
              <div className="stack" style={{ gap: 10 }}>
                <div className="cycle-cells">
                  {cycle.map((on, i) => (
                    <button
                      key={i}
                      type="button"
                      className={`cycle-cell${on ? " on" : ""}`}
                      onClick={() => setCycle(cycle.map((v, j) => (j === i ? !v : v)))}
                      title="Click to switch this day on or off"
                    >
                      <span className="mark">{on ? "✓" : "–"}</span>
                      <span>Day {i + 1}</span>
                    </button>
                  ))}
                  {cycle.length < 14 && (
                    <button
                      type="button"
                      className="cycle-cell"
                      onClick={() => setCycle([...cycle, true])}
                      title="Add a day"
                    >
                      <span className="mark">+</span>
                      <span>Add</span>
                    </button>
                  )}
                  {cycle.length > 1 && (
                    <button
                      type="button"
                      className="cycle-cell"
                      onClick={() => setCycle(cycle.slice(0, -1))}
                      title="Remove the last day"
                    >
                      <span className="mark">−</span>
                      <span>Undo</span>
                    </button>
                  )}
                </div>
                <p className="tiny muted" style={{ margin: 0 }}>
                  The cycle starts on the start date and repeats. Try <strong>2 on, 1 off</strong> for rest days.
                </p>
              </div>
            )}

            {["daily", "weekdays"].includes(preset) && (
              <p className="small" style={{ margin: 0, fontWeight: 700 }}>
                {PRESETS.find((p) => p.key === preset)?.hint}
              </p>
            )}

            <div className="row wrap" style={{ marginTop: 10, gap: 6 }}>
              <span className="tiny muted" style={{ fontWeight: 800 }}>
                NEXT:
              </span>
              {upcoming.map((d) => (
                <span key={d} className="preview-date">
                  {prettyDate(d)}
                </span>
              ))}
            </div>
          </div>
          <span className="tiny muted" style={{ marginTop: 6 }}>{describePattern(draft.pattern)}</span>
        </div>

        <div className="field">
          <label htmlFor="start">Starts</label>
          <input
            id="start"
            className="input"
            type="date"
            value={draft.start_date}
            onChange={(e) => set("start_date", e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="end">Ends (optional)</label>
          <input
            id="end"
            className="input"
            type="date"
            value={draft.end_date ?? ""}
            onChange={(e) => set("end_date", e.target.value || null)}
          />
        </div>

        <div className="field">
          <label htmlFor="time">Time (optional)</label>
          <input
            id="time"
            className="input"
            type="time"
            value={draft.time ?? ""}
            onChange={(e) => set("time", e.target.value || null)}
          />
        </div>

        <div className="field">
          <label>Eisenhower matrix</label>
          <select
            className="select"
            value={draft.quadrant ?? ""}
            onChange={(e) => set("quadrant", e.target.value ? Number(e.target.value) : null)}
          >
            {QUADRANTS.map((q) => (
              <option key={String(q.v)} value={q.v ?? ""}>
                {q.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field full">
          <label htmlFor="notes">Notes</label>
          <textarea
            id="notes"
            className="textarea"
            placeholder="Anything worth remembering…"
            value={draft.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
        </div>
      </div>

      {error && (
        <p className="small" style={{ color: "#c8402a", fontWeight: 700, marginBottom: 0 }}>
          {error}
        </p>
      )}

      <div className="modal-foot">
        {task && (
          <button className="btn ghost" onClick={remove} style={{ marginRight: "auto", color: "#c8402a" }}>
            Delete
          </button>
        )}
        <button className="btn ghost" onClick={onClose}>
          Cancel
        </button>
        <button className="btn primary" onClick={save} disabled={saving}>
          {saving ? "Saving…" : task ? "Save changes" : "Add task"}
        </button>
      </div>
    </Modal>
  );
}
