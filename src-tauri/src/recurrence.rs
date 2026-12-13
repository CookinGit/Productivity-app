use chrono::{Datelike, Duration, NaiveDate, Weekday};

use crate::models::{Pattern, Task};

pub fn days_in_month(year: i32, month: u32) -> u32 {
    let (ny, nm) = if month == 12 { (year + 1, 1) } else { (year, month + 1) };
    let first_next = NaiveDate::from_ymd_opt(ny, nm, 1).expect("valid month");
    (first_next - Duration::days(1)).day()
}

fn weekday_num(d: NaiveDate) -> u32 {
    match d.weekday() {
        Weekday::Mon => 1,
        Weekday::Tue => 2,
        Weekday::Wed => 3,
        Weekday::Thu => 4,
        Weekday::Fri => 5,
        Weekday::Sat => 6,
        Weekday::Sun => 7,
    }
}

fn parse(s: &str) -> Option<NaiveDate> {
    NaiveDate::parse_from_str(s.trim(), "%Y-%m-%d").ok()
}

/// True when the pattern says the task happens on `date`.
pub fn occurs_on(pattern: &Pattern, start: NaiveDate, date: NaiveDate) -> bool {
    if date < start {
        return false;
    }
    let offset = (date - start).num_days();
    match pattern {
        Pattern::Daily => true,
        Pattern::Weekdays => weekday_num(date) <= 5,
        Pattern::EveryNDays { n } => {
            let n = (*n).max(1);
            offset % n == 0
        }
        Pattern::Weekly { days } => {
            if days.is_empty() {
                return true;
            }
            days.contains(&weekday_num(date))
        }
        Pattern::MonthlyDay { day } => {
            let day = (*day).clamp(1, 31);
            let last = days_in_month(date.year(), date.month());
            date.day() == day.min(last)
        }
        Pattern::Cycle { on } => {
            if on.is_empty() {
                return true;
            }
            let idx = (offset.rem_euclid(on.len() as i64)) as usize;
            on[idx]
        }
    }
}

/// True when the task is scheduled on `date` (pattern, start date and end date).
pub fn task_occurs(task: &Task, date: NaiveDate) -> bool {
    let Some(start) = parse(&task.start_date) else {
        return false;
    };
    if let Some(end) = task.end_date.as_ref().and_then(|e| parse(e)) {
        if date > end {
            return false;
        }
    }
    occurs_on(&task.pattern, start, date)
}

/// The scheduled days between two dates, inclusive.
pub fn occurrences_between(task: &Task, from: NaiveDate, to: NaiveDate) -> Vec<NaiveDate> {
    let mut out = Vec::new();
    let mut d = from;
    let guard = 800;
    let mut steps = 0;
    while d <= to && steps < guard {
        if task_occurs(task, d) {
            out.push(d);
        }
        d += Duration::days(1);
        steps += 1;
    }
    out
}

/// Human readable pattern, used for the task list and the preview.
pub fn describe(pattern: &Pattern) -> String {
    let names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    match pattern {
        Pattern::Daily => "Every day".to_string(),
        Pattern::Weekdays => "Monday to Friday".to_string(),
        Pattern::EveryNDays { n } => {
            let n = (*n).max(1);
            if n == 1 {
                "Every day".to_string()
            } else {
                format!("Every {} days", n)
            }
        }
        Pattern::Weekly { days } => {
            if days.is_empty() {
                return "Every day".to_string();
            }
            let mut list: Vec<u32> = days.clone();
            list.sort();
            let text: Vec<&str> = list
                .iter()
                .filter_map(|d| names.get((*d as usize).saturating_sub(1)).copied())
                .collect();
            format!("Every {}", text.join(", "))
        }
        Pattern::MonthlyDay { day } => {
            let suffix = match day {
                1 => "st",
                2 => "nd",
                3 => "rd",
                21 | 22 | 23 | 31 => "st",
                _ => "th",
            };
            format!("Day {} of each month", format!("{}{}", day, suffix))
        }
        Pattern::Cycle { on } => {
            let on_count = on.iter().filter(|v| **v).count();
            if on.is_empty() || on_count == on.len() {
                "Every day".to_string()
            } else if on_count == 1 && on.first() == Some(&true) {
                format!("1 day on, {} off", on.len() - 1)
            } else {
                let bits: Vec<&str> = on
                    .iter()
                    .map(|v| if *v { "on" } else { "off" })
                    .collect();
                format!("Custom cycle: {}", bits.join(" · "))
            }
        }
    }
}

/// Dates for the preview inside the task form.
pub fn preview(pattern: &Pattern, start: &str, count: usize) -> Vec<String> {
    let Some(start_date) = parse(start) else {
        return Vec::new();
    };
    let mut out = Vec::new();
    let mut d = start_date;
    let mut steps = 0;
    while out.len() < count && steps < 800 {
        if occurs_on(pattern, start_date, d) {
            out.push(d.format("%Y-%m-%d").to_string());
        }
        d += Duration::days(1);
        steps += 1;
    }
    out
}

pub fn today() -> NaiveDate {
    chrono::Local::now().date_naive()
}
