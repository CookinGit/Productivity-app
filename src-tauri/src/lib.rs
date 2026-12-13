mod db;
mod ics;
mod models;
mod recurrence;

use std::collections::HashMap;
use std::sync::Mutex;

use chrono::{Duration, NaiveDate};
use rusqlite::{params, Connection};
use tauri::{Manager, State};

use models::*;

pub struct AppState {
    conn: Mutex<Connection>,
}

type Res<T> = Result<T, String>;

fn err<E: std::fmt::Display>(e: E) -> String {
    e.to_string()
}

fn today() -> NaiveDate {
    recurrence::today()
}

fn parse_date(s: &str) -> Res<NaiveDate> {
    NaiveDate::parse_from_str(s.trim(), "%Y-%m-%d")
        .map_err(|_| format!("Bad date: {}", s))
}

// ---------------------------------------------------------------- tasks

#[tauri::command]
fn list_tasks(state: State<AppState>, include_archived: Option<bool>) -> Res<Vec<Task>> {
    let conn = state.conn.lock().map_err(err)?;
    db::load_tasks(&conn, include_archived.unwrap_or(false)).map_err(err)
}

fn clean(value: &Option<String>) -> Option<String> {
    value
        .as_deref()
        .map(str::trim)
        .filter(|v| !v.is_empty())
        .map(str::to_string)
}

fn insert_task(conn: &Connection, draft: &TaskDraft) -> Res<Task> {
    let pattern = serde_json::to_string(&draft.pattern).map_err(err)?;
    let created = db::now_string();
    let end_date = clean(&draft.end_date);
    let time = clean(&draft.time);
    conn.execute(
        "INSERT INTO tasks (title, notes, icon, color, pattern, start_date, end_date, quadrant, time, archived, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 0, ?10)",
        params![
            draft.title.trim(),
            draft.notes,
            draft.icon,
            draft.color,
            pattern,
            draft.start_date,
            end_date,
            draft.quadrant,
            time,
            created
        ],
    )
    .map_err(err)?;
    let id = conn.last_insert_rowid();
    db::load_task(conn, id).map_err(err)
}

#[tauri::command]
fn create_task(state: State<AppState>, draft: TaskDraft) -> Res<Task> {
    if draft.title.trim().is_empty() {
        return Err("Give the task a title.".into());
    }
    parse_date(&draft.start_date)?;
    if let Some(end) = draft.end_date.as_ref().filter(|e| !e.is_empty()) {
        parse_date(end)?;
    }
    let conn = state.conn.lock().map_err(err)?;
    insert_task(&conn, &draft)
}

#[tauri::command]
fn update_task(state: State<AppState>, id: i64, draft: TaskDraft) -> Res<Task> {
    if draft.title.trim().is_empty() {
        return Err("Give the task a title.".into());
    }
    let pattern = serde_json::to_string(&draft.pattern).map_err(err)?;
    let end_date = clean(&draft.end_date);
    let time = clean(&draft.time);
    let conn = state.conn.lock().map_err(err)?;
    conn.execute(
        "UPDATE tasks SET title = ?2, notes = ?3, icon = ?4, color = ?5, pattern = ?6,
         start_date = ?7, end_date = ?8, quadrant = ?9, time = ?10 WHERE id = ?1",
        params![
            id,
            draft.title.trim(),
            draft.notes,
            draft.icon,
            draft.color,
            pattern,
            draft.start_date,
            end_date,
            draft.quadrant,
            time
        ],
    )
    .map_err(err)?;
    db::load_task(&conn, id).map_err(err)
}

#[tauri::command]
fn delete_task(state: State<AppState>, id: i64) -> Res<()> {
    let conn = state.conn.lock().map_err(err)?;
    conn.execute("DELETE FROM completions WHERE task_id = ?1", params![id])
        .map_err(err)?;
    conn.execute("DELETE FROM tasks WHERE id = ?1", params![id])
        .map_err(err)?;
    Ok(())
}

