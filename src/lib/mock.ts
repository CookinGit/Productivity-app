/**
 * Browser fallback. The real app stores everything in SQLite through Rust.
 * This keeps `npm run dev` usable in a normal browser for design work.
 */
import type {
  CalEvent,
  DayProgress,
  Occurrence,
  Pattern,
  PomodoroStats,
  Summary,
  Task,
  TaskDraft,
  TaskWithState,
  Todo,
} from "./types";
import { addDays, diffDays, todayISO } from "./dates";
import { occursOn } from "./recurrence";

type Stored = {
  tasks: Task[];
  completions: Record<string, true>;
  todos: Todo[];
  pomodoros: { minutes: number; kind: string; date: string; task_id: number | null }[];
  settings: Record<string, string>;
};

const KEY = "daylight-mock-v1";

function seed(): Stored {
  const today = todayISO();
  const mk = (
    id: number,
    title: string,
    icon: string,
    color: string,
    pattern: Pattern,
    time: string | null,
    quadrant: number | null,
    notes = "",
  ): Task => ({
    id,
    title,
    notes,
    icon,
    color,
    pattern,
    start_date: addDays(today, -24),
    end_date: null,
    quadrant,
    time,
    archived: false,
    created_at: `${today}T08:00:00`,
  });

  const tasks: Task[] = [
    mk(1, "Morning stretch", "🧘", "#2EC4B6", { kind: "daily" }, "07:30", 2, "Ten slow minutes before screens."),
    mk(2, "Deep work block", "💻", "#FF7A59", { kind: "weekdays" }, "09:00", 1, "One task, one tab, one hour."),
    mk(3, "Read 20 pages", "📚", "#7C6BF5", { kind: "daily" }, "21:00", 2),
    mk(4, "Water the plants", "🌿", "#5DBB63", { kind: "every_n_days", n: 3 }, null, 3),
    mk(5, "Weekly review", "🗺️", "#FFC93C", { kind: "weekly", days: [5] }, "17:00", 2),
    mk(6, "Inbox zero", "📮", "#4C9AFF", { kind: "cycle", on: [true, true, false] }, "18:00", 3),
  ];

  const completions: Record<string, true> = {};
  for (let i = 1; i <= 6; i++) {
    const d = addDays(today, -i);
    if (i === 3) continue;
    completions[`1|${d}`] = true;
    completions[`2|${d}`] = true;
    completions[`3|${d}`] = true;
  }
  completions[`1|${today}`] = true;

  const todos: Todo[] = [
    { id: 1, date: today, text: "Plan the day in 5 minutes", done: true },
    { id: 2, date: today, text: "Reply to Maya about the poster", done: false },
    { id: 3, date: today, text: "Buy oat milk and lemons", done: false },
    { id: 4, date: addDays(today, -1), text: "Finish the sketch", done: true },
    { id: 5, date: addDays(today, -1), text: "Walk 6000 steps", done: true },
    { id: 6, date: addDays(today, -2), text: "Call the studio", done: true },
  ];

  return { tasks, completions, todos, pomodoros: [], settings: {} };
}

function load(): Stored {
  if (typeof window === "undefined") return seed();
  const raw = window.localStorage.getItem(KEY);
  if (!raw) {
    const s = seed();
    window.localStorage.setItem(KEY, JSON.stringify(s));
    return s;
  }
  try {
    return JSON.parse(raw) as Stored;
  } catch {
    const s = seed();
    window.localStorage.setItem(KEY, JSON.stringify(s));
    return s;
  }
}

function save(s: Stored) {
  if (typeof window !== "undefined") window.localStorage.setItem(KEY, JSON.stringify(s));
}

const occurs = (t: Task, date: string) =>
  (!t.end_date || diffDays(date, t.end_date) >= 0) && occursOn(t.pattern, t.start_date, date);

const isDone = (s: Stored, id: number, date: string) => !!s.completions[`${id}|${date}`];

function streakOf(s: Stored, task: Task, upto: string): number {
  let d = upto;
  if (occurs(task, d) && !isDone(s, task.id, d)) d = addDays(d, -1);
  let n = 0;
  for (let i = 0; i < 1200; i++) {
    if (diffDays(task.start_date, d) < 0) break;
    if (occurs(task, d)) {
      if (isDone(s, task.id, d)) n++;
      else break;
    }
    d = addDays(d, -1);
  }
  return n;
}

