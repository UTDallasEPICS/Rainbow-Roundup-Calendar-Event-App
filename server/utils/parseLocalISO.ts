import {
  TEXAS_TIME_ZONE,
  getTimeZoneAbbreviation,
} from "../../utils/eventTime";

/**
 * Formats a UTC datetime into readable date and time strings showing UTC
 * alongside Texas local time (CST/CDT via America/Chicago).
 */
export function parseLocalISO(datetime: string | Date): { date: string; time: string } {
  const date = datetime instanceof Date ? datetime : new Date(datetime);
  if (Number.isNaN(date.getTime())) {
    return { date: "", time: "" };
  }

  const formatDate = (timeZone: string) =>
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(date);

  const formatTime = (timeZone: string) => {
    const formatted = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
    return `${formatted} ${getTimeZoneAbbreviation(date, timeZone)}`;
  };

  const utcDate = formatDate("UTC");
  const texasDate = formatDate(TEXAS_TIME_ZONE);
  const formattedDate =
    utcDate === texasDate
      ? `${utcDate} (UTC)`
      : `${utcDate} (UTC) / ${texasDate} (${getTimeZoneAbbreviation(date, TEXAS_TIME_ZONE)})`;

  const formattedTime = `${formatTime("UTC")} (${formatTime(TEXAS_TIME_ZONE)})`;

  return {
    date: formattedDate,
    time: formattedTime,
  };
}
