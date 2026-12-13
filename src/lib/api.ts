import type {
  CalEvent,
  DayProgress,
  FocusDay,
  Occurrence,
  Pattern,
  PomodoroStats,
  Summary,
  Task,
  TaskDraft,
  TaskWithState,
  Todo,
} from "./types";
import { mockInvoke } from "./mock";

export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export async function cmd<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauri()) return mockInvoke<T>(name, args);
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(name, args);
}

export const api = {
  listTasks: (includeArchived = false) => cmd<Task[]>("list_tasks", { includeArchived }),
  createTask: (draft: TaskDraft) => cmd<Task>("create_task", { draft }),
  updateTask: (id: number, draft: TaskDraft) => cmd<Task>("update_task", { id, draft }),
  deleteTask: (id: number) => cmd<void>("delete_task", { id }),
  archiveTask: (id: number, archived: boolean) => cmd<Task>("archive_task", { id, archived }),
  setQuadrant: (id: number, quadrant: number | null) => cmd<Task>("set_quadrant", { id, quadrant }),
  toggleTask: (id: number, date: string) => cmd<boolean>("toggle_task", { id, date }),
  agenda: (date: string) => cmd<TaskWithState[]>("agenda", { date }),
  occurrencesBetween: (from: string, to: string) => cmd<Occurrence[]>("occurrences_between", { from, to }),
  previewPattern: (pattern: Pattern, startDate: string, count = 8) =>
    cmd<string[]>("preview_pattern", { pattern, startDate, count }),
  listTodos: (date: string) => cmd<Todo[]>("list_todos", { date }),
  addTodo: (date: string, text: string) => cmd<Todo>("add_todo", { date, text }),
  toggleTodo: (id: number) => cmd<Todo>("toggle_todo", { id }),
  updateTodo: (id: number, text: string) => cmd<void>("update_todo", { id, text }),
  deleteTodo: (id: number) => cmd<void>("delete_todo", { id }),
  perfectDays: (from: string, to: string) => cmd<DayProgress[]>("perfect_days", { from, to }),
  summary: () => cmd<Summary>("summary"),
  logPomodoro: (minutes: number, kind: string, taskId: number | null) =>
    cmd<void>("log_pomodoro", { minutes, kind, taskId }),
  pomodoroStats: () => cmd<PomodoroStats>("pomodoro_stats"),
  focusDays: (from: string, to: string) => cmd<FocusDay[]>("focus_days", { from, to }),
  getSettings: () => cmd<Record<string, string>>("get_settings"),
  setSetting: (key: string, value: string) => cmd<void>("set_setting", { key, value }),
  fetchCalendar: () => cmd<CalEvent[]>("fetch_calendar"),
};
