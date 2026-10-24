import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { barProfile, box } from "../components/film/school-geometry";
import { GAUGE, SPEC_R, STAGE_H, STAGE_W, STRAIN, T, cameraFor, gaugeMarks, rig, toStage } from "../components/film/school-rig";

describe("rig", () => {
  it("is a pure function of the second, so two takes draw the same frame", () => {
    expect(rig(4.2)).toEqual(rig(4.2));
  });

  it("assembles the three storeys from nothing during the build", () => {
    const start = rig(0);
    expect(start.grow).toEqual([0, 0, 0]);
    expect(start.drop).toEqual([0, 0, 0]);
    const built = rig(T.quake);
    expect(built.grow).toEqual([1, 1, 1]);
    expect(built.drop).toEqual([1, 1, 1]);
  });

  it("keeps the ground and the floors still outside the earthquake", () => {
    for (const t of [T.quake - 0.5, T.quakeEnd + 0.5]) {
      const r = rig(t);
      expect(r.ground).toBe(0);
      expect(r.floors.every((f) => f === 0)).toBe(true);
    }
  });

  it("sways the top floor most during the earthquake", () => {
    const r = rig(T.quake + 1.6);
    expect(r.floors[0]).toBeCloseTo(0, 12);
    expect(Math.abs(r.floors[3])).toBeGreaterThan(Math.abs(r.floors[1]));
  });

  it("pulls the bar to STRAIN, then snaps it", () => {
    expect(rig(T.pull).strain).toBe(0);
    expect(rig(T.pullEnd).strain).toBeCloseTo(STRAIN, 10);
    expect(rig(T.snap - 0.01).snap).toBe(0);
    expect(rig(T.snap + 0.35).snap).toBe(1);
  });

  it("closes the fog round the bar once it lifts", () => {
    const before = rig(T.lift - 0.1);
    const after = rig(T.lift + 1.5);
    expect(before.fog).toBe(0);
    expect(after.fog).toBe(1);
    expect(after.fogFar).toBeLessThan(before.fogFar);
  });
});

describe("gaugeMarks", () => {
  const span = (pair: THREE.Vector3[]) => pair[0].distanceTo(pair[1]);

  it("spaces the marks one gauge length apart before the pull", () => {
    const m = gaugeMarks(rig(T.liftEnd));
    expect(span(m.before)).toBeCloseTo(2 * GAUGE, 10);
    expect(span(m.now)).toBeCloseTo(2 * GAUGE, 10);
  });

  it("stretches the marks with the bar", () => {
    const r = rig(T.pullEnd);
    const m = gaugeMarks(r);
    expect(span(m.now)).toBeCloseTo(2 * GAUGE * (1 + r.strain), 10);
    expect(span(m.before)).toBeCloseTo(2 * GAUGE, 10);
  });
});

describe("toStage", () => {
  it("puts the camera's target at the middle of the stage", () => {
    const r = rig(T.dollyEnd);
    const p = toStage(cameraFor(r), r.target);
    expect(p.x).toBeCloseTo(STAGE_W / 2, 6);
    expect(p.y).toBeCloseTo(STAGE_H / 2, 6);
  });
});

describe("geometry", () => {
  it("builds a box centred where it is placed", () => {
    const g = box(2, 4, 6, 1, 2, 3);
    g.computeBoundingBox();
    const c = new THREE.Vector3();
    g.boundingBox!.getCenter(c);
    expect(c.toArray()).toEqual([1, 2, 3]);
  });

  it("narrows the bar at its middle as it necks", () => {
    const radiusAtMiddle = (neck: number) => {
      const pts = barProfile(1.3, 0, neck, 0, 1);
      return pts.reduce((best, p) => (Math.abs(p.y) < Math.abs(best.y) ? p : best)).x;
    };
    expect(radiusAtMiddle(0)).toBeGreaterThanOrEqual(SPEC_R);
    expect(radiusAtMiddle(1)).toBeCloseTo(radiusAtMiddle(0) * 0.54, 10);
  });

  it("closes both ends of the bar on its axis", () => {
    const pts = barProfile(1.3, 0.1, 0, 0, 1);
    expect(pts[0].x).toBe(0);
    expect(pts[pts.length - 1].x).toBe(0);
  });
});
