import { localDate } from "./state";

export function asDay(key) {
  return new Date(key + "T12:00:00");
}

export function shiftDay(key, offset) {
  const date = asDay(key);
  date.setDate(date.getDate() + offset);
  return localDate(date);
}

export function scheduledFor(profile, date) {
  const change = profile.scheduleChanges?.[date];
  if (change) return change.skipped ? null : { ...change, date };
  if (!profile.sessionDate || date < profile.sessionDate) return null;
  const scheduled = profile.weekdays?.length
    ? profile.weekdays.includes(asDay(date).getDay())
    : date === profile.sessionDate;
  return scheduled
    ? { date, time: profile.sessionTime, center: profile.center }
    : null;
}

export function upcomingSession(profile, records, day) {
  const recordedToday = records.some(
    (row) => row.type === "dialysis" && row.date === day,
  );
  const from = recordedToday ? shiftDay(day, 1) : day;
  const changes = Object.keys(profile.scheduleChanges || {});
  const added = changes
    .filter((date) => date >= from && !profile.scheduleChanges[date].skipped)
    .sort()[0];
  let regular = null;
  if (profile.sessionDate) {
    const first = profile.sessionDate > from ? profile.sessionDate : from;
    // Every skipped occurrence can postpone the next weekly appointment by at most seven days.
    const limit = profile.weekdays?.length ? 7 * (changes.length + 1) : 1;
    for (let i = 0; i < limit; i++) {
      regular = scheduledFor(profile, shiftDay(first, i));
      if (regular) break;
    }
  }
  if (added && (!regular || added < regular.date))
    return scheduledFor(profile, added);
  return regular;
}

export function exportAppointment(event) {
  const date = event.date.replaceAll("-", "");
  const start = event.time
    ? "DTSTART:" + date + "T" + event.time.replace(":", "") + "00"
    : "DTSTART;VALUE=DATE:" + date;
  const stamp =
    new Date().toISOString().split(".")[0].replace(/[-:]/g, "") + "Z";
  const location = (event.center || "")
    .replace(/[\\;,]/g, "\\$&")
    .replace(/[\n\r]/g, " ");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//RenalMate//Calendar 1.1//ZH",
    "BEGIN:VEVENT",
    "UID:" + crypto.randomUUID() + "@renalmate",
    "DTSTAMP:" + stamp,
    start,
    "SUMMARY:透析安排",
    "LOCATION:" + location,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  const file = new Blob([lines.join("\r\n")], {
    type: "text/calendar;charset=utf-8",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = "透析安排-" + event.date + ".ics";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