#[tauri::command]
fn archive_task(state: State<AppState>, id: i64, archived: bool) -> Res<Task> {
    let conn = state.conn.lock().map_err(err)?;
    conn.execute(
        "UPDATE tasks SET archived = ?2 WHERE id = ?1",
        params![id, if archived { 1 } else { 0 }],
    )
    .map_err(err)?;
    db::load_task(&conn, id).map_err(err)
}

#[tauri::command]
fn set_quadrant(state: State<AppState>, id: i64, quadrant: Option<i64>) -> Res<Task> {
    let conn = state.conn.lock().map_err(err)?;
    conn.execute(
        "UPDATE tasks SET quadrant = ?2 WHERE id = ?1",
        params![id, quadrant],
    )
    .map_err(err)?;
    db::load_task(&conn, id).map_err(err)
}

/// Mark the task done or not done for one date. Returns the new state.
#[tauri::command]
fn toggle_task(state: State<AppState>, id: i64, date: String) -> Res<bool> {
    parse_date(&date)?;
    let conn = state.conn.lock().map_err(err)?;
    let done = db::is_done(&conn, id, &date);
    if done {
        conn.execute(
            "DELETE FROM completions WHERE task_id = ?1 AND date = ?2",
            params![id, date],
        )
        .map_err(err)?;
        Ok(false)
    } else {
        conn.execute(
            "INSERT OR REPLACE INTO completions (task_id, date) VALUES (?1, ?2)",
            params![id, date],
        )
        .map_err(err)?;
        Ok(true)
    }
}

#[tauri::command]
fn agenda(state: State<AppState>, date: String) -> Res<Vec<TaskWithState>> {
    let day = parse_date(&date)?;
    let conn = state.conn.lock().map_err(err)?;
    let tasks = db::load_tasks(&conn, false).map_err(err)?;
    let mut out = Vec::new();
    for task in tasks {
        if !recurrence::task_occurs(&task, day) {
            continue;
        }
        let done = db::is_done(&conn, task.id, &date);
        let streak = db::task_streak(&conn, &task, day);
        let best = db::best_streak(&conn, &task, day);
        out.push(TaskWithState {
            task,
            done,
            streak,
            best_streak: best,
        });
    }
    out.sort_by(|a, b| {
        let at = a.task.time.clone().unwrap_or_else(|| "99:99".into());
        let bt = b.task.time.clone().unwrap_or_else(|| "99:99".into());
        at.cmp(&bt).then(a.task.id.cmp(&b.task.id))
    });
    Ok(out)
}

#[tauri::command]
fn occurrences_between(state: State<AppState>, from: String, to: String) -> Res<Vec<Occurrence>> {
    let start = parse_date(&from)?;
    let end = parse_date(&to)?;
    let conn = state.conn.lock().map_err(err)?;
    let tasks = db::load_tasks(&conn, false).map_err(err)?;
    let mut out = Vec::new();
    for task in tasks {
        for day in recurrence::occurrences_between(&task, start, end) {
            let key = day.format("%Y-%m-%d").to_string();
            let done = db::is_done(&conn, task.id, &key);
            out.push(Occurrence {
                task_id: task.id,
                date: key,
                done,
            });
        }
    }
    Ok(out)
}

#[tauri::command]
fn preview_pattern(pattern: Pattern, start_date: String, count: Option<usize>) -> Res<Vec<String>> {
    Ok(recurrence::preview(&pattern, &start_date, count.unwrap_or(14)))
}

#[tauri::command]
fn describe_pattern(pattern: Pattern) -> String {
    recurrence::describe(&pattern)
}

// ---------------------------------------------------------------- todos

