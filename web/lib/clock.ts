"use client";
// One clock for every animation. It reads performance.now() on each animation frame, so the
// recorder's fake clock steps it exactly one frame at a time and every take comes out the same.
import { useSyncExternalStore } from "react";

let now = 0;
let sceneStart = 0;
let running = false;
const subs = new Set<() => void>();

const notify = () => subs.forEach((f) => f());

function frame() {
  now = performance.now();
  notify();
  requestAnimationFrame(frame);
}

function subscribe(f: () => void) {
  subs.add(f);
  if (!running && typeof window !== "undefined") {
    running = true;
    now = performance.now();
    requestAnimationFrame(frame);
  }
  return () => subs.delete(f);
}

/** Restart the scene clock, optionally as if the scene began offsetMs ago. */
export function markScene(offsetMs = 0) {
  now = performance.now();
  sceneStart = now - offsetMs;
  notify();
}

/** Bring every subscriber up to the current time, for the recorder's advance hook. */
export function syncClock() {
  now = performance.now();
  notify();
}

/** Seconds since the current scene started. */
export function useSceneTime(): number {
  return useSyncExternalStore(
    subscribe,
    () => (now - sceneStart) / 1000,
    () => 0,
  );
}

/** Milliseconds on the page clock, for tweens that start whenever a value changes. */
export function useNow(): number {
  return useSyncExternalStore(
    subscribe,
    () => now,
    () => 0,
  );
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const easeOut = (k: number) => 1 - Math.pow(1 - clamp01(k), 3);
export const easeInOut = (k: number) => {
  const x = clamp01(k);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
/** Progress of a window that opens at start (s) and lasts dur (s). */
export const win = (t: number, start: number, dur: number) => clamp01((t - start) / dur);
