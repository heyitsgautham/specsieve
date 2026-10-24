// Scene 01 in 3D. A three-storey RC school block assembles, sways in an earthquake, opens one
// ground-floor column, and pulls one of its bars until it necks and snaps.
//
// Everything here is a pure function of the scene's seconds. rig(t) says where the camera is and
// how far each part has moved, and World.render(t) draws that frame. Nothing keeps a clock, so
// the recorder's fake clock decides every frame and two takes come out the same.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { clamp01, easeInOut, easeOut, win } from "@/lib/clock";

export const STAGE_W = 1600;
export const STAGE_H = 900;

// The block, in metres. Five bays along the front, a classroom and a corridor in depth.
const XS = [-10, -6, -2, 2, 6, 10];
const ZS = [-3.5, 0, 3.5];
const LEVELS = [0, 3.5, 7, 10.5];
const STOREY = 3.5;
const COL = 0.4;
const BEAM_W = 0.3;
const BEAM_D = 0.5;
const SLAB = 0.16;
const PLINTH = 0.45;
const WALL = 0.23;
/** The ground-floor column on the corridor side that the camera opens. */
export const FOCUS = { x: -2, z: 3.5 };
/** Where the pulled bar is held up for the camera, in front of that column. */
const SPEC = new THREE.Vector3(-2, 1.75, 5.2);
const SPEC_L = 1.3; // specimen length, m
const SPEC_R = 0.03; // drawn about three times a 20 mm bar, so it reads on screen
const GAUGE = 0.45; // half the gauge length, m
export const STRAIN = 0.16; // how far the drawn bar stretches before it snaps

/** Moments in the scene, in seconds. The overlay reads the same table. */
export const T = {
  build: 0.2,
  quake: 3.0,
  quakeEnd: 6.8,
  dolly: 6.0,
  dollyEnd: 8.6,
  xray: 7.8,
  lift: 8.5,
  liftEnd: 9.4,
  pull: 9.5,
  pullEnd: 11.8,
  snap: 11.8,
  strip: 12.2,
};

const PAPER = new THREE.Color("#faf8f3");
const INK = new THREE.Color("#18212b");