#[tauri::command]
fn list_todos(state: State<AppState>, date: String) -> Res<Vec<Todo>> {
    let conn = state.conn.lock().map_err(err)?;
    let mut stmt = conn
        .prepare("SELECT id, date, text, done FROM todos WHERE date = ?1 ORDER BY position ASC, id ASC")
        .map_err(err)?;
    let rows = stmt
        .query_map(params![date], |r| {
            Ok(Todo {
                id: r.get(0)?,
                date: r.get(1)?,
                text: r.get(2)?,
                done: r.get::<_, i64>(3)? != 0,
            })
        })
        .map_err(err)?;
    rows.collect::<rusqlite::Result<Vec<_>>>().map_err(err)
}

#[tauri::command]
fn add_todo(state: State<AppState>, date: String, text: String) -> Res<Todo> {
    if text.trim().is_empty() {
        return Err("Write something first.".into());
    }
    let conn = state.conn.lock().map_err(err)?;
    let position: i64 = conn
        .query_row(
            "SELECT COALESCE(MAX(position), 0) + 1 FROM todos WHERE date = ?1",
            params![date],
            |r| r.get(0),
        )
        .map_err(err)?;
    conn.execute(
        "INSERT INTO todos (date, text, done, position, created_at) VALUES (?1, ?2, 0, ?3, ?4)",
        params![date, text.trim(), position, db::now_string()],
    )
    .map_err(err)?;
    let id = conn.last_insert_rowid();
    Ok(Todo {
        id,
        date,
        text: text.trim().to_string(),
        done: false,
    })
}

#[tauri::command]
fn toggle_todo(state: State<AppState>, id: i64) -> Res<Todo> {
    let conn = state.conn.lock().map_err(err)?;
    conn.execute(
        "UPDATE todos SET done = CASE done WHEN 1 THEN 0 ELSE 1 END WHERE id = ?1",
        params![id],
    )
    .map_err(err)?;
    let mut stmt = conn
        .prepare("SELECT id, date, text, done FROM todos WHERE id = ?1")
        .map_err(err)?;
    stmt.query_row(params![id], |r| {
        Ok(Todo {
            id: r.get(0)?,
            date: r.get(1)?,
            text: r.get(2)?,
            done: r.get::<_, i64>(3)? != 0,
        })
    })
    .map_err(err)
}

#[tauri::command]
fn update_todo(state: State<AppState>, id: i64, text: String) -> Res<()> {
    let conn = state.conn.lock().map_err(err)?;
    conn.execute(
        "UPDATE todos SET text = ?2 WHERE id = ?1",
        params![id, text.trim()],
    )
    .map_err(err)?;
    Ok(())
}

#[tauri::command]
fn delete_todo(state: State<AppState>, id: i64) -> Res<()> {
    let conn = state.conn.lock().map_err(err)?;
    conn.execute("DELETE FROM todos WHERE id = ?1", params![id])
        .map_err(err)?;
    Ok(())
}

fn day_progress(conn: &Connection, date: &str) -> (i64, i64) {
    let (total, done): (i64, i64) = conn
        .query_row(
            "SELECT COUNT(*), COALESCE(SUM(done), 0) FROM todos WHERE date = ?1",
            params![date],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .unwrap_or((0, 0));
    (total, done)
}

fn perfect_streak(conn: &Connection, upto: NaiveDate) -> (i64, i64) {
    let mut streak = 0;
    let today_key = upto.format("%Y-%m-%d").to_string();
    let (tt, td) = day_progress(conn, &today_key);
    if tt > 0 && td >= tt {
        streak += 1;
    }
    // Walk backwards. A day with no todo list is skipped, an unfinished day stops the run.
    let mut d = upto - Duration::days(1);
    let mut guard = 0;
    while guard < 4000 {
        let key = d.format("%Y-%m-%d").to_string();
        let (t, done) = day_progress(conn, &key);
        if t > 0 && done >= t {
            streak += 1;
        } else if t > 0 {
            break;
        }
        d -= Duration::days(1);
        guard += 1;
    }
    let all: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM (SELECT date FROM todos GROUP BY date HAVING COUNT(*) > 0 AND SUM(done) = COUNT(*))",
            [],
            |r| r.get(0),
        )
        .unwrap_or(streak);
    (streak, all)
}

