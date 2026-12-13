export type Pattern =
  | { kind: "daily" }
  | { kind: "weekdays" }
  | { kind: "every_n_days"; n: number }
  | { kind: "weekly"; days: number[] }
  | { kind: "monthly_day"; day: number }
  | { kind: "cycle"; on: boolean[] };

export type Task = {
  id: number;
  title: string;
  notes: string;
  icon: string;
  color: string;
  pattern: Pattern;
  start_date: string;
  end_date: string | null;
  quadrant: number | null;
  time: string | null;
  archived: boolean;
  created_at: string;
};

export type TaskDraft = {
  title: string;
  notes: string;
  icon: string;
  color: string;
  pattern: Pattern;
  start_date: string;
  end_date: string | null;
  quadrant: number | null;
  time: string | null;
};

export type TaskWithState = {
  task: Task;
  done: boolean;
  streak: number;
  best_streak: number;
};

export type Todo = {
  id: number;
  date: string;
  text: string;
  done: boolean;
};

export type Occurrence = {
  task_id: number;
  date: string;
  done: boolean;
};

export type DayProgress = {
  date: string;
  total: number;
  done: number;
};

export type PomodoroStats = {
  today_minutes: number;
  week_minutes: number;
  today_sessions: number;
  total_sessions: number;
  total_minutes: number;
};

export type CalEvent = {
  title: string;
  start: string;
  end: string;
  all_day: boolean;
  location: string;
};

export type FocusDay = {
  date: string;
  minutes: number;
};

export type Summary = {
  perfect_streak: number;
  best_perfect_streak: number;
  today_todos_done: number;
  today_todos_total: number;
  today_tasks_done: number;
  today_tasks_total: number;
  longest_task_streak: number;
  total_perfect_days: number;
};

export type ViewKey = "today" | "tasks" | "calendar" | "focus" | "matrix" | "settings";