export interface Rig {
  camPos: THREE.Vector3;
  target: THREE.Vector3;
  ground: number; // ground displacement along x, m
  floors: number[]; // displacement of each level relative to the ground, m
  grow: number[]; // each storey's columns and walls, 0..1
  drop: number[]; // each floor slab dropping into place, 0..1
  xray: number;
  lift: number;
  strain: number;
  neck: number;
  snap: number;
  fogNear: number;
  fogFar: number;
  fog: number; // 0..1, the paper fog closing in round the bar
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const deg = Math.PI / 180;

function orbit(target: THREE.Vector3, az: number, el: number, dist: number) {
  return new THREE.Vector3(
    target.x + dist * Math.sin(az * deg) * Math.cos(el * deg),
    target.y + dist * Math.sin(el * deg),
    target.z + dist * Math.cos(az * deg) * Math.cos(el * deg),
  );
}

/** How strongly the ground shakes, 0..1, rising and dying away. */
const quakeEnv = (t: number) => easeInOut(win(t, T.quake, 0.6)) * (1 - easeInOut(win(t, T.quakeEnd - 1.4, 1.4)));

export function rig(t: number): Rig {
  // Camera. A slow circle round the whole block, then in to one column, then onto the bar.
  const wide = { target: new THREE.Vector3(0, 4.2, 0), az: -46, el: 26, dist: 40 };
  const settle = { target: new THREE.Vector3(-1.0, 4.6, 0.4), az: -24, el: 16, dist: 33 };
  const column = { target: new THREE.Vector3(FOCUS.x, 1.8, FOCUS.z), az: -16, el: 5, dist: 5.6 };
  const bar = { target: SPEC.clone().add(new THREE.Vector3(0, 0.02, 0)), az: -2, el: 4, dist: 2.45 };
  const kA = easeInOut(win(t, 0, T.dolly));
  const kB = easeInOut(win(t, T.dolly, T.dollyEnd - T.dolly));
  const kC = easeInOut(win(t, T.lift, T.liftEnd - T.lift + 0.2));
  const drift = easeInOut(win(t, T.liftEnd, 15 - T.liftEnd));
  let target = wide.target.clone().lerp(settle.target, kA);
  let az = lerp(wide.az, settle.az, kA);
  let el = lerp(wide.el, settle.el, kA);
  let dist = lerp(wide.dist, settle.dist, kA);
  target = target.lerp(column.target, kB);
  az = lerp(az, column.az, kB);
  el = lerp(el, column.el, kB);
  // Distance eases on a log scale, so the move in feels even rather than rushing at the end.
  dist = Math.exp(lerp(Math.log(dist), Math.log(column.dist), kB));
  target = target.lerp(bar.target, kC);
  az = lerp(az, bar.az, kC) + drift * 5;
  el = lerp(el, bar.el, kC);
  dist = lerp(dist, bar.dist, kC) - drift * 0.12;
  const camPos = orbit(target, az, el, dist);

  // The earthquake. The ground moves, and the frame answers in its first mode, the top most.
  const env = quakeEnv(t);
  const s = t - T.quake;
  const ground = env * (0.2 * Math.sin(2 * Math.PI * 1.9 * s) + 0.07 * Math.sin(2 * Math.PI * 3.7 * s + 1.1));
  const ring = easeInOut(win(t, T.quake + 0.2, 0.7)) * (1 - easeInOut(win(t, T.quakeEnd - 1.0, 1.2)));
  const sway = 0.65 * ring * Math.sin(2 * Math.PI * 1.25 * (s - 0.25));
  const floors = [0, 0.38, 0.74, 1].map((phi) => phi * sway);
  // The camera rides a little of the shaking, so the viewer feels it.
  camPos.x += env * 0.18 * Math.sin(2 * Math.PI * 2.3 * s);
  camPos.y += env * 0.1 * Math.sin(2 * Math.PI * 3.1 * s + 0.6);

  const grow = [0, 1, 2].map((i) => easeOut(win(t, T.build + i * 0.8, 0.75)));
  const drop = [0, 1, 2].map((i) => easeOut(win(t, T.build + 0.6 + i * 0.8, 0.45)));

  const fog = easeInOut(win(t, T.lift, 1.2));
  return {
    camPos,
    target,
    ground,
    floors,
    grow,
    drop,
    xray: easeInOut(win(t, T.xray, 0.8)),
    lift: easeInOut(win(t, T.lift, T.liftEnd - T.lift)),
    strain: STRAIN * easeInOut(win(t, T.pull, T.pullEnd - T.pull)),
    neck: easeInOut(win(t, T.pull + 0.9, T.pullEnd - T.pull - 0.9)),
    snap: easeOut(win(t, T.snap, 0.35)),
    fogNear: lerp(70, 2.9, fog),
    fogFar: lerp(170, 3.6, fog),
    fog,
  };
}

/** A camera for the rig, used both to draw and to place the HTML labels. */
export function cameraFor(r: Rig): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(34, STAGE_W / STAGE_H, 0.1, 400);
  cam.position.copy(r.camPos);
  cam.lookAt(r.target);
  cam.updateMatrixWorld();
  return cam;
}

/** World point to stage pixels. */
export function toStage(cam: THREE.Camera, p: THREE.Vector3): { x: number; y: number } {
  const v = p.clone().project(cam);
  return { x: ((v.x + 1) / 2) * STAGE_W, y: ((1 - v.y) / 2) * STAGE_H };
}

/** The bar's pose as it leaves the column and turns to face the camera. */
function specimenPose(lift: number) {
  const from = new THREE.Vector3(FOCUS.x + 0.11, 1.75, FOCUS.z + 0.11);
  const out = from.clone().add(new THREE.Vector3(0, 0, 0.9));
  const k1 = clamp01(lift / 0.45);
  const k2 = clamp01((lift - 0.35) / 0.65);
  const pos = from.clone().lerp(out, easeOut(k1)).lerp(SPEC, easeInOut(k2));
  return { pos, rotZ: (-Math.PI / 2) * easeInOut(k2) };
}

