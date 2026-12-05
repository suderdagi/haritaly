/**
 * Calendar math in someone's own time zone, so a year or a month starts at their midnight rather than
 * at midnight in London: a place saved at 01:00 on New Year's Day in İstanbul belongs to the new year.
 */

/** Whether the runtime knows this IANA time zone name ("Europe/Istanbul", "America/New_York", "UTC"). */
export function isTimeZone(name: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

/** How far a time zone's clocks are ahead of UTC at a moment, in milliseconds (İstanbul: 3 hours). */
function offsetAt(moment: number, timeZone: string): number {
  const parts: Record<string, number> = {};
  for (const { type, value } of formatterFor(timeZone).formatToParts(new Date(moment))) {
    parts[type] = Number(value);
  }
  const wallClock = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return wallClock - (moment - (moment % 1000));
}

/**
 * The moment a month begins in a time zone. `month` counts from 0 and may run past 11 into the next year,
 * so `monthStart(2026, 12, zone)` is where 2026 ends.
 */
export function monthStart(year: number, month: number, timeZone: string): Date {
  const wallClock = Date.UTC(year, month, 1);
  // Read midnight as UTC and shift it by the zone's offset there; a second pass corrects the rare midnight
  // that falls on the other side of a clock change
  let moment = wallClock - offsetAt(wallClock, timeZone);
  moment = wallClock - offsetAt(moment, timeZone);
  return new Date(moment);
}
