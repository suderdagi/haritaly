/**
 * Which year the profile looks back on: the one ending, through December, and the one that just ended,
 * through January. The rest of the time there is no year in review.
 */
export function recapYearFor(now: Date): number | null {
  if (now.getMonth() === 11) return now.getFullYear();
  if (now.getMonth() === 0) return now.getFullYear() - 1;
  return null;
}

/** The month with the most places saved, the earlier of two equal ones; null for an empty year */
export function busiestMonth(months: number[]): number | null {
  let busiest: number | null = null;
  months.forEach((count, month) => {
    if (count > 0 && (busiest === null || count > months[busiest])) busiest = month;
  });
  return busiest;
}

/**
 * How many places one dot stands for in the month chart, so the busiest month fits in `maxDots` dots:
 * 1 up to 12 places a month, 2 up to 24 and so on.
 */
export function placesPerDot(months: number[], maxDots = 12): number {
  return Math.max(1, Math.ceil(Math.max(0, ...months) / maxDots));
}
