import { buildPortalPayload } from "@/lib/portal";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Proxy + aggregator for Race The Ranks BR advanced ladder.
 * Official API CORS only allows br.racetoranks.com — browser must hit this route.
 */
export async function GET(req: NextRequest) {
  try {
    const focus = req.nextUrl.searchParams.get("focus");
    const payload = await buildPortalPayload(focus);
    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "private, max-age=30",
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
