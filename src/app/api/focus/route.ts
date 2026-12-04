import { DEFAULT_FOCUS, resolveFocusName } from "@/lib/portal";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Returns the configured default focus Riot nick. */
export async function GET() {
  return NextResponse.json({
    focus: resolveFocusName(),
    default: DEFAULT_FOCUS,
    env: Boolean(process.env.FOCUS_RIOT_NAME || process.env.NEXT_PUBLIC_FOCUS_RIOT_NAME),
  });
}
