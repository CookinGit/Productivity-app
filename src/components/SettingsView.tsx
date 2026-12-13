"use client";

import { useEffect, useState } from "react";
import { api, isTauri } from "@/lib/api";
import { Logo, SunMascot } from "./Illustrations";
import { Rise } from "./ui";
import { useApp } from "./store";

export function SettingsView() {
  const { settings, saveSetting, refresh, toast } = useApp();
  const [focus, setFocus] = useState(settings.focus_minutes ?? "25");
  const [shortBreak, setShortBreak] = useState(settings.break_minutes ?? "5");
  const [longBreak, setLongBreak] = useState(settings.long_break_minutes ?? "15");
  const [url, setUrl] = useState(settings.calendar_url ?? "");
  const [testing, setTesting] = useState(false);
  const [calState, setCalState] = useState("");

  useEffect(() => {
    setFocus(settings.focus_minutes ?? "25");
    setShortBreak(settings.break_minutes ?? "5");
    setLongBreak(settings.long_break_minutes ?? "15");
    setUrl(settings.calendar_url ?? "");
  }, [settings]);

  const soundOn = settings.sound !== "off";

  const saveTimer = async () => {
    await Promise.all([
      saveSetting("focus_minutes", String(Math.max(1, Number(focus) || 25))),
      saveSetting("break_minutes", String(Math.max(1, Number(shortBreak) || 5))),
      saveSetting("long_break_minutes", String(Math.max(1, Number(longBreak) || 15))),
    ]);
    refresh();
    toast("Timer lengths saved");
  };

  const saveCalendar = async () => {
    await saveSetting("calendar_url", url.trim());
    toast(url.trim() ? "Calendar link saved" : "Calendar link cleared");
    refresh();
    setCalState("");
  };

  const testCalendar = async () => {
    setTesting(true);
    setCalState("");
    try {
      if (url.trim() !== (settings.calendar_url ?? "")) await saveSetting("calendar_url", url.trim());
      const events = await api.fetchCalendar();
      setCalState(`Link works. ${events.length} events found.`);
    } catch (e) {
      setCalState(String(e).replace(/^Error:\s*/, ""));
    } finally {
      setTesting(false);
    }
  };

  return (
    <>
      <Rise className="view-head">
        <div>
          <span className="eyebrow">Make it yours</span>
          <h1 className="title">Settings</h1>
          <p className="small muted" style={{ margin: "4px 0 0" }}>
            Small choices that shape the day.
          </p>
        </div>
      </Rise>

      <div className="stack" style={{ gap: 16 }}>
        <Rise className="card pad">
          <h3 style={{ fontSize: 18, marginBottom: 4 }}>🍅 Focus timer</h3>
          <div className="setting-row">
            <div>
              <div className="t">Focus length</div>
              <div className="d">Minutes in one focus block.</div>
            </div>
            <input
              className="input"
              type="number"
              min={1}
              max={120}
              style={{ width: 96 }}
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              onBlur={saveTimer}
            />
          </div>
          <div className="setting-row">
            <div>
              <div className="t">Short break</div>
              <div className="d">A quick rest between blocks.</div>
            </div>
            <input
              className="input"
              type="number"
              min={1}
              max={60}
              style={{ width: 96 }}
              value={shortBreak}
              onChange={(e) => setShortBreak(e.target.value)}
              onBlur={saveTimer}
            />
          </div>
          <div className="setting-row">
            <div>
              <div className="t">Long break</div>
              <div className="d">After four focus blocks.</div>
            </div>
            <input
              className="input"
              type="number"
              min={1}
              max={90}
              style={{ width: 96 }}
              value={longBreak}
              onChange={(e) => setLongBreak(e.target.value)}
              onBlur={saveTimer}
            />
          </div>
          <div className="setting-row">
            <div>
              <div className="t">Chime when a block ends</div>
              <div className="d">A soft two note sound.</div>
            </div>
            <button
              className={`btn sm${soundOn ? " teal" : ""}`}
              onClick={async () => {
                await saveSetting("sound", soundOn ? "off" : "on");
                toast(soundOn ? "Sound off" : "Sound on");
              }}
            >
              {soundOn ? "On" : "Off"}
            </button>
          </div>
        </Rise>

        <Rise className="card pad">
          <div className="spread" style={{ marginBottom: 6 }}>
            <h3 style={{ fontSize: 18 }}>📅 Google Calendar</h3>
            {settings.calendar_url && <span className="pill done">Linked</span>}
          </div>
          <p className="small muted" style={{ marginTop: 0, maxWidth: 620 }}>
            Daylight reads events from a private calendar link. You stay signed in to nothing, and no
            password leaves this computer.
          </p>
          <ol className="small" style={{ margin: "0 0 12px", paddingLeft: 20, color: "var(--ink-2)", maxWidth: 620 }}>
            <li>Open Google Calendar on the web.</li>
            <li>
              Click <strong>Settings</strong>, then the calendar name under <strong>Settings for my calendars</strong>.
            </li>
            <li>
              Scroll to <strong>Secret address in iCal format</strong> and copy the link.
            </li>
            <li>Paste the link below and press Save.</li>
          </ol>
          <div className="row cal-url-row" style={{ gap: 8 }}>
            <input
              className="input"
              placeholder="https://calendar.google.com/calendar/ical/…/basic.ics"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              spellCheck={false}
            />
            <button className="btn primary" onClick={saveCalendar}>
              Save
            </button>
            <button className="btn" onClick={testCalendar} disabled={testing || !url.trim()}>
              {testing ? "Testing…" : "Test"}
            </button>
          </div>
          {calState && (
            <p className="tiny" style={{ marginTop: 8, fontWeight: 700, color: calState.startsWith("Link works") ? "#20733b" : "#c8402a" }}>
              {calState}
            </p>
          )}
          <p className="tiny muted" style={{ marginTop: 8 }}>
            Google must allow the link to be read. If the test fails, make sure the calendar is not
            restricted and the link ends with <code>.ics</code>.
          </p>
        </Rise>

        <Rise className="card pad">
          <h3 style={{ fontSize: 18, marginBottom: 4 }}>💾 Your data</h3>
          <div className="setting-row">
            <div>
              <div className="t">Where it lives</div>
              <div className="d">
                {isTauri()
                  ? "A small SQLite file in your Windows app data folder (com.daylight.app). It stays on this computer."
                  : "Browser preview mode: data is kept in this browser’s local storage."}
              </div>
            </div>
          </div>
          <div className="setting-row">
            <div>
              <div className="t">Backup</div>
              <div className="d">Copy the daylight.db file from that folder to keep a safe copy.</div>
            </div>
            <button className="icon-btn" onClick={() => refresh()} title="Reload data">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M13 8a5 5 0 11-1.6-3.7M13 2v3h-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </Rise>

        <Rise className="card pad" style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <SunMascot size={92} mood="proud" />
          <div>
            <div className="row" style={{ gap: 8 }}>
              <Logo size={26} />
              <h3 style={{ fontSize: 17 }}>Daylight 1.0</h3>
            </div>
            <p className="small muted" style={{ margin: "4px 0 0" }}>
              A quiet place for todos, routines, focus and the calendar. Made to be opened every morning.
            </p>
          </div>
        </Rise>
      </div>
    </>
  );
}