function bestOf(s: Stored, task: Task, upto: string): number {
  let best = 0;
  let run = 0;
  let d = task.start_date;
  for (let i = 0; i < 2000 && diffDays(d, upto) >= 0; i++) {
    if (occurs(task, d)) {
      if (isDone(s, task.id, d)) {
        run++;
        best = Math.max(best, run);
      } else if (d !== upto) run = 0;
    }
    d = addDays(d, 1);
  }
  return best;
}

function progress(s: Stored, date: string) {
  const list = s.todos.filter((t) => t.date === date);
  return { total: list.length, done: list.filter((t) => t.done).length };
}

function perfectStreak(s: Stored): [number, number] {
  let n = 0;
  const today = todayISO();
  const p = progress(s, today);
  if (p.total > 0 && p.done >= p.total) n++;
  let d = addDays(today, -1);
  for (let i = 0; i < 4000; i++) {
    const q = progress(s, d);
    if (q.total > 0 && q.done >= q.total) n++;
    else if (q.total > 0) break;
    d = addDays(d, -1);
  }
  const all = new Set(s.todos.filter((t) => t.done).map((t) => t.date));
  const byDate = new Map<string, Todo[]>();
  s.todos.forEach((t) => byDate.set(t.date, [...(byDate.get(t.date) || []), t]));
  let total = 0;
  byDate.forEach((list) => {
    if (list.length > 0 && list.every((t) => t.done)) total++;
  });
  return [n, total || all.size * 0];
}