/** World positions of the gauge marks now, and before any stretch, for the overlay. */
export function gaugeMarks(r: Rig) {
  const { pos, rotZ } = specimenPose(r.lift);
  const at = (y: number) => new THREE.Vector3(0, y, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), rotZ).add(pos);
  const half = GAUGE * (1 + r.strain);
  const lift = SPEC_R * 2.2;
  return {
    now: [at(-half).add(new THREE.Vector3(0, lift, 0)), at(half).add(new THREE.Vector3(0, lift, 0))],
    before: [at(-GAUGE).add(new THREE.Vector3(0, lift, 0)), at(GAUGE).add(new THREE.Vector3(0, lift, 0))],
    centre: pos.clone(),
  };
}

// ---- geometry helpers ----------------------------------------------------------------------

function box(w: number, h: number, d: number, x: number, y: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

/** A wall panel with rectangular openings, built in its own plane then turned into place. */
function panel(
  width: number,
  height: number,
  thick: number,
  holes: [number, number, number, number][], // x0, y0, w, h from the panel's bottom left
  place: (g: THREE.BufferGeometry) => void,
) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(width, 0);
  s.lineTo(width, height);
  s.lineTo(0, height);
  s.closePath();
  for (const [x, y, w, h] of holes) {
    const p = new THREE.Path();
    p.moveTo(x, y);
    p.lineTo(x, y + h);
    p.lineTo(x + w, y + h);
    p.lineTo(x + w, y);
    p.closePath();
    s.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
  g.translate(0, 0, -thick / 2);
  place(g);
  return g;
}

/** Strip the attributes ExtrudeGeometry adds that BoxGeometry lacks, so the two merge. */
function plain(g: THREE.BufferGeometry) {
  const ng = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(ng.attributes)) if (k !== "position" && k !== "normal") ng.deleteAttribute(k);
  return ng;
}

function merged(parts: THREE.BufferGeometry[]) {
  const g = mergeGeometries(parts.map(plain), false);
  if (!g) throw new Error("merge failed");
  return g;
}

interface Storey {
  frame: THREE.Group; // columns and walls, sheared and grown as one
  slab: THREE.Group; // the floor above, with its beams
}

/** A specimen bar, lathed along y, with ribs, a neck at the middle, and closed ends. */
function barProfile(len: number, strain: number, neck: number, from: number, to: number) {
  const pts: THREE.Vector2[] = [];
  const n = 260;
  const y0 = -len / 2;
  pts.push(new THREE.Vector2(0, lerp(y0, len / 2, from)));
  for (let i = 0; i <= n; i++) {
    const k = lerp(from, to, i / n);
    const y = lerp(y0, len / 2, k);
    const material = y / (1 + strain); // where this point sat before the stretch
    const rib = Math.pow(Math.max(0, Math.cos((2 * Math.PI * material) / 0.055)), 10);
    const nk = 1 - 0.46 * neck * Math.exp(-((y / 0.11) ** 2));
    pts.push(new THREE.Vector2(SPEC_R * (1 + 0.16 * rib) * nk, y));
  }
  pts.push(new THREE.Vector2(0, lerp(y0, len / 2, to)));
  return pts;
}

export class World {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private site = new THREE.Group(); // everything that rides the ground motion
  private storeys: Storey[] = [];
  private focusMat: THREE.MeshLambertMaterial;
  private focusEdges: THREE.LineBasicMaterial;
  private cage = new THREE.Group();
  private redBar: THREE.Mesh;
  private stubs: THREE.Group;
  private spec = new THREE.Group();
  private specMat = new THREE.MeshStandardMaterial({ color: "#c2410c", roughness: 0.42, metalness: 0.35 });
  private specMeshes: THREE.Mesh[] = [];
  private marks: THREE.Mesh[] = [];
  private jaws: THREE.Mesh[] = [];
  private fog = new THREE.Fog(PAPER, 80, 200);
  private lastKey = "";

  constructor(canvas: HTMLCanvasElement, pixelRatio: number) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(STAGE_W, STAGE_H, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.background = PAPER;
    this.scene.fog = this.fog;

    const hemi = new THREE.HemisphereLight("#ffffff", "#ddd7ca", 1.9);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight("#fffaf1", 1.75);
    sun.position.set(-22, 34, 26);
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    sun.shadow.camera.left = -22;
    sun.shadow.camera.right = 22;
    sun.shadow.camera.top = 18;
    sun.shadow.camera.bottom = -14;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 90;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);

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

