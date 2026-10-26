// The school block's static parts, built in Node: three.js geometry needs no WebGL context.
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { LEVELS, PLINTH } from "../components/film/school-rig";
import { buildGround, buildStorey, makeKit } from "../components/film/school-site";

const kit = makeKit();

describe("buildGround", () => {
  it("lays the paper ground, its shadow catcher, the grid, the plinth and three trees, in that order", () => {
    const objs = buildGround(kit);
    expect(objs).toHaveLength(4 + 3 * 2);
    expect((objs[0] as THREE.Mesh).material).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect((objs[1] as THREE.Mesh).material).toBeInstanceOf(THREE.ShadowMaterial);
    expect(objs[1].receiveShadow).toBe(true);
    expect(objs[2]).toBeInstanceOf(THREE.GridHelper);
    expect(objs[3]).toBeInstanceOf(THREE.Group);
    // trunk, crown, trunk, crown, trunk, crown, every one casting a shadow
    for (let i = 4; i < objs.length; i += 2) {
      expect((objs[i] as THREE.Mesh).geometry).toBeInstanceOf(THREE.CylinderGeometry);
      expect((objs[i + 1] as THREE.Mesh).geometry).toBeInstanceOf(THREE.IcosahedronGeometry);
      expect(objs[i].castShadow && objs[i + 1].castShadow).toBe(true);
    }
  });

  it("sits the ground just under the plinth, so the shadows land on it without z-fighting", () => {
    const [ground, shade] = buildGround(kit);
    expect(shade.position.y).toBe(-PLINTH);
    expect(ground.position.y).toBeLessThan(shade.position.y);
  });
});

describe("buildStorey", () => {
  const bounds = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o);

  it("frames each storey between its two levels, with the slab on top", () => {
    for (const s of [0, 1, 2]) {
      const { frame, slab } = buildStorey(s, kit);
      expect(frame.children).toHaveLength(2); // columns, walls
      expect(bounds(frame).min.y).toBeCloseTo(LEVELS[s], 5);
      expect(bounds(slab).max.y).toBeGreaterThanOrEqual(LEVELS[s + 1] - 1e-6);
    }
  });

  it("leaves the opened column out of the ground storey, so World can add its see-through one", () => {
    const vertices = (s: number) => (buildStorey(s, kit).frame.children[0].children[0] as THREE.Mesh).geometry.attributes.position.count;
    expect(vertices(0)).toBeLessThan(vertices(1));
  });

  it("adds parapets and the stair room only on the roof", () => {
    expect(buildStorey(1, kit).slab.children).toHaveLength(1);
    expect(buildStorey(2, kit).slab.children).toHaveLength(2);
  });

  it("outlines every solid in ink", () => {
    const { slab } = buildStorey(0, kit);
    const [mesh, edges] = slab.children[0].children;
    expect(mesh).toBeInstanceOf(THREE.Mesh);
    expect(edges).toBeInstanceOf(THREE.LineSegments);
  });
});
