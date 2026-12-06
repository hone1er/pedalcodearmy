"use client";

import { useState, useCallback } from "react";
import type { GamePhase, MopedMake, GameResult } from "@/lib/game/types";
import { MopedSelect } from "./moped-select";
import { RaceCanvas } from "./race-canvas";
import { ResultsScreen } from "./results-screen";
import { Leaderboard } from "./leaderboard";
import { ArrowLeft, Trophy, Play } from "lucide-react";

export function GameContainer() {
  const [phase, setPhase] = useState<GamePhase>("MENU");
  const [selectedMoped, setSelectedMoped] = useState<MopedMake>("puch-maxi");
  const [gameResult, setGameResult] = useState<GameResult | null>(null);
  const [gameKey, setGameKey] = useState(0);

  const handleMopedSelect = useCallback((make: MopedMake) => {
    setSelectedMoped(make);
    setGameKey((k) => k + 1);
    setPhase("PLAYING");
  }, []);

  const handleGameOver = useCallback((result: GameResult) => {
    setGameResult(result);
    setPhase("GAME_OVER");
  }, []);

  return (
    <div className="flex min-h-[calc(100vh-66px)] flex-col items-center justify-center bg-ink py-10 text-cream">
      {/* MENU */}
      {phase === "MENU" && (
        <div className="mx-auto flex w-full max-w-md flex-col items-center gap-8 px-4 text-center">
          <div>
            <p className="spec-label mb-2 text-amber">
              Pedal Code Arcade · East Bay
            </p>
            <h1 className="font-display text-6xl font-extrabold uppercase leading-none tracking-tight text-cream sm:text-7xl">
              East Bay Runner
            </h1>
            <p className="mt-3 text-sm text-ink-muted-dark">
              Dodge traffic. Collect parts. Hit the shops.
            </p>
          </div>

          {/* How to play */}
          <div className="w-full rounded-[3px] border border-cream/20 bg-graphite p-5 text-left">
            <h2 className="spec-label mb-4 text-center text-amber">
              Controls &amp; Rules
            </h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <kbd className="inline-flex min-w-[5.5rem] items-center justify-center rounded-[2px] border border-cream/25 bg-ink px-2.5 py-1 font-mono text-xs text-cream">
                  UP / DOWN
                </kbd>
                <span className="flex-1 text-cream/85">Change lanes</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <kbd className="inline-flex min-w-[5.5rem] items-center justify-center rounded-[2px] border border-cream/25 bg-ink px-2.5 py-1 font-mono text-xs text-cream">
                  SPACE
                </kbd>
                <span className="flex-1 text-cream/85">
                  Wheelie over obstacles
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <kbd className="inline-flex min-w-[5.5rem] items-center justify-center rounded-[2px] border border-cream/25 bg-ink px-2.5 py-1 font-mono text-xs text-cream">
                  SWIPE / TAP
                </kbd>
                <span className="flex-1 text-cream/85">Mobile controls</span>
              </div>
            </div>
            <div className="spec-rule-dark my-4" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-ink-muted-dark">
              Dodge <span className="text-cream">cars</span> and obstacles.
              Wheelie over <span className="text-amber">potholes</span> and{" "}
              <span className="text-amber">cones</span>. Collect{" "}
              <span className="text-amber">parts</span> and hit the{" "}
              <span className="text-cream">shops</span> for bonuses.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3">
            <button
              type="button"
              onClick={() => setPhase("MOPED_SELECT")}
              className="btn-amber w-full py-3.5 text-sm"
            >
              <Play className="h-4 w-4" />
              Start Run
            </button>
            <button
              type="button"
              onClick={() => setPhase("LEADERBOARD")}
              className="btn-outline-dark w-full py-3"
            >
              <Trophy className="h-4 w-4" />
              Leaderboard
            </button>
          </div>
        </div>
      )}

      {/* MOPED SELECT */}
      {phase === "MOPED_SELECT" && (
        <div className="w-full max-w-5xl px-4">
          <button
            type="button"
            onClick={() => setPhase("MENU")}
            className="mb-4 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-ink-muted-dark transition-colors hover:text-amber"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Main Menu
          </button>
          <MopedSelect onSelect={handleMopedSelect} />
        </div>
      )}

      {/* PLAYING */}
      {phase === "PLAYING" && (
        <div className="h-[60vh] w-full max-w-4xl px-4 md:h-[70vh]">
          <RaceCanvas
            key={gameKey}
            mopedMake={selectedMoped}
            onGameOver={handleGameOver}
          />
        </div>
      )}

      {/* GAME OVER */}
      {phase === "GAME_OVER" && gameResult && (
        <ResultsScreen
          result={gameResult}
          onPlayAgain={() => {
            setGameKey((k) => k + 1);
            setPhase("PLAYING");
          }}
          onChangeMoped={() => setPhase("MOPED_SELECT")}
          onViewLeaderboard={() => setPhase("LEADERBOARD")}
        />
      )}

      {/* LEADERBOARD */}
      {phase === "LEADERBOARD" && (
        <Leaderboard
          onBack={() => setPhase(gameResult ? "GAME_OVER" : "MENU")}
          initialMoped={gameResult?.mopedMake}
        />
      )}
    </div>
  );
}
