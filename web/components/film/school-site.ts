// The school block's static parts for World in school-scene.ts: the materials they share, the
// ground with its plinth and trees, and one storey's frame and slab. World adds them to the scene
// in the order these return them, the order the scene has always been built in.
import * as THREE from "three";
import { box, merged, panel } from "./school-geometry";
import { BEAM_D, BEAM_W, COL, FOCUS, LEVELS, PLINTH, SLAB, STOREY, WALL, XS, ZS } from "./school-rig";

export const INK = new THREE.Color("#18212b");

export interface Storey {
  frame: THREE.Group; // columns and walls, sheared and grown as one
  slab: THREE.Group; // the floor above, with its beams
}

export interface Kit {
  wallMat: THREE.MeshLambertMaterial;
  frameMat: THREE.MeshLambertMaterial;
  /** A mesh that casts and takes shadows, with its outline drawn in ink unless edges is false. */
  solid: (g: THREE.BufferGeometry, m: THREE.Material, edges?: boolean) => THREE.Group;
}

export function makeKit(): Kit {
  const lift = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
  const wallMat = new THREE.MeshLambertMaterial({ color: "#fbf8f2", ...lift });
  const frameMat = new THREE.MeshLambertMaterial({ color: "#e2d9c7", ...lift });
  const edgeMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.55 });
  const solid = (g: THREE.BufferGeometry, m: THREE.Material, edges = true) => {
    const grp = new THREE.Group();
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    grp.add(mesh);
    if (edges) grp.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), edgeMat));
    return grp;
  };

  return { wallMat, frameMat, solid };
}

/** The ground, its shadow catcher, the site grid, the plinth and three trees, in scene order. */
export function buildGround({ solid, frameMat }: Kit): THREE.Object3D[] {
  const objs: THREE.Object3D[] = [];
  // Ground, a faint site grid, the plinth and three trees.
  // The ground is the page itself, unlit paper, with the shadows laid on it.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshBasicMaterial({ color: "#f4f0e7" }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -PLINTH - 0.002;
  objs.push(ground);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.ShadowMaterial({ color: "#3a3326", opacity: 0.2 }));
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = -PLINTH;
  shade.receiveShadow = true;
  objs.push(shade);
  const grid = new THREE.GridHelper(120, 60, "#cfc6b4", "#e2dccf");
  grid.position.y = -PLINTH + 0.005;
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = 0.55;
  objs.push(grid);
  objs.push(solid(box(21.2, PLINTH, 8.0, 0, -PLINTH / 2, 0), frameMat));
  const treeMat = new THREE.MeshLambertMaterial({ color: "#c7d1bd", flatShading: true });
  const trunkMat = new THREE.MeshLambertMaterial({ color: "#a89c86" });
  for (const [x, z, s] of [
    [-15.5, 7.5, 1.15],
    [14.5, 8.5, 0.95],
    [17.5, -4, 1.25],
  ] as const) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.22 * s, 2.4 * s, 8), trunkMat);
    trunk.position.set(x, -PLINTH + 1.2 * s, z);
    trunk.castShadow = true;
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7 * s, 0), treeMat);
    crown.position.set(x, -PLINTH + 3.3 * s, z);
    crown.castShadow = true;
    objs.push(trunk, crown);
  }

  return objs;
}

/** Storey s: its columns and walls, and the slab, beams and, on the roof, parapets above it. */
export function buildStorey(s: number, { solid, frameMat, wallMat }: Kit): Storey {
  const y0 = LEVELS[s];
  const y1 = LEVELS[s + 1];
  const cols: THREE.BufferGeometry[] = [];
  for (const x of XS)
    for (const z of ZS) {
      if (s === 0 && x === FOCUS.x && z === FOCUS.z) continue;
      cols.push(box(COL, STOREY, COL, x, y0 + STOREY / 2, z));
    }
  const walls: THREE.BufferGeometry[] = [];
  const clear = 4 - COL; // panel width between columns
  const wh = STOREY - BEAM_D; // panel height under the beam
  for (let b = 0; b < 5; b++) {
    const x0 = XS[b] + COL / 2;
    // back wall, a wide window per bay
    walls.push(panel(clear, wh, WALL, [[0.55, 0.9, 2.5, 1.4]], (g) => g.translate(x0, y0, ZS[0])));
    // classroom wall on the corridor, a door and a window
    walls.push(
      panel(
        clear,
        wh,
        WALL,
        [
          [0.3, 0, 0.95, 2.15],
          [1.75, 1.0, 1.4, 1.1],
        ],
        (g) => g.translate(x0, y0, ZS[1]),
      ),
    );
    // corridor parapet on the upper floors
    if (s > 0) walls.push(box(clear, 1.0, 0.15, x0 + clear / 2, y0 + 0.5, ZS[2] + 0.12));
  }
  // end walls of the classroom bay, with a window
  for (const x of [XS[0], XS[5]]) {
    walls.push(
      panel(3.5 - COL, wh, WALL, [[0.85, 0.9, 1.4, 1.4]], (g) => {
        g.rotateY(Math.PI / 2);
        g.translate(x, y0, ZS[1] - COL / 2);
      }),
    );
    if (s > 0) walls.push(box(0.15, 1.0, 3.5 - COL, x, y0 + 0.5, (ZS[1] + ZS[2]) / 2));
  }
  const frame = new THREE.Group();
  frame.add(solid(merged(cols), frameMat));
  frame.add(solid(merged(walls), wallMat));
  frame.matrixAutoUpdate = false;

  const slabParts: THREE.BufferGeometry[] = [box(20 + COL + 0.5, SLAB, 7 + COL + 0.5, 0, y1 - SLAB / 2, 0)];
  for (const z of ZS) slabParts.push(box(20 + COL, BEAM_D, BEAM_W, 0, y1 - BEAM_D / 2, z));
  for (const x of XS) slabParts.push(box(BEAM_W, BEAM_D, 7 + COL, x, y1 - BEAM_D / 2, 0));
  const slab = new THREE.Group();
  slab.add(solid(merged(slabParts), frameMat));
  if (s === 2) {
    const par = merged([
      box(20 + COL + 0.5, 0.9, 0.15, 0, y1 + 0.45, 3.5 + COL / 2 + 0.17),
      box(20 + COL + 0.5, 0.9, 0.15, 0, y1 + 0.45, -3.5 - COL / 2 - 0.17),
      box(0.15, 0.9, 7 + COL + 0.2, 10 + COL / 2 + 0.17, y1 + 0.45, 0),
      box(0.15, 0.9, 7 + COL + 0.2, -10 - COL / 2 - 0.17, y1 + 0.45, 0),
      box(3.2, 2.6, 3.0, -7.6, y1 + 1.3, -1.6), // stair room on the roof
    ]);
    slab.add(solid(par, wallMat));
  }
  return { frame, slab };
}
