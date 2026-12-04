import type { LadderPage, LadderPlayer, LadderSummary, LadderType } from "./types";

const API_BASE = "https://api.racetoranks.com";

async function rtrFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": "race-ranks-portal/1.0 (+personal tracker)",
      "X-Region": "br",
    },
    // Always fresh for ladder — caching handled at route level briefly
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`RTR API ${path} → ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchSummary(): Promise<LadderSummary> {
  return rtrFetch<LadderSummary>("/ladder/summary");
}

export async function fetchLadderPage(
  type: LadderType,
  page: number
): Promise<LadderPage> {
  return rtrFetch<LadderPage>(`/ladder?type=${type}&page=${page}`);
}

/** Paginate all alive players for a ladder (25/page on official API). */
export async function fetchAllLadderPlayers(
  type: LadderType
): Promise<LadderPlayer[]> {
  const first = await fetchLadderPage(type, 1);
  const players = [...first.data];
  const pages = first.totalPages;
  if (pages <= 1) return players;

  const rest = await Promise.all(
    Array.from({ length: pages - 1 }, (_, i) =>
      fetchLadderPage(type, i + 2)
    )
  );
  for (const page of rest) {
    players.push(...page.data);
  }
  return players;
}
