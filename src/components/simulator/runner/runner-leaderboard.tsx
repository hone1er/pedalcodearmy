"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Trophy } from "lucide-react";
import type { SimBikeMake } from "@/lib/simulator/contract";

interface LeaderboardEntry {
  id: number;
  playerName: string;
  mopedMake: string;
  score: number;
  distance: number;
  partsCollected: number;
  createdAt: string;
}

const MAKE_LABELS: Record<SimBikeMake, string> = {
  "puch-maxi": "Puch Maxi",
  "honda-hobbit": "Honda Hobbit",
  "derbi-variant": "Derbi Variant",
  "tomos-a35": "Tomos A35",
};

const ALL_MAKES: SimBikeMake[] = [
  "puch-maxi",
  "honda-hobbit",
  "derbi-variant",
  "tomos-a35",
];

interface RunnerLeaderboardProps {
  initialMake?: SimBikeMake | "all";
  refreshKey?: number;
}

export function RunnerLeaderboard({
  initialMake = "all",
  refreshKey = 0,
}: RunnerLeaderboardProps) {
  const [scores, setScores] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterMake, setFilterMake] = useState<string>(initialMake);
  const abortRef = useRef<AbortController | null>(null);

  const fetchScores = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filterMake !== "all") params.set("moped", filterMake);
      params.set("limit", "50");

      const res = await fetch(`/api/game/leaderboard?${params.toString()}`, {
        signal: controller.signal,
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          errData?.error ?? `Failed to load leaderboard (${res.status}).`,
        );
      }
      const data = (await res.json()) as { scores?: LeaderboardEntry[] };
      setScores(data.scores ?? []);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setScores([]);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load leaderboard. Please try again.",
      );
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, [filterMake]);

  useEffect(() => {
    void fetchScores();
    return () => {
      abortRef.current?.abort();
    };
  }, [fetchScores, refreshKey]);

  return (
    <section
      aria-label="Global Street Runner leaderboard"
      className="rounded-[2px] border border-cream/15 bg-[#141210] p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-cream/15 pb-3">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber" aria-hidden="true" />
          <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide text-cream">
            East Bay Leaderboard
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter leaderboard by moped"
            value={filterMake}
            onChange={(e) => setFilterMake(e.target.value)}
            className="min-h-[38px] rounded-[2px] border border-cream/20 bg-[#0A0908] px-3 py-1.5 font-mono text-xs font-bold uppercase text-cream focus:border-amber focus:outline-none"
          >
            <option value="all">All Mopeds</option>
            {ALL_MAKES.map((make) => (
              <option key={make} value={make}>
                {MAKE_LABELS[make]}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void fetchScores()}
            aria-label="Refresh leaderboard"
            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[2px] border border-cream/20 bg-[#0A0908] px-2.5 text-cream/80 transition-colors hover:border-amber hover:text-amber"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        {loading ? (
          <div className="py-10 text-center font-mono text-xs uppercase tracking-wider text-ink-muted-dark">
            Loading East Bay scores…
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 rounded-[2px] border border-red-500/40 bg-red-950/30 px-4 py-6 text-center"
          >
            <p className="font-mono text-xs text-red-300">{error}</p>
            <button
              type="button"
              onClick={() => void fetchScores()}
              className="rounded-[2px] border border-amber bg-amber px-4 py-1.5 font-mono text-xs font-bold uppercase text-[#0D0C0A] hover:bg-amber-bright"
            >
              Retry
            </button>
          </div>
        ) : scores.length === 0 ? (
          <div className="py-10 text-center font-mono text-xs uppercase tracking-wider text-ink-muted-dark">
            No runs posted yet. Tune your bike and claim #1.
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-cream/15 font-mono text-[10px] uppercase tracking-wider text-ink-muted-dark">
                <th className="px-2 py-2">#</th>
                <th className="px-2 py-2">Rider</th>
                <th className="px-2 py-2">Score</th>
                <th className="px-2 py-2">Dist</th>
                <th className="hidden px-2 py-2 sm:table-cell">Parts</th>
                <th className="hidden px-2 py-2 md:table-cell">Moped</th>
              </tr>
            </thead>
            <tbody>
              {scores.map((entry, idx) => (
                <tr
                  key={entry.id}
                  className={`border-b border-cream/10 ${
                    idx === 0
                      ? "bg-amber/10 text-amber"
                      : idx < 3
                        ? "text-amber-200"
                        : "text-cream/90"
                  }`}
                >
                  <td className="px-2 py-2.5 font-mono font-bold">{idx + 1}</td>
                  <td className="max-w-[130px] truncate px-2 py-2.5 font-semibold sm:max-w-none">
                    {entry.playerName}
                  </td>
                  <td
                    className="px-2 py-2.5 font-bold tabular-nums"
                    style={{
                      fontFamily: "var(--font-orbitron), Orbitron, monospace",
                    }}
                  >
                    {entry.score.toLocaleString()}
                  </td>
                  <td className="px-2 py-2.5 font-mono tabular-nums">
                    {entry.distance}m
                  </td>
                  <td className="hidden px-2 py-2.5 font-mono tabular-nums sm:table-cell">
                    {entry.partsCollected}
                  </td>
                  <td className="hidden px-2 py-2.5 font-mono text-xs text-ink-muted-dark md:table-cell">
                    {MAKE_LABELS[entry.mopedMake as SimBikeMake] ??
                      entry.mopedMake}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
