import type { LadderPage, LadderPlayer, LadderSummary, LadderType } from "./types";

const API_BASE = "https://api.racetoranks.com";
const REQUEST_TIMEOUT_MS = 8_000;
const MAX_RETRIES = 1;
const PAGE_CONCURRENCY = 3;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function rtrFetch<T>(path: string): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        headers: {
          Accept: "application/json",
          "User-Agent": "race-ranks-portal/1.0 (+personal tracker)",
          "X-Region": "br",
        },
        cache: "no-store",
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`RTR API ${path} → ${res.status}`);
      }
      return (await res.json()) as T;
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        lastError = new Error(`RTR API ${path} → timeout (${REQUEST_TIMEOUT_MS}ms)`);
      } else {
        lastError = err instanceof Error ? err : new Error(String(err));
      }
      if (attempt < MAX_RETRIES) {
        await sleep(250 * (attempt + 1));
        continue;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError ?? new Error(`RTR API ${path} → falha`);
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

/** Run async tasks with a fixed concurrency ceiling. */
async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];
  const results = new Array<R>(items.length);
  let next = 0;

  async function run() {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      results[i] = await worker(items[i]);
    }
  }

  const runners = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => run()
  );
  await Promise.all(runners);
  return results;
}

/**
 * Paginate all alive players for a ladder (25/page on official API).
 * Uses bounded concurrency — unbounded Promise.all can hang/exhaust
 * in hosted runtimes with limited outbound sockets.
 */
export async function fetchAllLadderPlayers(
  type: LadderType
): Promise<LadderPlayer[]> {
  const first = await fetchLadderPage(type, 1);
  const players = [...first.data];
  const pages = first.totalPages;
  if (pages <= 1) return players;

  const pageNumbers = Array.from({ length: pages - 1 }, (_, i) => i + 2);
  const rest = await mapPool(pageNumbers, PAGE_CONCURRENCY, (page) =>
    fetchLadderPage(type, page)
  );
  for (const page of rest) {
    players.push(...page.data);
  }
  return players;
}
