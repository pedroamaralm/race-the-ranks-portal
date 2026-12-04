import { getCachedPortal, setCachedPortal } from "@/lib/portal-cache";
import { buildPortalPayload, resolveFocusName } from "@/lib/portal";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;
/** Hosted runtimes may cut long fan-outs; keep under a hard budget. */
export const maxDuration = 60;

const ROUTE_BUDGET_MS = 45_000;

/**
 * Proxy + aggregator for Race The Ranks BR advanced ladder.
 * Official API CORS only allows br.racetoranks.com — browser must hit this route.
 */
export async function GET(req: NextRequest) {
  const focus = resolveFocusName(req.nextUrl.searchParams.get("focus"));

  try {
    const cached = getCachedPortal(focus);
    if (cached) {
      return NextResponse.json(cached, {
        headers: {
          "Cache-Control": "private, max-age=30",
          "X-Portal-Cache": "hit",
        },
      });
    }

    const payload = await Promise.race([
      buildPortalPayload(focus),
      new Promise<never>((_, reject) => {
        setTimeout(
          () =>
            reject(
              new Error(
                `Tempo esgotado ao agregar ladder (${ROUTE_BUDGET_MS / 1000}s)`
              )
            ),
          ROUTE_BUDGET_MS
        );
      }),
    ]);

    setCachedPortal(focus, payload);

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "private, max-age=30",
        "X-Portal-Cache": "miss",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    return NextResponse.json(
      { error: "Falha ao buscar ladder", detail: message },
      { status: 502 }
    );
  }
}
