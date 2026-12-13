use serde::{Deserialize, Serialize};

/// How often a task repeats. Stored as JSON in the `tasks.pattern` column.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum Pattern {
    /// Every day.
    Daily,
    /// Monday to Friday.
    Weekdays,
    /// Every n days, counted from the start date.
    EveryNDays { n: i64 },
    /// Some days of the week. 1 = Monday .. 7 = Sunday.
    Weekly { days: Vec<u32> },
    /// One day of each month.
    MonthlyDay { day: u32 },
    /// A custom on/off cycle counted from the start date, e.g. yes, yes, no.
    Cycle { on: Vec<bool> },
}

impl Default for Pattern {
    fn default() -> Self {
        Pattern::Daily
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Task {
    pub id: i64,
    pub title: String,
    pub notes: String,
    pub icon: String,
    pub color: String,
    pub pattern: Pattern,
    pub start_date: String,
    pub end_date: Option<String>,
    pub quadrant: Option<i64>,
    pub time: Option<String>,
    pub archived: bool,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TaskDraft {
    pub title: String,
    #[serde(default)]
    pub notes: String,
    #[serde(default = "default_icon")]
    pub icon: String,
    #[serde(default = "default_color")]
    pub color: String,
    #[serde(default)]
    pub pattern: Pattern,
    pub start_date: String,
    #[serde(default)]
    pub end_date: Option<String>,
    #[serde(default)]
    pub quadrant: Option<i64>,
    #[serde(default)]
    pub time: Option<String>,
}

fn default_icon() -> String {
    "✨".to_string()
}

fn default_color() -> String {
    "#FF7A59".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TaskWithState {
    pub task: Task,
    pub done: bool,
    pub streak: i64,
    pub best_streak: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Todo {
    pub id: i64,
    pub date: String,
    pub text: String,
    pub done: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Occurrence {
    pub task_id: i64,
    pub date: String,
    pub done: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DayProgress {
    pub date: String,
    pub total: i64,
    pub done: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PomodoroStats {
    pub today_minutes: i64,
    pub week_minutes: i64,
    pub today_sessions: i64,
    pub total_sessions: i64,
    pub total_minutes: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CalEvent {
    pub title: String,
    /// "2026-12-13" for all-day events, "2026-12-13T09:30" otherwise.
    pub start: String,
    pub end: String,
    pub all_day: bool,
    pub location: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FocusDay {
    pub date: String,
    pub minutes: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Summary {
    pub perfect_streak: i64,
    pub best_perfect_streak: i64,
    pub today_todos_done: i64,
    pub today_todos_total: i64,
    pub today_tasks_done: i64,
    pub today_tasks_total: i64,
    pub longest_task_streak: i64,
    pub total_perfect_days: i64,
}
