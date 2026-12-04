/**
 * Official Race The Ranks BR cut schedule (America/Sao_Paulo).
 * Competition day 1 = 02/12/2026.
 *
 * Cut size among alive N matches the official API `nextCutHit`:
 *   cutHit = floor(N * cutPercent / 100)
 *   safeCount = N - cutHit
 *   cutLinePosition = safeCount  (last position still in zona segura)
 *
 * Verified 04/12/2026 against /ladder/summary for all four ladders.
 */

export const COMPETITION_START_DATE = "2026-12-02"; // BRT calendar day 1
export const FINAL_DAY = 14;

/** Cut % of alive players who lose 1 life (days 4–13). Days 1–3 = 0. */
export const CUT_PERCENT_BY_DAY: Record<number, number> = {
  1: 0,
  2: 0,
  3: 0,
  4: 45,
  5: 47,
  6: 49,
  7: 51,
  8: 53,
  9: 55,
  10: 57,
  11: 59,
  12: 61,
  13: 63,
  14: 0, // final snapshot, not a %-cut
};

export const CUT_FORMULA =
  "cutHit = floor(N * cutPercent / 100); safeCount = N - cutHit; cutLinePosition = safeCount (matches api.racetoranks.com nextCutHit)";

const BRT = "America/Sao_Paulo";

/** Calendar date YYYY-MM-DD in BRT for competition day (1-based). */
export function calendarDateForDay(day: number): string {
  const start = new Date(`${COMPETITION_START_DATE}T12:00:00-03:00`);
  start.setDate(start.getDate() + (day - 1));
  return start.toLocaleDateString("en-CA", { timeZone: BRT });
}

export function computeCutCounts(alive: number, cutPercent: number) {
  const cutHit = Math.floor((alive * cutPercent) / 100);
  const safeCount = alive - cutHit;
  return { cutHit, safeCount, cutLinePosition: safeCount };
}

/**
 * Next cut / final snapshot datetime in BRT.
 * Cuts days 4–13 and final day 14: 19:00 America/Sao_Paulo.
 * Days 1–3: no cut — returns first cut (day 4 @ 05/12 19:00 BRT).
 */
export function nextCutInstant(competitionDay: number, now = new Date()): Date | null {
  if (competitionDay > 14) return null;

  // Warmup: always point at first cut (day 4)
  if (competitionDay < 4) {
    return cutDateTimeForDay(4);
  }

  // Cut days 4–13: if before 19:00 today → today's cut; else next day (or final)
  if (competitionDay <= 13) {
    const todayCut = cutDateTimeForDay(competitionDay);
    if (now.getTime() < todayCut.getTime()) return todayCut;
    const next = competitionDay + 1;
    return next <= 14 ? cutDateTimeForDay(next) : null;
  }

  // Day 14 final snapshot
  const finalSnap = cutDateTimeForDay(14);
  return now.getTime() < finalSnap.getTime() ? finalSnap : null;
}

function cutDateTimeForDay(day: number): Date {
  const date = calendarDateForDay(day);
  // 19:00 BRT = -03:00
  return new Date(`${date}T19:00:00-03:00`);
}

export function cutLabelForDay(day: number): string {
  if (day <= 3) return "Sem corte (aquecimento)";
  if (day === 14) return "Snapshot final — 19:00 BRT";
  if (day >= 4 && day <= 13) {
    const pct = CUT_PERCENT_BY_DAY[day] ?? 0;
    return `Corte dia ${day} — ${pct}% perdem 1 vida · 19:00 BRT`;
  }
  return "Competição encerrada";
}

export function formatCountdown(target: Date, now = new Date()): string {
  const ms = target.getTime() - now.getTime();
  if (ms <= 0) return "agora";
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
