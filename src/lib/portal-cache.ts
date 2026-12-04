import type { PortalPayload } from "./types";

const TTL_MS = 30_000;

type CacheEntry = {
  expiresAt: number;
  payload: PortalPayload;
};

const cache = new Map<string, CacheEntry>();

function keyFor(focus: string) {
  return focus.trim().toLowerCase();
}

export function getCachedPortal(focus: string): PortalPayload | null {
  const entry = cache.get(keyFor(focus));
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(keyFor(focus));
    return null;
  }
  return entry.payload;
}

export function setCachedPortal(focus: string, payload: PortalPayload) {
  cache.set(keyFor(focus), {
    expiresAt: Date.now() + TTL_MS,
    payload,
  });
}
