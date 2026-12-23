export const TEXAS_TIME_ZONE = "America/Chicago" as const;

export type EventInputTimeZone = "UTC" | typeof TEXAS_TIME_ZONE;

export const EVENT_TIME_ZONE_OPTIONS: ReadonlyArray<{
  value: EventInputTimeZone;
  label: string;
}> = [
  { value: "UTC", label: "UTC" },
  { value: TEXAS_TIME_ZONE, label: "Texas (CT)" },
];

function toValidDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getDatePartsInZone(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);

  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

function getZoneOffsetMs(date: Date, timeZone: string): number {
  const parts = getDatePartsInZone(date, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return asUtc - date.getTime();
}

/**
 * Returns the short timezone abbreviation (e.g. "UTC", "CST", "CDT") for a given instant.
 */
export function getTimeZoneAbbreviation(
  value: string | Date,
  timeZone: string,
): string {
  const date = toValidDate(value);
  if (!date) return timeZone === TEXAS_TIME_ZONE ? "CT" : "UTC";
  if (timeZone === "UTC") return "UTC";

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    timeZoneName: "short",
  }).formatToParts(date);

  return parts.find((part) => part.type === "timeZoneName")?.value ?? "CT";
}

/**
 * Formats a date/time in a specific timezone with its abbreviation (e.g. "Dec 21, 2026, 6:00 PM UTC").
 */
export function formatDateTimeInZone(
  value: string | Date | null | undefined,
  timeZone: string,
  includeYear = true,
): string {
  const date = toValidDate(value);
  if (!date) return "";

  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    ...(includeYear ? { year: "numeric" } : {}),
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  return `${formatted} ${getTimeZoneAbbreviation(date, timeZone)}`;
}

/**
 * Formats only the time portion in a specific timezone with its abbreviation.
 */
export function formatTimeInZone(
  value: string | Date | null | undefined,
  timeZone: string,
): string {
  const date = toValidDate(value);
  if (!date) return "";

  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);

  return `${formatted} ${getTimeZoneAbbreviation(date, timeZone)}`;
}

/**
 * Formats a single instant showing UTC first, followed by Texas local time (CST/CDT).
 */
export function formatEventDateTimeDual(
  value: string | Date | null | undefined,
  includeYear = true,
): string {
  const date = toValidDate(value);
  if (!date) return "";

  const utc = formatDateTimeInZone(date, "UTC", includeYear);
  const texas = formatDateTimeInZone(date, TEXAS_TIME_ZONE, includeYear);
  return `${utc} (${texas})`;
}

/**
 * Formats a time-only value showing UTC first, followed by Texas local time (CST/CDT).
 */
export function formatEventTimeDual(
  value: string | Date | null | undefined,
): string {
  const date = toValidDate(value);
  if (!date) return "";

  const utc = formatTimeInZone(date, "UTC");
  const texas = formatTimeInZone(date, TEXAS_TIME_ZONE);
  return `${utc} (${texas})`;
}

/**
 * Formats an event start/end range in both UTC and Texas local time (CST/CDT).
 */
export function formatEventRangeDual(
  start: string | Date | null | undefined,
  end: string | Date | null | undefined,
): { utc: string; texas: string } {
  const startDate = toValidDate(start);
  const endDate = toValidDate(end);
  if (!startDate) return { utc: "", texas: "" };

  const formatSingle = (zone: string) => {
    const startText = formatDateTimeInZone(startDate, zone, true);
    if (!endDate) return startText;
    const endText = formatDateTimeInZone(endDate, zone, true);
    return `${startText} – ${endText}`;
  };

  return {
    utc: formatSingle("UTC"),
    texas: formatSingle(TEXAS_TIME_ZONE),
  };
}

/**
 * Converts a UTC instant (ISO string or Date) to a "YYYY-MM-DDTHH:mm" string
 * for an HTML `<input type="datetime-local">` interpreted in `timeZone`.
 */
export function toDateTimeLocalInput(
  value: string | Date | null | undefined,
  timeZone: EventInputTimeZone = "UTC",
): string {
  const date = toValidDate(value);
  if (!date) return "";

  const parts = getDatePartsInZone(date, timeZone);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`;
}

/**
 * Converts a `<input type="datetime-local">` value ("YYYY-MM-DDTHH:mm")
 * interpreted in `timeZone` ("UTC" or "America/Chicago") into a UTC ISO string.
 */
export function parseDateTimeLocalToUtcISO(
  localValue: string,
  timeZone: EventInputTimeZone = "UTC",
): string | null {
  if (!localValue) return null;

  const match = localValue.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/,
  );
  if (!match) {
    const parsed = new Date(localValue);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }

  const [, y, m, d, hh, mm, ss = "00"] = match;
  const naiveUtcMs = Date.UTC(
    Number(y),
    Number(m) - 1,
    Number(d),
    Number(hh),
    Number(mm),
    Number(ss),
  );

  if (timeZone === "UTC") {
    return new Date(naiveUtcMs).toISOString();
  }

  // Two-pass offset lookup so DST transitions resolve accurately.
  const firstGuess = new Date(naiveUtcMs);
  const offset1 = getZoneOffsetMs(firstGuess, timeZone);
  const secondGuess = new Date(naiveUtcMs - offset1);
  const offset2 = getZoneOffsetMs(secondGuess, timeZone);
  return new Date(naiveUtcMs - offset2).toISOString();
}
