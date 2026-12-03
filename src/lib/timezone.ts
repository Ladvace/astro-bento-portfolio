export const MINUTES_PER_DAY = 24 * 60;

function zonedParts(timezone: string, date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
    timeZone: timezone,
  }).formatToParts(date);
  const valueOf = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  return {
    year: valueOf("year"),
    month: valueOf("month"),
    day: valueOf("day"),
    hour: valueOf("hour"),
    minute: valueOf("minute"),
  };
}

export function minutesIntoDay(timezone: string, date: Date): number {
  const { hour, minute } = zonedParts(timezone, date);
  return hour * 60 + minute;
}

export function dayOfYear(timezone: string, date: Date): number {
  const { year, month, day } = zonedParts(timezone, date);
  return (Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 0)) / 86_400_000;
}

export function utcOffsetMinutes(timezone: string, date: Date): number {
  const { year, month, day, hour, minute } = zonedParts(timezone, date);
  const wallClock = Date.UTC(year, month - 1, day, hour, minute);
  const wholeMinute = date.getTime() - (date.getTime() % 60_000);
  return Math.round((wallClock - wholeMinute) / 60_000);
}

export function formatTimeIn(
  timezone: string,
  date: Date,
  hour12: boolean,
  locale = "en-US",
): string {
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12,
    timeZone: timezone,
  }).format(date);
}

export function getTimezoneAbbreviation(
  timezone: string,
  date = new Date(),
): string {
  const zoneName = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    timeZoneName: "short",
  })
    .formatToParts(date)
    .find((part) => part.type === "timeZoneName");
  return zoneName?.value ?? timezone.split("/").pop() ?? timezone;
}