fn best_perfect_streak(conn: &Connection) -> i64 {
    let mut stmt = match conn.prepare("SELECT DISTINCT date FROM todos ORDER BY date ASC") {
        Ok(s) => s,
        Err(_) => return 0,
    };
    let dates: Vec<String> = stmt
        .query_map([], |r| r.get::<_, String>(0))
        .map(|rows| rows.filter_map(|r| r.ok()).collect())
        .unwrap_or_default();
    let mut best = 0;
    let mut run = 0;
    let mut prev: Option<NaiveDate> = None;
    for text in dates {
        let Ok(day) = parse_date(&text) else { continue };
        let (t, done) = day_progress(conn, &text);
        let perfect = t > 0 && done >= t;
        if perfect {
            run = match prev {
                Some(p) if (day - p).num_days() == 1 => run + 1,
                _ => 1,
            };
            if run > best {
                best = run;
            }
            prev = Some(day);
        } else {
            run = 0;
            prev = None;
        }
    }
    best
}

#[tauri::command]
fn perfect_days(state: State<AppState>, from: String, to: String) -> Res<Vec<DayProgress>> {
    let start = parse_date(&from)?;
    let end = parse_date(&to)?;
    let conn = state.conn.lock().map_err(err)?;
    let mut out = Vec::new();
    let mut d = start;
    let mut guard = 0;
    while d <= end && guard < 400 {
        let key = d.format("%Y-%m-%d").to_string();
        let (t, done) = day_progress(&conn, &key);
        if t > 0 {
            out.push(DayProgress {
                date: key,
                total: t,
                done,
            });
        }
        d += Duration::days(1);
        guard += 1;
    }
    Ok(out)
}

#[tauri::command]
fn summary(state: State<AppState>) -> Res<Summary> {
    let conn = state.conn.lock().map_err(err)?;
    let now = today();
    let key = now.format("%Y-%m-%d").to_string();
    let (today_total, today_done) = day_progress(&conn, &key);
    let (streak, perfect_total) = perfect_streak(&conn, now);
    let best_perfect = best_perfect_streak(&conn);

    let tasks = db::load_tasks(&conn, false).map_err(err)?;
    let mut today_tasks_total = 0;
    let mut today_tasks_done = 0;
    let mut longest = 0;
    for task in &tasks {
        if recurrence::task_occurs(task, now) {
            today_tasks_total += 1;
            if db::is_done(&conn, task.id, &key) {
                today_tasks_done += 1;
            }
            let s = db::task_streak(&conn, task, now);
            if s > longest {
                longest = s;
            }
        }
    }

    Ok(Summary {
        perfect_streak: streak,
        best_perfect_streak: best_perfect,
        today_todos_done: today_done,
        today_todos_total: today_total,
        today_tasks_done,
        today_tasks_total,
        longest_task_streak: longest,
        total_perfect_days: perfect_total,
    })
}

// ---------------------------------------------------------------- pomodoro

#[tauri::command]
fn log_pomodoro(
    state: State<AppState>,
    minutes: i64,
    kind: Option<String>,
    task_id: Option<i64>,
) -> Res<()> {
    let conn = state.conn.lock().map_err(err)?;
    conn.execute(
        "INSERT INTO pomodoros (task_id, minutes, kind, date, created_at) VALUES (?1, ?2, ?3, ?4, ?5)",
        params![
            task_id,
            minutes,
            kind.unwrap_or_else(|| "focus".into()),
            today().format("%Y-%m-%d").to_string(),
            db::now_string()
        ],
    )
    .map_err(err)?;
    Ok(())
}

