use std::path::Path;

use chrono::Local;
use rusqlite::{params, Connection, OptionalExtension, Row};

use crate::models::{Pattern, Task};

pub fn open(path: &Path) -> rusqlite::Result<Connection> {
    if let Some(dir) = path.parent() {
        let _ = std::fs::create_dir_all(dir);
    }
    let conn = Connection::open(path)?;
    conn.execute_batch("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;")?;
    migrate(&conn)?;
    Ok(conn)
}

pub fn migrate(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute_batch(
        r#"
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            notes TEXT NOT NULL DEFAULT '',
            icon TEXT NOT NULL DEFAULT '✨',
            color TEXT NOT NULL DEFAULT '#FF7A59',
            pattern TEXT NOT NULL DEFAULT '{"kind":"daily"}',
            start_date TEXT NOT NULL,
            end_date TEXT,
            quadrant INTEGER,
            time TEXT,
            archived INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS completions (
            task_id INTEGER NOT NULL,
            date TEXT NOT NULL,
            PRIMARY KEY (task_id, date)
        );

        CREATE TABLE IF NOT EXISTS todos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL,
            text TEXT NOT NULL,
            done INTEGER NOT NULL DEFAULT 0,
            position INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS pomodoros (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            task_id INTEGER,
            minutes INTEGER NOT NULL,
            kind TEXT NOT NULL DEFAULT 'focus',
            date TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_completions_date ON completions(date);
        CREATE INDEX IF NOT EXISTS idx_todos_date ON todos(date);
        CREATE INDEX IF NOT EXISTS idx_pomodoros_date ON pomodoros(date);
        "#,
    )?;
    Ok(())
}

pub fn row_to_task(row: &Row<'_>) -> rusqlite::Result<Task> {
    let pattern_text: String = row.get("pattern")?;
    let pattern: Pattern = serde_json::from_str(&pattern_text).unwrap_or(Pattern::Daily);
    Ok(Task {
        id: row.get("id")?,
        title: row.get("title")?,
        notes: row.get("notes")?,
        icon: row.get("icon")?,
        color: row.get("color")?,
        pattern,
        start_date: row.get("start_date")?,
        end_date: row.get("end_date")?,
        quadrant: row.get::<_, Option<i64>>("quadrant")?,
        time: row.get::<_, Option<String>>("time")?,
        archived: row.get::<_, i64>("archived")? != 0,
        created_at: row.get("created_at")?,
    })
}

pub fn load_tasks(conn: &Connection, include_archived: bool) -> rusqlite::Result<Vec<Task>> {
    let sql = if include_archived {
        "SELECT * FROM tasks ORDER BY start_date ASC, id ASC"
    } else {
        "SELECT * FROM tasks WHERE archived = 0 ORDER BY start_date ASC, id ASC"
    };
    let mut stmt = conn.prepare(sql)?;
    let rows = stmt.query_map([], row_to_task)?;
    rows.collect()
}

pub fn load_task(conn: &Connection, id: i64) -> rusqlite::Result<Task> {
    let mut stmt = conn.prepare("SELECT * FROM tasks WHERE id = ?1")?;
    stmt.query_row(params![id], row_to_task)
}

pub fn is_done(conn: &Connection, task_id: i64, date: &str) -> bool {
    conn.query_row(
        "SELECT 1 FROM completions WHERE task_id = ?1 AND date = ?2",
        params![task_id, date],
        |_| Ok(()),
    )
    .optional()
    .ok()
    .flatten()
    .is_some()
}

/// Current streak of completed scheduled days. Today counts when done;
/// a not yet done today does not break the run.
pub fn task_streak(conn: &Connection, task: &Task, upto: chrono::NaiveDate) -> i64 {
    let mut streak = 0;
    let today_text = upto.format("%Y-%m-%d").to_string();
    let mut d = upto;
    if crate::recurrence::task_occurs(task, d) && !is_done(conn, task.id, &today_text) {
        d -= chrono::Duration::days(1);
    }
    let start = chrono::NaiveDate::parse_from_str(&task.start_date, "%Y-%m-%d").ok();
    let mut guard = 0;
    while guard < 1200 {
        if let Some(start) = start {
            if d < start {
                break;
            }
        }
        if crate::recurrence::task_occurs(task, d) {
            let key = d.format("%Y-%m-%d").to_string();
            if is_done(conn, task.id, &key) {
                streak += 1;
            } else {
                break;
            }
        }
        d -= chrono::Duration::days(1);
        guard += 1;
    }
    streak
}

pub fn best_streak(conn: &Connection, task: &Task, upto: chrono::NaiveDate) -> i64 {
    let start = match chrono::NaiveDate::parse_from_str(&task.start_date, "%Y-%m-%d") {
        Ok(d) => d,
        Err(_) => return 0,
    };
    let mut best = 0;
    let mut run = 0;
    let mut d = start;
    let mut guard = 0;
    while d <= upto && guard < 4000 {
        if crate::recurrence::task_occurs(task, d) {
            let key = d.format("%Y-%m-%d").to_string();
            if is_done(conn, task.id, &key) {
                run += 1;
                if run > best {
                    best = run;
                }
            } else if d != upto {
                run = 0;
            }
        }
        d += chrono::Duration::days(1);
        guard += 1;
    }
    best
}

pub fn now_string() -> String {
    Local::now().format("%Y-%m-%dT%H:%M:%S").to_string()
}

pub fn get_setting(conn: &Connection, key: &str) -> Option<String> {
    conn.query_row(
        "SELECT value FROM settings WHERE key = ?1",
        params![key],
        |r| r.get::<_, String>(0),
    )
    .optional()
    .ok()
    .flatten()
}

pub fn set_setting(conn: &Connection, key: &str, value: &str) -> rusqlite::Result<()> {
    conn.execute(
        "INSERT INTO settings (key, value) VALUES (?1, ?2)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        params![key, value],
    )?;
    Ok(())
}
