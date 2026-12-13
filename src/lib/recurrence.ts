import type { Pattern, Task } from "./types";
import { addDays, daysInMonth, diffDays, parseISO, todayISO, weekdayNum } from "./dates";

export function occursOn(pattern: Pattern, start: string, date: string): boolean {
  if (diffDays(start, date) < 0) return false;
  const offset = diffDays(start, date);
  switch (pattern.kind) {
    case "daily":
      return true;
    case "weekdays":
      return weekdayNum(parseISO(date)) <= 5;
    case "every_n_days":
      return offset % Math.max(1, pattern.n) === 0;
    case "weekly":
      return pattern.days.length === 0 || pattern.days.includes(weekdayNum(parseISO(date)));
    case "monthly_day": {
      const d = parseISO(date);
      const last = daysInMonth(d.getFullYear(), d.getMonth());
      return d.getDate() === Math.min(pattern.day || 1, last);
    }
    case "cycle": {
      if (!pattern.on.length) return true;
      return pattern.on[((offset % pattern.on.length) + pattern.on.length) % pattern.on.length];
    }
    default:
      return true;
  }
}

export function taskOccurs(task: Pick<Task, "pattern" | "start_date" | "end_date">, date: string): boolean {
  if (task.end_date && diffDays(date, task.end_date) < 0) return false;
  return occursOn(task.pattern, task.start_date, date);
}

const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function describePattern(pattern: Pattern): string {
  switch (pattern.kind) {
    case "daily":
      return "Every day";
    case "weekdays":
      return "Monday to Friday";
    case "every_n_days":
      return pattern.n <= 1 ? "Every day" : `Every ${pattern.n} days`;
    case "weekly": {
      if (!pattern.days.length) return "Every day";
      const list = [...pattern.days].sort((a, b) => a - b);
      return `Every ${list.map((d) => DAY_SHORT[d - 1]).join(", ")}`;
    }
    case "monthly_day": {
      const n = pattern.day;
      const suffix =
        n === 1 || n === 21 || n === 31 ? "st" : n === 2 || n === 22 ? "nd" : n === 3 || n === 23 ? "rd" : "th";
      return `Day ${n}${suffix} of each month`;
    }
    case "cycle": {
      if (!pattern.on.length || pattern.on.every(Boolean)) return "Every day";
      const onCount = pattern.on.filter(Boolean).length;
      if (onCount === 1 && pattern.on[0]) return `1 day on, ${pattern.on.length - 1} off`;
      return `Custom cycle: ${pattern.on.map((v) => (v ? "on" : "off")).join(" · ")}`;
    }
    default:
      return "Custom";
  }
}

export function nextForTask(
  task: Pick<Task, "pattern" | "start_date" | "end_date">,
  from: string = todayISO(),
): string | null {
  const base = diffDays(task.start_date, from) > 0 ? task.start_date : from;
  for (let i = 0; i < 800; i++) {
    const d = addDays(base, i);
    if (task.end_date && diffDays(d, task.end_date) < 0) return null;
    if (occursOn(task.pattern, task.start_date, d)) return d;
  }
  return null;
}

export function nextDates(pattern: Pattern, start: string, count = 8): string[] {
  const out: string[] = [];
  const base = parseISO(start);
  for (let i = 0; i < 800 && out.length < count; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    if (occursOn(pattern, start, key)) out.push(key);
  }
  return out;
}
