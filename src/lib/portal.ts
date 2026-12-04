import {
  CUT_FORMULA,
  CUT_PERCENT_BY_DAY,
  calendarDateForDay,
  computeCutCounts,
  cutLabelForDay,
  nextCutInstant,
} from "./cuts";
import { findFocusPlayer, riotIdOf } from "./focus";
import { fetchAllLadderPlayers, fetchSummary } from "./rtr-api";
import type { CutInfo, FocusInfo, PortalPayload } from "./types";

export const DEFAULT_FOCUS = "SoloQ Tsu Vrau#br1";
export const LADDER_TYPE = "advanced" as const;

export function resolveFocusName(override?: string | null): string {
  return (
    override?.trim() ||
    process.env.FOCUS_RIOT_NAME?.trim() ||
    process.env.NEXT_PUBLIC_FOCUS_RIOT_NAME?.trim() ||
    DEFAULT_FOCUS
  );
}

export async function buildPortalPayload(
  focusOverride?: string | null
): Promise<PortalPayload> {
  const focusQuery = resolveFocusName(focusOverride);
  const [summary, players] = await Promise.all([
    fetchSummary(),
    fetchAllLadderPlayers(LADDER_TYPE),
  ]);

  const aliveEntry = summary.ladders.find((l) => l.ladderType === LADDER_TYPE);
  const alive = aliveEntry?.alive ?? players.filter((p) => p.lives >= 1).length;
  const competitionDay = summary.day;
  const cutPercent =
    summary.nextCutPercent ?? CUT_PERCENT_BY_DAY[competitionDay] ?? 0;
  const safePercent = 100 - cutPercent;

  // Prefer API nextCutHit when present (authoritative); else local floor formula
  const local = computeCutCounts(alive, cutPercent);
  const cutHit = aliveEntry?.nextCutHit ?? local.cutHit;
  const safeCount = alive - cutHit;
  const cutLinePosition = safeCount;

  const nextCut = nextCutInstant(competitionDay);
  const cut: CutInfo = {
    competitionDay,
    calendarDate: calendarDateForDay(competitionDay),
    cutPercent,
    safePercent,
    alive,
    cutHit,
    safeCount,
    cutLinePosition,
    formula: CUT_FORMULA,
    cutEnabled: summary.cutEnabled,
    nextCutAtIso: nextCut ? nextCut.toISOString() : null,
    nextCutLabel: cutLabelForDay(
      competitionDay < 4 ? 4 : competitionDay <= 13 ? competitionDay : 14
    ),
  };

  const player = findFocusPlayer(players, focusQuery);
  let focus: FocusInfo;
  if (!player) {
    focus = {
      riotId: focusQuery,
      found: false,
      player: null,
      marginVsCut: null,
      status: "not_found",
    };
  } else if (player.lives <= 0 || player.eliminatedAt) {
    focus = {
      riotId: riotIdOf(player),
      found: true,
      player,
      marginVsCut: null,
      status: "eliminated",
    };
  } else {
    const margin = cutLinePosition - player.position; // >=0 above/at cut (safe)
    const status: FocusInfo["status"] =
      cutPercent === 0 && !summary.cutEnabled
        ? player.zone === "danger"
          ? "danger"
          : "safe"
        : player.position <= cutLinePosition
          ? "safe"
          : "danger";
    focus = {
      riotId: riotIdOf(player),
      found: true,
      player,
      marginVsCut: margin,
      status,
    };
  }

  return {
    summary,
    players,
    cut,
    focus,
    fetchedAt: new Date().toISOString(),
    focusQuery,
  };
}