    // Ground, a faint site grid, the plinth and three trees.
    // The ground is the page itself, unlit paper, with the shadows laid on it.
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshBasicMaterial({ color: "#f4f0e7" }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -PLINTH - 0.002;
    this.site.add(ground);
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.ShadowMaterial({ color: "#3a3326", opacity: 0.2 }));
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = -PLINTH;
    shade.receiveShadow = true;
    this.site.add(shade);
    const grid = new THREE.GridHelper(120, 60, "#cfc6b4", "#e2dccf");
    grid.position.y = -PLINTH + 0.005;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.55;
    this.site.add(grid);
    this.site.add(solid(box(21.2, PLINTH, 8.0, 0, -PLINTH / 2, 0), frameMat));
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
      this.site.add(trunk, crown);
    }

    // Storeys. Each holds its columns and walls, and the slab and beams on top of it.
    for (let s = 0; s < 3; s++) {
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
      this.site.add(frame, slab);
      this.storeys.push({ frame, slab });
    }

    // The column we open: its concrete, which turns see-through, and the cage inside.
    this.focusMat = new THREE.MeshLambertMaterial({
      color: "#e2d9c7",
      transparent: true,
      opacity: 1,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    this.focusEdges = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.55 });
    const fc = box(COL, STOREY, COL, FOCUS.x, STOREY / 2, FOCUS.z);
    const focus = new THREE.Mesh(fc, this.focusMat);
    focus.castShadow = true;
    focus.receiveShadow = true;
    this.storeys[0].frame.add(focus, new THREE.LineSegments(new THREE.EdgesGeometry(fc, 25), this.focusEdges));
    const steel = new THREE.MeshStandardMaterial({ color: "#5d6b7a", roughness: 0.5, metalness: 0.4 });
    const tieMat = new THREE.MeshStandardMaterial({ color: "#7d8a98", roughness: 0.55, metalness: 0.3 });
    const red = new THREE.MeshStandardMaterial({ color: "#c2410c", roughness: 0.45, metalness: 0.3 });
    const off = 0.11;
    const corners: [number, number][] = [
      [-off, -off],
      [off, -off],
      [-off, off],
      [off, off],
    ];
    for (const [dx, dz] of corners.slice(0, 3)) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, STOREY + 0.6, 10), steel);
      bar.position.set(FOCUS.x + dx, STOREY / 2 + 0.3, FOCUS.z + dz);
      this.cage.add(bar);
    }
    this.redBar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, STOREY + 0.6, 12), red);
    this.redBar.position.set(FOCUS.x + off, STOREY / 2 + 0.3, FOCUS.z + off);
    this.cage.add(this.redBar);
    // When the middle of the red bar leaves, its two ends stay behind in the column.
    this.stubs = new THREE.Group();
    for (const [y0, y1] of [
      [0, 1.75 - SPEC_L / 2 - 0.02],
      [1.75 + SPEC_L / 2 + 0.02, STOREY + 0.6],
    ]) {
      const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, y1 - y0, 12), red);
      stub.position.set(FOCUS.x + off, (y0 + y1) / 2, FOCUS.z + off);
      this.stubs.add(stub);
    }
    this.stubs.visible = false;
    this.cage.add(this.stubs);
    // Ties, closer together near the floor and the beam, as ductile detailing asks.
    const tieYs: number[] = [];
    for (let y = 0.08; y < STOREY - 0.1;) {
      tieYs.push(y);
      y += y < 0.7 || y > STOREY - 1.2 ? 0.1 : 0.2;
    }
    for (const y of tieYs) {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.007, 4, 4), tieMat);
      tie.rotation.x = Math.PI / 2;
      tie.rotation.z = Math.PI / 4;
      tie.position.set(FOCUS.x, y, FOCUS.z);
      this.cage.add(tie);
    }
    this.cage.visible = false;
    this.storeys[0].frame.add(this.cage);

    // The specimen, its gauge marks and the testing machine's jaws.
    const jawMat = new THREE.MeshStandardMaterial({ color: "#2a333d", roughness: 0.6, metalness: 0.2 });
    for (let i = 0; i < 2; i++) {
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.13), jawMat);
      this.jaws.push(jaw);
      this.spec.add(jaw);
      const mark = new THREE.Mesh(new THREE.TorusGeometry(SPEC_R * 1.12, 0.0035, 6, 32), new THREE.MeshBasicMaterial({ color: INK }));
      mark.rotation.x = Math.PI / 2;
      this.marks.push(mark);
      this.spec.add(mark);
    }
    this.spec.visible = false;
    this.site.add(this.spec);
    this.scene.add(this.site);
  }

  private buildSpecimen(r: Rig) {
    const key = `${r.strain.toFixed(5)}|${r.neck.toFixed(4)}|${r.snap.toFixed(4)}`;
    if (key === this.lastKey) return;
    this.lastKey = key;
    for (const m of this.specMeshes) {
      this.spec.remove(m);
      m.geometry.dispose();
    }
    this.specMeshes = [];
    const len = SPEC_L * (1 + r.strain);
    const gap = 0.05 * r.snap;
    const parts: [number, number, number][] =
      r.snap > 0
        ? [
            [0, 0.5, -gap / 2],
            [0.5, 1, gap / 2],
          ]
        : [[0, 1, 0]];
    for (const [a, b, shift] of parts) {
      const pts = barProfile(len, r.strain, r.neck, a, b);
      // Once it snaps, each broken end narrows to a cup and cone.
      if (r.snap > 0) {
        const end = a === 0 ? pts.length - 2 : 1;
        pts[end].x *= 0.55;
      }
      const g = new THREE.LatheGeometry(pts, 40);
      g.translate(0, shift, 0);
      const m = new THREE.Mesh(g, this.specMat);
      m.castShadow = true;
      this.specMeshes.push(m);
      this.spec.add(m);
    }
    const half = len / 2;
    const gap2 = 0.05 * r.snap;
    this.jaws[0].position.set(0, -half - gap2 / 2 + 0.05, 0);
    this.jaws[1].position.set(0, half + gap2 / 2 - 0.05, 0);
    this.jaws[0].rotation.set(0, 0, Math.PI / 2);
    this.jaws[1].rotation.set(0, 0, Math.PI / 2);
    const gh = GAUGE * (1 + r.strain);
    this.marks[0].position.set(0, -gh - gap2 / 2, 0);
    this.marks[1].position.set(0, gh + gap2 / 2, 0);
  }

  render(t: number) {
    const r = rig(t);
    const shear = (s: number, grow: number) => {
      const y0 = LEVELS[s];
      const k = (r.floors[s + 1] - r.floors[s]) / STOREY;
      const c = r.floors[s] - k * y0;
      return new THREE.Matrix4().set(1, k * grow, 0, c + k * y0 * (1 - grow), 0, grow, 0, y0 * (1 - grow), 0, 0, 1, 0, 0, 0, 0, 1);
    };
    this.site.position.x = r.ground;
    this.storeys.forEach((st, s) => {
      const g = Math.max(r.grow[s], 1e-4);
      st.frame.visible = r.grow[s] > 0;
      st.frame.matrix.copy(shear(s, g));
      st.frame.matrixWorldNeedsUpdate = true;
      st.slab.visible = r.drop[s] > 0;
      st.slab.position.set(r.floors[s + 1], (1 - r.drop[s]) * 2.2, 0);
    });

    this.focusMat.opacity = 1 - 0.86 * r.xray;
    this.focusMat.depthWrite = r.xray < 0.05;
    this.focusEdges.opacity = 0.55 - 0.25 * r.xray;
    // Once the fog has closed in, the column the bar came from is gone, not a faint leftover.
    this.cage.visible = r.xray > 0 && r.fog < 1;
    const lifting = r.lift > 0;
    this.redBar.visible = !lifting;
    this.stubs.visible = lifting;

    this.spec.visible = lifting;
    if (lifting) {
      const { pos, rotZ } = specimenPose(r.lift);
      // The specimen lives in the swaying frame's ground floor, which is still by now.
      this.spec.position.copy(pos);
      this.spec.rotation.set(0, 0, rotZ);
      this.buildSpecimen(r);
      const jawsIn = clamp01((r.lift - 0.7) / 0.3);
      for (const j of this.jaws) j.visible = jawsIn > 0;
    }
    this.fog.near = r.fogNear;
    this.fog.far = r.fogFar;

    this.renderer.render(this.scene, cameraFor(r));
  }

  dispose() {
    this.renderer.dispose();
  }
}