export async function mockInvoke<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const s = load();
  const a = (args || {}) as Record<string, any>;
  const reply = (value: unknown): T => value as T;

  switch (name) {
    case "list_tasks": {
      const tasks = a.includeArchived ? s.tasks : s.tasks.filter((t) => !t.archived);
      return reply(tasks);
    }
    case "create_task": {
      const draft = a.draft as TaskDraft;
      const id = Math.max(0, ...s.tasks.map((t) => t.id)) + 1;
      const task: Task = { ...draft, id, archived: false, created_at: new Date().toISOString().slice(0, 19) };
      s.tasks.push(task);
      save(s);
      return reply(task);
    }
    case "update_task": {
      const draft = a.draft as TaskDraft;
      s.tasks = s.tasks.map((t) => (t.id === a.id ? { ...t, ...draft } : t));
      save(s);
      return reply(s.tasks.find((t) => t.id === a.id));
    }
    case "delete_task": {
      s.tasks = s.tasks.filter((t) => t.id !== a.id);
      Object.keys(s.completions).forEach((k) => {
        if (k.startsWith(`${a.id}|`)) delete s.completions[k];
      });
      save(s);
      return reply(undefined);
    }
    case "archive_task": {
      s.tasks = s.tasks.map((t) => (t.id === a.id ? { ...t, archived: a.archived } : t));
      save(s);
      return reply(s.tasks.find((t) => t.id === a.id));
    }
    case "set_quadrant": {
      s.tasks = s.tasks.map((t) => (t.id === a.id ? { ...t, quadrant: a.quadrant } : t));
      save(s);
      return reply(s.tasks.find((t) => t.id === a.id));
    }
    case "toggle_task": {
      const key = `${a.id}|${a.date}`;
      const done = !!s.completions[key];
      if (done) delete s.completions[key];
      else s.completions[key] = true;
      save(s);
      return reply(!done);
    }
    case "agenda": {
      const date = a.date as string;
      const list: TaskWithState[] = s.tasks
        .filter((t) => !t.archived && occurs(t, date))
        .map((task) => ({
          task,
          done: isDone(s, task.id, date),
          streak: streakOf(s, task, date),
          best_streak: bestOf(s, task, date),
        }));
      list.sort((x, y) => (x.task.time || "99:99").localeCompare(y.task.time || "99:99"));
      return reply(list);
    }
    case "occurrences_between": {
      const out: Occurrence[] = [];
      const from = a.from as string;
      const to = a.to as string;
      for (let i = 0; i <= diffDays(from, to) && i < 800; i++) {
        const date = addDays(from, i);
        for (const t of s.tasks.filter((x) => !x.archived)) {
          if (occurs(t, date)) out.push({ task_id: t.id, date, done: isDone(s, t.id, date) });
        }
      }
      return reply(out);
    }
    case "preview_pattern": {
      const pattern = a.pattern as Pattern;
      const startDate = a.startDate as string;
      const count = (a.count as number) || 8;
      const out: string[] = [];
      for (let i = 0; i < 800 && out.length < count; i++) {
        const d = addDays(startDate, i);
        if (occursOn(pattern, startDate, d)) out.push(d);
      }
      return reply(out);
    }
    case "list_todos":
      return reply(s.todos.filter((t) => t.date === a.date));
    case "add_todo": {
      const todo: Todo = {
        id: Math.max(0, ...s.todos.map((t) => t.id)) + 1,
        date: a.date,
        text: String(a.text).trim(),
        done: false,
      };
      s.todos.push(todo);
      save(s);
      return reply(todo);
    }
    case "toggle_todo": {
      s.todos = s.todos.map((t) => (t.id === a.id ? { ...t, done: !t.done } : t));
      save(s);
      return reply(s.todos.find((t) => t.id === a.id));
    }
    case "update_todo": {
      s.todos = s.todos.map((t) => (t.id === a.id ? { ...t, text: String(a.text) } : t));
      save(s);
      return reply(undefined);
    }
    case "delete_todo": {
      s.todos = s.todos.filter((t) => t.id !== a.id);
      save(s);
      return reply(undefined);
    }
    case "perfect_days": {
      const out: DayProgress[] = [];
      for (let i = 0; i <= diffDays(a.from, a.to) && i < 400; i++) {
        const date = addDays(a.from, i);
        const p = progress(s, date);
        if (p.total > 0) out.push({ date, total: p.total, done: p.done });
      }
      return reply(out);
    }
    case "summary": {
      const today = todayISO();
      const [perfect_streak, total_perfect_days] = perfectStreak(s);
      const p = progress(s, today);
      const list = s.tasks.filter((t) => !t.archived && occurs(t, today));
      const doneTasks = list.filter((t) => isDone(s, t.id, today)).length;
      const longest = Math.max(0, ...list.map((t) => streakOf(s, t, today)));
      const summary: Summary = {
        perfect_streak,
        best_perfect_streak: Math.max(perfect_streak, 2),
        today_todos_done: p.done,
        today_todos_total: p.total,
        today_tasks_done: doneTasks,
        today_tasks_total: list.length,
        longest_task_streak: longest,
        total_perfect_days,
      };
      return reply(summary);
    }
    case "log_pomodoro": {
      s.pomodoros.push({
        minutes: a.minutes,
        kind: a.kind || "focus",
        date: todayISO(),
        task_id: a.taskId ?? null,
      });
      save(s);
      return reply(undefined);
    }
    case "pomodoro_stats": {
      const today = todayISO();
      const focus = s.pomodoros.filter((p) => p.kind === "focus");
      const stats: PomodoroStats = {
        today_minutes: focus.filter((p) => p.date === today).reduce((n, p) => n + p.minutes, 0),
        week_minutes: focus
          .filter((p) => diffDays(p.date, today) >= 0 && diffDays(p.date, today) < 7)
          .reduce((n, p) => n + p.minutes, 0),
        today_sessions: focus.filter((p) => p.date === today).length,
        total_sessions: focus.length,
        total_minutes: focus.reduce((n, p) => n + p.minutes, 0),
      };
      return reply(stats);
    }
    case "focus_days": {
      const out = [];
      for (let i = 0; i <= diffDays(a.from, a.to) && i < 400; i++) {
        const date = addDays(a.from, i);
        out.push({
          date,
          minutes: s.pomodoros
            .filter((p) => p.kind === "focus" && p.date === date)
            .reduce((n, p) => n + p.minutes, 0),
        });
      }
      return reply(out);
    }
    case "get_settings":
      return reply(s.settings);
    case "set_setting": {
      s.settings[String(a.key)] = String(a.value);
      save(s);
      return reply(undefined);
    }
    case "fetch_calendar":
      return reply([] as CalEvent[]);
    default:
      throw new Error(`Unknown command: ${name}`);
  }
}
