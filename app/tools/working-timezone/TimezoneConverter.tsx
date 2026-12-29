"use client";

import { useState, useSyncExternalStore } from "react";
import { Field } from "@/components/Field";

type Zone = { label: string; value: string | number };

const aliases: Zone[] = [
  { label: "UTC / GMT", value: "UTC" },
  { label: "WIB (GMT+7) · Jakarta", value: "Asia/Jakarta" },
  { label: "WITA (GMT+8) · Makassar", value: "Asia/Makassar" },
  { label: "WIT (GMT+9) · Jayapura", value: "Asia/Jayapura" },
  { label: "PST / PDT · Pacific Time", value: "America/Los_Angeles" },
  { label: "MST / MDT · Mountain Time", value: "America/Denver" },
  { label: "CST / CDT · Central Time", value: "America/Chicago" },
  { label: "EST / EDT · Eastern Time", value: "America/New_York" },
  { label: "BST · British Time", value: "Europe/London" },
  { label: "CET / CEST · Central Europe", value: "Europe/Paris" },
  { label: "EET / EEST · Eastern Europe", value: "Europe/Helsinki" },
  { label: "IST (GMT+5:30) · India", value: "Asia/Kolkata" },
  { label: "JST (GMT+9) · Japan", value: "Asia/Tokyo" },
  { label: "KST (GMT+9) · Korea", value: "Asia/Seoul" },
  { label: "AEST / AEDT · Sydney", value: "Australia/Sydney" },
  { label: "NZST / NZDT · Auckland", value: "Pacific/Auckland" },
];

const fixedZones: Zone[] = Array.from({ length: 27 }, (_, index) => index - 12).map((offset) => ({
  label: `GMT${offset >= 0 ? "+" : ""}${offset}`,
  value: offset * 60,
}));

const zones = [...aliases, ...fixedZones];

function offsetAt(date: Date, timeZone: string) {
  const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
    .formatToParts(date)
    .find((item) => item.type === "timeZoneName")?.value;
  const match = part?.match(/GMT([+-])(\d{2}):?(\d{2})?/);
  if (!match) return 0;
  return (match[1] === "-" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3] || 0));
}

function toInstant(date: string, time: string, zone: Zone) {
  const wallTime = Date.parse(`${date}T${time}:00Z`);
  if (typeof zone.value === "number") return new Date(wallTime - zone.value * 60000);

  let instant = new Date(wallTime - offsetAt(new Date(wallTime), zone.value) * 60000);
  instant = new Date(wallTime - offsetAt(instant, zone.value) * 60000);
  return instant;
}

function formatTime(instant: Date, zone: Zone) {
  if (typeof zone.value === "number") {
    return `${new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(instant.getTime() + zone.value * 60000))} (${zone.label})`;
  }

  return new Intl.DateTimeFormat("en-US", {
    timeZone: zone.value,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short",
  }).format(instant);
}

function addDay(date: string) {
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return next.toISOString().slice(0, 10);
}

function durationLabel(milliseconds: number) {
  const minutes = Math.round(milliseconds / 60000);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

const noSubscription = () => () => {};
const today = () => new Date().toISOString().slice(0, 10);

function ZoneOptions() {
  return zones.map((zone) => <option key={zone.label} value={zone.value}>{zone.label}</option>);
}

export function TimezoneConverter() {
  const defaultDate = useSyncExternalStore(noSubscription, today, () => "");
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("17:00");
  const [from, setFrom] = useState("Asia/Jakarta");
  const [to, setTo] = useState("America/Los_Angeles");
  const date = pickedDate ?? defaultDate;

  const source = zones.find((zone) => zone.value.toString() === from) || aliases[1];
  const target = zones.find((zone) => zone.value.toString() === to) || aliases[4];
  const endDate = date && end <= start ? addDay(date) : date;
  const startInstant = date ? toInstant(date, start, source) : null;
  const endInstant = date ? toInstant(endDate, end, source) : null;
  const duration = startInstant && endInstant ? endInstant.getTime() - startInstant.getTime() : 0;

  return (
    <div className="two-up">
      <div className="panel">
        <div className="field-grid">
          <Field id="date" label="Date">
            <input id="date" className="control" type="date" value={date} onChange={(event) => setPickedDate(event.target.value)} />
          </Field>
        </div>
        <div className="field-grid">
          <Field id="start" label="Start">
            <input id="start" className="control" type="time" value={start} onChange={(event) => setStart(event.target.value)} />
          </Field>
          <Field id="end" label="End">
            <input id="end" className="control" type="time" value={end} onChange={(event) => setEnd(event.target.value)} />
          </Field>
        </div>
        <div className="field-grid">
          <Field id="from" label="From">
            <select id="from" className="control" value={from} onChange={(event) => setFrom(event.target.value)}><ZoneOptions /></select>
          </Field>
          <Field id="to" label="To">
            <select id="to" className="control" value={to} onChange={(event) => setTo(event.target.value)}><ZoneOptions /></select>
          </Field>
        </div>
      </div>
      <section className="panel panel-ink ink-grid timezone-result" aria-live="polite">
        <h2 className="mono-tag signal-tag">Converted working window</h2>
        {startInstant && endInstant && duration > 0 ? (
          <>
            <p className="display-s">{formatTime(startInstant, target)}</p>
            <p className="body-s">to</p>
            <p className="display-s">{formatTime(endInstant, target)}</p>
            <p className="body-s timezone-note">
              Duration: {durationLabel(duration)}. {source.label} to {target.label}.
            </p>
          </>
        ) : (
          <p className="body-s">Choose a date, a start time and an end time.</p>
        )}
      </section>
    </div>
  );
}
