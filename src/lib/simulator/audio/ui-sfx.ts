"use client";

import {
  PulseSynth,
  loadSimMutedPreference,
  saveSimMutedPreference,
  type GarageSfxKind,
  type GarageSfxOpts,
  type UiSfxKind,
} from "./pulse-synth";

let sharedSynth: PulseSynth | null = null;

function getSharedSynth(): PulseSynth | null {
  if (typeof window === "undefined") return null;
  sharedSynth ??= new PulseSynth(loadSimMutedPreference());
  sharedSynth.setMuted(loadSimMutedPreference());
  sharedSynth.setPaused(false);
  sharedSynth.unlock();
  return sharedSynth;
}

export function playUiSfx(kind: UiSfxKind): void {
  const synth = getSharedSynth();
  if (!synth) return;
  synth.playUi(kind);
}

export function playGarageSfx(kind: GarageSfxKind, opts?: GarageSfxOpts): void {
  const synth = getSharedSynth();
  if (!synth) return;
  synth.playGarage(kind, opts);
}

export function setGlobalSimMuted(muted: boolean): boolean {
  saveSimMutedPreference(muted);
  if (sharedSynth) {
    sharedSynth.setMuted(muted);
  }
  return muted;
}

export type HapticKind = "tap" | "impact" | "success" | "warning";

/**
 * Lightweight mobile haptic feedback (gracefully no-ops where unsupported).
 */
export function triggerHaptic(kind: HapticKind = "tap"): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
    return;
  }
  try {
    if (kind === "tap") {
      navigator.vibrate(10);
    } else if (kind === "impact") {
      navigator.vibrate([28, 18, 22]);
    } else if (kind === "success") {
      navigator.vibrate([12, 24, 18]);
    } else if (kind === "warning") {
      navigator.vibrate([35, 30, 35]);
    }
  } catch {
    // Ignore restricted vibration APIs
  }
}
