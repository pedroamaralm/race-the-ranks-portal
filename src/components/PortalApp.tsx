"use client";

import { Countdown } from "@/components/Countdown";
import { formatBRT, formatTier } from "@/lib/format";
import type { LadderPlayer, PortalPayload } from "@/lib/types";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";

const DEFAULT_FOCUS =
  process.env.NEXT_PUBLIC_FOCUS_RIOT_NAME?.trim() || "SoloQ Tsu Vrau#br1";
const CLIENT_TIMEOUT_MS = 35_000;

function livesDots(lives: number) {
  return Array.from({ length: 3 }, (_, i) => (
    <span
      key={i}
      className={`inline-block h-2 w-2 rounded-sm ${
        i < lives ? "bg-life" : "bg-ink-700"
      }`}
      aria-hidden
    />
  ));
}

export function PortalApp() {
  const [focusInput, setFocusInput] = useState(DEFAULT_FOCUS);
  const [activeFocus, setActiveFocus] = useState(DEFAULT_FOCUS);
  const [data, setData] = useState<PortalPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pending, startTransition] = useTransition();

  const load = useCallback(async (focus: string) => {
    setError(null);
    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
    try {
      const q = encodeURIComponent(focus.trim());
      const res = await fetch(`/api/ladder?focus=${q}`, {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          body.detail || body.error || "Falha ao carregar ladder"
        );
      }
      const json = (await res.json()) as PortalPayload;
      startTransition(() => {
        setData(json);
        setActiveFocus(focus.trim());
      });
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") {
        setError(
          "Falha ao carregar: a requisição demorou demais. Tente novamente."
        );
      } else {
        setError(
          e instanceof Error
            ? `Falha ao carregar: ${e.message}`
            : "Falha ao carregar"
        );
      }
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(DEFAULT_FOCUS);
  }, [load]);

  useEffect(() => {
    const id = setInterval(() => void load(activeFocus), 60_000);
    return () => clearInterval(id);
  }, [activeFocus, load]);

  useEffect(() => {
    if (!data?.focus.found) return;
    const el = document.getElementById("focus-row");
    if (el) {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [data?.focus.found, data?.focus.player?.position]);

  const focusPlayer = data?.focus.player ?? null;
  const cut = data?.cut;

  const rows = useMemo(() => {
    if (!data) return [] as Array<
      | { kind: "player"; player: LadderPlayer }
      | { kind: "cut"; position: number }
    >;
    const out: Array<
      | { kind: "player"; player: LadderPlayer }
      | { kind: "cut"; position: number }
    > = [];
    const line = data.cut.cutLinePosition;
    for (const p of data.players) {
      if (p.position === line + 1 && line > 0) {
        out.push({ kind: "cut", position: line });
      }
      out.push({ kind: "player", player: p });
    }
    return out;
  }, [data]);

  const marginText = (() => {
    if (!data?.focus.found || data.focus.marginVsCut == null) return null;
    const m = data.focus.marginVsCut;
    if (m > 0) return `${m} posições acima da linha`;
    if (m === 0) return "Na última posição segura";
    return `${Math.abs(m)} posições abaixo da linha`;
  })();

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <div className="pointer-events-none absolute inset-0 bg-arena" aria-hidden />
      <div className="pointer-events-none absolute -top-32 right-0 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />
      <div className="pointer-events-none absolute top-40 -left-20 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />

      <header className="relative z-10 border-b border-white/10 bg-ink-950/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-display text-xs uppercase tracking-[0.25em] text-cyan-300/80">
              Race The Ranks Brasil
            </p>
            <h1 className="font-display text-3xl uppercase leading-none tracking-wide text-white sm:text-4xl">
              Portal Avançado
            </h1>
            <p className="mt-1 max-w-xl text-sm text-ink-300">
              Ladder ao vivo · foco em você · linha de corte oficial do dia
            </p>
          </div>
          <form
            className="flex w-full max-w-md gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void load(focusInput);
            }}
          >
            <label className="sr-only" htmlFor="focus">
              Riot ID em foco
            </label>
            <input
              id="focus"
              value={focusInput}
              onChange={(e) => setFocusInput(e.target.value)}
              placeholder="GameName#TAG"
              className="min-w-0 flex-1 rounded-md border border-white/15 bg-ink-900/80 px-3 py-2 text-sm text-white outline-none ring-cyan-400/40 placeholder:text-ink-500 focus:ring-2"
            />
            <button
              type="submit"
              className="shrink-0 rounded-md bg-cyan-400 px-3 py-2 text-sm font-semibold text-ink-950 transition hover:bg-cyan-300"
            >
              Focar
            </button>
          </form>
        </div>
      </header>

      {focusPlayer && cut && (
        <div className="sticky top-0 z-30 border-b border-amber-400/25 bg-ink-950/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-xs sm:text-sm">
            <span className="font-display text-base tracking-wide text-amber-300">
              {focusPlayer.nick}
              <span className="text-ink-500">#{focusPlayer.tag}</span>
            </span>
            <span className="text-ink-300">
              #{focusPlayer.position} · {focusPlayer.lives}/3 vidas ·{" "}
              {formatTier(focusPlayer.tier, focusPlayer.rank)} · {focusPlayer.leaguePoints} LP
            </span>
            <span
              className={`ml-auto font-semibold ${
                (data?.focus.marginVsCut ?? 0) >= 0 ? "text-safe" : "text-danger"
              }`}
            >
              Corte #{cut.cutLinePosition}
              {marginText ? ` · ${marginText}` : ""}
            </span>
          </div>
        </div>
      )}

      <main className="relative z-10 mx-auto max-w-6xl px-4 py-6 sm:py-8">
        {error && (
          <div
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-red-100"
            role="alert"
          >
            <p>{error}</p>
            <button
              type="button"
              onClick={() => void load(activeFocus)}
              disabled={loading}
              className="shrink-0 rounded-md border border-red-200/40 bg-red-500/20 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-red-50 transition hover:bg-red-500/30 disabled:opacity-50"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {/* Hero: focus + cut */}
        <section className="animate-rise grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <article className="relative overflow-hidden rounded-xl border border-amber-400/30 bg-gradient-to-br from-ink-900 via-ink-950 to-ink-900 p-5 shadow-[0_0_0_1px_rgba(251,191,36,0.08)] sm:p-6">
            <div className="absolute inset-y-0 left-0 w-1.5 bg-amber-400" aria-hidden />
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">
                  Seu foco
                </p>
                <h2 className="font-display mt-1 text-2xl uppercase text-white sm:text-3xl">
                  {focusPlayer
                    ? `${focusPlayer.nick}`
                    : data?.focus.riotId || activeFocus}
                  {focusPlayer && (
                    <span className="text-ink-400">#{focusPlayer.tag}</span>
                  )}
                </h2>
              </div>
              {data && (
                <StatusBadge status={data.focus.status} />
              )}
            </div>

            {loading && !data ? (
              <p className="mt-6 text-sm text-ink-400">Carregando ladder…</p>
            ) : error && !data ? (
              <div className="mt-6 space-y-3">
                <p className="text-sm text-red-200">Falha ao carregar a ladder.</p>
                <button
                  type="button"
                  onClick={() => void load(activeFocus)}
                  disabled={loading}
                  className="rounded-md bg-cyan-400 px-3 py-2 text-sm font-semibold text-ink-950 transition hover:bg-cyan-300 disabled:opacity-50"
                >
                  Tentar novamente
                </button>
              </div>
            ) : !focusPlayer ? (
              <p className="mt-6 text-sm text-ink-300">
                Jogador não encontrado na ladder Avançado. Confira o nick
                (GameName#TAG) ou se ele está nessa categoria.
              </p>
            ) : (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat label="Posição" value={`#${focusPlayer.position}`} big />
                <Stat label="Vidas" value={`${focusPlayer.lives}/3`} />
                <Stat
                  label="Elo"
                  value={formatTier(focusPlayer.tier, focusPlayer.rank)}
                />
                <Stat label="LP" value={String(focusPlayer.leaguePoints)} />
              </div>
            )}

            {marginText && (
              <p className="mt-4 text-sm text-ink-200">
                Margem vs linha de corte:{" "}
                <strong
                  className={
                    (data?.focus.marginVsCut ?? 0) >= 0
                      ? "text-safe"
                      : "text-danger"
                  }
                >
                  {marginText}
                </strong>
              </p>
            )}
          </article>

          <article className="rounded-xl border border-white/10 bg-ink-900/80 p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
              Próximo corte
            </p>
            <p className="font-display mt-2 text-4xl text-white">
              <Countdown targetIso={cut?.nextCutAtIso ?? null} />
            </p>
            <p className="mt-2 text-sm text-ink-300">
              {cut?.nextCutLabel ?? "—"}
            </p>
            {cut && (
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-ink-500">Dia de competição</dt>
                  <dd className="font-semibold text-white">
                    Dia {cut.competitionDay} · {cut.calendarDate}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-500">Vivos (Avançado)</dt>
                  <dd className="font-semibold text-white">{cut.alive}</dd>
                </div>
                <div>
                  <dt className="text-ink-500">Zona segura</dt>
                  <dd className="font-semibold text-safe">
                    {cut.safePercent}% · até #{cut.cutLinePosition}
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-500">Perdem 1 vida</dt>
                  <dd className="font-semibold text-danger">
                    {cut.cutPercent}% · {cut.cutHit} jogadores
                  </dd>
                </div>
              </dl>
            )}
            {data && (
              <p className="mt-4 text-[11px] leading-relaxed text-ink-500">
                Fórmula: {cut?.formula}
                <br />
                Atualizado: {formatBRT(data.fetchedAt)} BRT
                {pending || loading ? " · atualizando…" : ""}
              </p>
            )}
          </article>
        </section>

        {/* Ladder table */}
        <section className="mt-8">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 className="font-display text-xl uppercase text-white">
                Ladder Avançado
              </h3>
              <p className="text-sm text-ink-400">
                {data
                  ? `${data.players.length} jogadores · linha em #${data.cut.cutLinePosition}`
                  : loading
                    ? "Carregando…"
                    : error
                      ? "Falha ao carregar"
                      : "Sem dados"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void load(activeFocus)}
              disabled={loading}
              className="text-sm text-cyan-300 hover:text-cyan-200 disabled:opacity-50"
            >
              {error && !data ? "Tentar novamente" : "Atualizar agora"}
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border border-white/10 bg-ink-950/60">
            <div className="max-h-[70vh] overflow-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead className="sticky top-0 z-20 bg-ink-900/95 text-xs uppercase tracking-wider text-ink-400 backdrop-blur">
                  <tr>
                    <th className="px-3 py-3 font-medium">#</th>
                    <th className="px-3 py-3 font-medium">Jogador</th>
                    <th className="px-3 py-3 font-medium">Vidas</th>
                    <th className="px-3 py-3 font-medium">Elo</th>
                    <th className="px-3 py-3 font-medium">LP</th>
                    <th className="px-3 py-3 font-medium">Zona</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    if (row.kind === "cut") {
                      return (
                        <tr key="cut-line" className="cut-divider">
                          <td colSpan={6} className="px-3 py-2.5 text-center">
                            <span className="font-display text-sm uppercase tracking-[0.15em] text-amber-950">
                              Linha de corte — posição {row.position}
                            </span>
                          </td>
                        </tr>
                      );
                    }
                    const p = row.player;
                    const isFocus =
                      focusPlayer &&
                      p.nick === focusPlayer.nick &&
                      p.tag === focusPlayer.tag;
                    const danger = p.zone === "danger";
                    return (
                      <tr
                        key={`${p.position}-${p.nick}-${p.tag}`}
                        id={isFocus ? "focus-row" : undefined}
                        className={`border-t border-white/5 transition ${
                          isFocus
                            ? "bg-amber-400/15 ring-1 ring-inset ring-amber-400/50"
                            : danger
                              ? "bg-danger/5"
                              : "hover:bg-white/[0.03]"
                        }`}
                      >
                        <td className="px-3 py-2.5 tabular-nums text-ink-300">
                          {p.position}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={p.profileIconUrl}
                              alt=""
                              width={28}
                              height={28}
                              className="h-7 w-7 rounded-md bg-ink-800"
                            />
                            <div>
                              <div
                                className={`font-medium ${
                                  isFocus ? "text-amber-200" : "text-white"
                                }`}
                              >
                                {p.nick}
                                <span className="text-ink-500">#{p.tag}</span>
                                {isFocus && (
                                  <span className="ml-2 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                                    você
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div
                            className="flex items-center gap-1"
                            title={`${p.lives} vidas`}
                            aria-label={`${p.lives} vidas`}
                          >
                            {livesDots(p.lives)}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-ink-200">
                          {formatTier(p.tier, p.rank)}
                        </td>
                        <td className="px-3 py-2.5 tabular-nums text-ink-200">
                          {p.leaguePoints}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`text-xs font-semibold uppercase tracking-wide ${
                              danger ? "text-danger" : "text-safe"
                            }`}
                          >
                            {danger ? "Perigo" : "Segura"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {!loading && rows.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-3 py-8 text-center text-ink-400"
                      >
                        {error
                          ? "Falha ao carregar a ladder. Use Tentar novamente."
                          : "Sem dados da ladder."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <footer className="mt-10 border-t border-white/10 py-6 text-xs text-ink-500">
          Dados via proxy → api.racetoranks.com (região BR). Portal pessoal —
          não afiliado à Riot / Katsu!. Horários em America/Sao_Paulo.
        </footer>
      </main>
    </div>
  );
}

function StatusBadge({
  status,
}: {
  status: PortalPayload["focus"]["status"];
}) {
  const map = {
    safe: { label: "Zona segura", cls: "bg-safe/20 text-safe border-safe/40" },
    danger: {
      label: "Zona de perigo",
      cls: "bg-danger/20 text-danger border-danger/40",
    },
    eliminated: {
      label: "Eliminado",
      cls: "bg-ink-700 text-ink-200 border-ink-500",
    },
    not_found: {
      label: "Não encontrado",
      cls: "bg-ink-800 text-ink-300 border-ink-600",
    },
    warmup: {
      label: "Aquecimento",
      cls: "bg-cyan-400/15 text-cyan-200 border-cyan-400/30",
    },
  } as const;
  const m = map[status];
  return (
    <span
      className={`rounded-md border px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${m.cls}`}
    >
      {m.label}
    </span>
  );
}

function Stat({
  label,
  value,
  big,
}: {
  label: string;
  value: string;
  big?: boolean;
}) {
  return (
    <div className="rounded-lg bg-black/25 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-ink-500">
        {label}
      </div>
      <div
        className={`mt-0.5 font-semibold text-white ${
          big ? "font-display text-2xl" : "text-base"
        }`}
      >
        {value}
      </div>
    </div>
  );
}
