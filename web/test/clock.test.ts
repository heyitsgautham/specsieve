import { describe, expect, it } from "vitest";
import { clamp01, easeInOut, easeOut, win } from "../lib/clock";

describe("clamp01", () => {
  it("keeps values inside 0..1", () => {
    expect(clamp01(-0.5)).toBe(0);
    expect(clamp01(0.25)).toBe(0.25);
    expect(clamp01(3)).toBe(1);
  });
});

describe("easeOut", () => {
  it("starts at 0, ends at 1 and runs ahead of linear in between", () => {
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
    expect(easeOut(0.5)).toBeCloseTo(0.875, 10);
    expect(easeOut(2)).toBe(1);
  });
});

describe("easeInOut", () => {
  it("is symmetric about the midpoint", () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(0.5)).toBe(0.5);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(0.25)).toBeCloseTo(1 - easeInOut(0.75), 10);
    expect(easeInOut(0.25)).toBeCloseTo(0.0625, 10);
  });
});

describe("win", () => {
  it("is the progress through a window that opens at start and lasts dur seconds", () => {
    expect(win(1, 2, 4)).toBe(0);
    expect(win(4, 2, 4)).toBe(0.5);
    expect(win(9, 2, 4)).toBe(1);
  });
});
