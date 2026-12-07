// Deterministic daily East Bay challenge for Ran When Parked.

import type { SimSaveState } from "../contract";
import { ROUTES } from "../ride/routes";

export interface DailyChallenge {
  dateKey: string;
  title: string;
  description: string;
  rewardCash: number;
  rewardRep: number;
  progressText: string;
  completed: boolean;
}

export function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getDailyChallenge(save: SimSaveState, dateKey = getTodayDateKey()): DailyChallenge {
  const idx = hashDateKey(dateKey) % 4;
  const totalMedals = ROUTES.reduce(
    (sum, r) => sum + (save.routeMedals?.[r.id]?.length ?? 0),
    0,
  );
  const completedJobsCount = save.completedJobs?.length ?? 0;
  const runnerBest = save.runnerBestDistanceM ?? 0;

  switch (idx) {
    case 0: {
      const target = 2;
      const done = save.stats.totalFixes >= target;
      return {
        dateKey,
        title: "East Bay Bench Doctor",
        description: "Diagnose and fix at least 2 mechanical faults in the Garage.",
        rewardCash: 95,
        rewardRep: 25,
        progressText: `${Math.min(target, save.stats.totalFixes)}/${target} fixes`,
        completed: done,
      };
    }
    case 1: {
      const target = 400;
      const done = runnerBest >= target;
      return {
        dateKey,
        title: "Telegraph Ave Ripper",
        description: "Push past 400m in a single Oakland Street Runner run.",
        rewardCash: 100,
        rewardRep: 30,
        progressText: `${Math.min(target, runnerBest)}/${target}m`,
        completed: done,
      };
    }
    case 2: {
      const target = 4;
      const done = totalMedals >= target;
      return {
        dateKey,
        title: "510 Medal Collector",
        description: "Stack at least 4 East Bay Route Medals across any routes.",
        rewardCash: 110,
        rewardRep: 30,
        progressText: `${Math.min(target, totalMedals)}/${target} medals`,
        completed: done,
      };
    }
    default: {
      const target = 1;
      const done = completedJobsCount >= target;
      return {
        dateKey,
        title: "Neighborhood Wrench",
        description: "Accept, fix, and deliver at least 1 East Bay Customer Job.",
        rewardCash: 120,
        rewardRep: 35,
        progressText: `${Math.min(target, completedJobsCount)}/${target} jobs`,
        completed: done,
      };
    }
  }
}
