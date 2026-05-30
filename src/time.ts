import { DateTime } from "luxon";
import { badRequest } from "./errors";

export function localIntervalToUtc(localStart: string, localEnd: string, timezone: string) {
  const start = DateTime.fromISO(localStart, { zone: timezone });
  const end = DateTime.fromISO(localEnd, { zone: timezone });

  if (!start.isValid || !end.isValid) {
    throw badRequest("Invalid local session time");
  }

  if (end <= start) {
    throw badRequest("Session end time must be after start time");
  }

  return {
    startsAt: start.toUTC().toISO(),
    endsAt: end.toUTC().toISO(),
    localStart: start.toFormat("yyyy-MM-dd'T'HH:mm:ss"),
    localEnd: end.toFormat("yyyy-MM-dd'T'HH:mm:ss")
  };
}

export function toLocal(iso: string | Date, timezone: string) {
  return DateTime.fromJSDate(iso instanceof Date ? iso : new Date(iso), { zone: "utc" })
    .setZone(timezone)
    .toISO({ suppressMilliseconds: true });
}
