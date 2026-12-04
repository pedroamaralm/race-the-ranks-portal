"use client";

import { formatCountdown } from "@/lib/cuts";
import { useEffect, useState } from "react";

export function Countdown({ targetIso }: { targetIso: string | null }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!targetIso) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  if (!targetIso) return <span className="tabular-nums">—</span>;

  const label = formatCountdown(new Date(targetIso), new Date(now));
  return (
    <span className="tabular-nums tracking-tight" suppressHydrationWarning>
      {label}
    </span>
  );
}
