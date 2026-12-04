import type { LadderPlayer } from "./types";

/** Normalize Riot ID parts for flexible matching. */
export function parseRiotId(raw: string): { gameName: string; tag: string | null } {
  const trimmed = raw.trim();
  const hash = trimmed.lastIndexOf("#");
  if (hash === -1) {
    return { gameName: trimmed, tag: null };
  }
  return {
    gameName: trimmed.slice(0, hash).trim(),
    tag: trimmed.slice(hash + 1).trim(),
  };
}

function norm(s: string): string {
  return s.normalize("NFKC").trim().toLowerCase();
}

/**
 * Match focus player flexibly:
 * - exact GameName#TAG (case-insensitive)
 * - game name only if unique
 * - tag optional / case-insensitive
 */
export function findFocusPlayer(
  players: LadderPlayer[],
  focusRiotName: string
): LadderPlayer | null {
  const { gameName, tag } = parseRiotId(focusRiotName);
  if (!gameName) return null;

  const g = norm(gameName);
  const t = tag ? norm(tag) : null;

  const exact = players.filter(
    (p) => norm(p.nick) === g && (t == null || norm(p.tag) === t)
  );
  if (exact.length === 1) return exact[0];
  if (exact.length > 1 && t != null) {
    return exact.find((p) => norm(p.tag) === t) ?? exact[0];
  }

  // Partial: game name contains / equals ignoring spaces
  const compact = g.replace(/\s+/g, "");
  const fuzzy = players.filter((p) => {
    const nick = norm(p.nick);
    const nickCompact = nick.replace(/\s+/g, "");
    const nameOk = nick === g || nickCompact === compact;
    const tagOk = t == null || norm(p.tag) === t;
    return nameOk && tagOk;
  });
  if (fuzzy.length >= 1) return fuzzy[0];

  return null;
}

export function riotIdOf(p: LadderPlayer): string {
  return `${p.nick}#${p.tag}`;
}