#[tauri::command]
fn pomodoro_stats(state: State<AppState>) -> Res<PomodoroStats> {
    let conn = state.conn.lock().map_err(err)?;
    let now = today();
    let key = now.format("%Y-%m-%d").to_string();
    let week_start = (now - Duration::days(6)).format("%Y-%m-%d").to_string();
    let today_minutes: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(minutes),0) FROM pomodoros WHERE date = ?1 AND kind = 'focus'",
            params![key],
            |r| r.get(0),
        )
        .unwrap_or(0);
    let today_sessions: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM pomodoros WHERE date = ?1 AND kind = 'focus'",
            params![key],
            |r| r.get(0),
        )
        .unwrap_or(0);
    let week_minutes: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(minutes),0) FROM pomodoros WHERE date >= ?1 AND kind = 'focus'",
            params![week_start],
            |r| r.get(0),
        )
        .unwrap_or(0);
    let total_sessions: i64 = conn
        .query_row("SELECT COUNT(*) FROM pomodoros WHERE kind = 'focus'", [], |r| r.get(0))
        .unwrap_or(0);
    let total_minutes: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(minutes),0) FROM pomodoros WHERE kind = 'focus'",
            [],
            |r| r.get(0),
        )
        .unwrap_or(0);
    Ok(PomodoroStats {
        today_minutes,
        week_minutes,
        today_sessions,
        total_sessions,
        total_minutes,
    })
}

// ---------------------------------------------------------------- settings

#[tauri::command]
fn focus_days(state: State<AppState>, from: String, to: String) -> Res<Vec<FocusDay>> {
    let start = parse_date(&from)?;
    let end = parse_date(&to)?;
    let conn = state.conn.lock().map_err(err)?;
    let mut out = Vec::new();
    let mut d = start;
    let mut guard = 0;
    while d <= end && guard < 400 {
        let key = d.format("%Y-%m-%d").to_string();
        let minutes: i64 = conn
            .query_row(
                "SELECT COALESCE(SUM(minutes),0) FROM pomodoros WHERE date = ?1 AND kind = 'focus'",
                params![key],
                |r| r.get(0),
            )
            .unwrap_or(0);
        out.push(FocusDay { date: key, minutes });
        d += Duration::days(1);
        guard += 1;
    }
    Ok(out)
}

#[tauri::command]
fn get_settings(state: State<AppState>) -> Res<HashMap<String, String>> {
    let conn = state.conn.lock().map_err(err)?;
    let mut stmt = conn.prepare("SELECT key, value FROM settings").map_err(err)?;
    let rows = stmt
        .query_map([], |r| Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?)))
        .map_err(err)?;
    let mut map = HashMap::new();
    for row in rows {
        let (k, v) = row.map_err(err)?;
        map.insert(k, v);
    }
    Ok(map)
}

#[tauri::command]
fn set_setting(state: State<AppState>, key: String, value: String) -> Res<()> {
    let conn = state.conn.lock().map_err(err)?;
    db::set_setting(&conn, &key, &value).map_err(err)
}

// ---------------------------------------------------------------- calendar

#[tauri::command]
fn fetch_calendar(state: State<AppState>) -> Res<Vec<CalEvent>> {
    let url = {
        let conn = state.conn.lock().map_err(err)?;
        db::get_setting(&conn, "calendar_url").unwrap_or_default()
    };
    if url.trim().is_empty() {
        return Ok(Vec::new());
    }
    ics::fetch_ics(&url)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let dir = app.path().app_data_dir().expect("app data dir");
            let path = dir.join("daylight.db");
            let conn = db::open(&path).expect("open database");
            app.manage(AppState {
                conn: Mutex::new(conn),
            });
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.set_focus();
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list_tasks,
            create_task,
            update_task,
            delete_task,
            archive_task,
            set_quadrant,
            toggle_task,
            agenda,
            occurrences_between,
            preview_pattern,
            describe_pattern,
            list_todos,
            add_todo,
            toggle_todo,
            update_todo,
            delete_todo,
            perfect_days,
            summary,
            log_pomodoro,
            pomodoro_stats,
            focus_days,
            get_settings,
            set_setting,
            fetch_calendar
        ])
        .run(tauri::generate_context!())
        .expect("error while running Daylight");
}
