use chrono::{NaiveDate, NaiveDateTime, Timelike, Utc};
use crate::models::CalEvent;

fn unfold(raw: &str) -> Vec<String> {
    let mut lines: Vec<String> = Vec::new();
    for line in raw.replace("\r\n", "\n").replace('\r', "\n").split('\n') {
        if (line.starts_with(' ') || line.starts_with('\t')) && !lines.is_empty() {
            if let Some(last) = lines.last_mut() {
                last.push_str(line.trim_start());
            }
        } else {
            lines.push(line.to_string());
        }
    }
    lines
}

fn unescape(value: &str) -> String {
    value
        .replace("\\n", " ")
        .replace("\\N", " ")
        .replace("\\,", ",")
        .replace("\\;", ";")
        .replace("\\\\", "\\")
        .trim()
        .to_string()
}

/// "20261213", "20261213T093000", "20261213T093000Z"
fn parse_dt(value: &str) -> Option<(NaiveDate, Option<(u32, u32)>, bool)> {
    let v = value.trim();
    if v.len() < 8 {
        return None;
    }
    let date = NaiveDate::from_ymd_opt(
        v[0..4].parse().ok()?,
        v[4..6].parse().ok()?,
        v[6..8].parse().ok()?,
    )?;
    if v.len() >= 15 {
        let hour: u32 = v[9..11].parse().ok()?;
        let minute: u32 = v[11..13].parse().ok()?;
        let utc = v.ends_with('Z');
        let (h, m) = if utc {
            let naive = NaiveDateTime::parse_from_str(&v[0..15], "%Y%m%dT%H%M%S").ok()?;
            let local = chrono::DateTime::<Utc>::from_naive_utc_and_offset(naive, Utc)
                .with_timezone(&chrono::Local);
            (local.hour(), local.minute())
        } else {
            (hour, minute)
        };
        Some((date, Some((h, m)), false))
    } else {
        Some((date, None, true))
    }
}

pub fn parse_events(raw: &str) -> Vec<CalEvent> {
    let mut events = Vec::new();
    let mut current: Option<CalEvent> = None;

    for line in unfold(raw) {
        let upper = line.to_uppercase();
        if upper.starts_with("BEGIN:VEVENT") {
            current = Some(CalEvent {
                title: "Untitled event".into(),
                start: String::new(),
                end: String::new(),
                all_day: false,
                location: String::new(),
            });
            continue;
        }
        if upper.starts_with("END:VEVENT") {
            if let Some(ev) = current.take() {
                if !ev.start.is_empty() {
                    events.push(ev);
                }
            }
            continue;
        }
        let Some(ev) = current.as_mut() else { continue };

        let Some((key, value)) = line.split_once(':') else {
            continue;
        };
        let name = key.split(';').next().unwrap_or("").to_uppercase();
        match name.as_str() {
            "SUMMARY" => ev.title = unescape(value),
            "LOCATION" => ev.location = unescape(value),
            "DTSTART" => {
                if let Some((date, time, all_day)) = parse_dt(value) {
                    ev.all_day = all_day;
                    ev.start = match time {
                        Some((h, m)) => format!("{}T{:02}:{:02}", date.format("%Y-%m-%d"), h, m),
                        None => date.format("%Y-%m-%d").to_string(),
                    };
                }
            }
            "DTEND" => {
                if let Some((date, time, all_day)) = parse_dt(value) {
                    ev.end = match time {
                        Some((h, m)) => format!("{}T{:02}:{:02}", date.format("%Y-%m-%d"), h, m),
                        None => {
                            let _ = all_day;
                            date.format("%Y-%m-%d").to_string()
                        }
                    };
                }
            }
            _ => {}
        }
    }

    // Give all-day events an end date when the feed has none.
    for ev in events.iter_mut() {
        if ev.end.is_empty() {
            ev.end = ev.start.clone();
        }
    }
    events.sort_by(|a, b| a.start.cmp(&b.start));
    events.retain(|e| e.all_day || e.start.len() > 10);
    events
}

/// Download and parse an iCalendar feed (Google Calendar "secret address").
pub fn fetch_ics(url: &str) -> Result<Vec<CalEvent>, String> {
    let clean = url.trim();
    if clean.is_empty() {
        return Err("No calendar link saved yet.".to_string());
    }
    if !clean.starts_with("http") {
        return Err("The calendar link must start with https://".to_string());
    }
    let agent = ureq::AgentBuilder::new()
        .timeout(std::time::Duration::from_secs(20))
        .user_agent("Daylight/1.0")
        .build();
    let response = agent
        .get(clean)
        .call()
        .map_err(|e| format!("Could not download the calendar: {}", e))?;
    let body = response
        .into_string()
        .map_err(|e| format!("Could not read the calendar: {}", e))?;
    if !body.to_uppercase().contains("BEGIN:VCALENDAR") {
        return Err("That link is not an iCalendar feed.".to_string());
    }
    Ok(parse_events(&body))
}
