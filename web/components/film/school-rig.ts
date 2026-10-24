// Scene 01's motion, as pure functions of the scene's seconds. rig(t) says where the camera is
// and how far each part of the block has moved, and gaugeMarks() places the overlay's labels.
// Nothing here keeps a clock or touches WebGL, so the recorder's fake clock decides every frame.
import * as THREE from "three";
import { clamp01, easeInOut, easeOut, win } from "@/lib/clock";

export const STAGE_W = 1600;
export const STAGE_H = 900;

// The block, in metres. Five bays along the front, a classroom and a corridor in depth.
export const XS = [-10, -6, -2, 2, 6, 10];
export const ZS = [-3.5, 0, 3.5];
export const LEVELS = [0, 3.5, 7, 10.5];
export const STOREY = 3.5;
export const COL = 0.4;
export const BEAM_W = 0.3;
export const BEAM_D = 0.5;
export const SLAB = 0.16;
export const PLINTH = 0.45;
export const WALL = 0.23;
/** The ground-floor column on the corridor side that the camera opens. */
export const FOCUS = { x: -2, z: 3.5 };
/** Where the pulled bar is held up for the camera, in front of that column. */
const SPEC = new THREE.Vector3(-2, 1.75, 5.2);
export const SPEC_L = 1.3; // specimen length, m
export const SPEC_R = 0.03; // drawn about three times a 20 mm bar, so it reads on screen
export const GAUGE = 0.45; // half the gauge length, m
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

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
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
export function specimenPose(lift: number) {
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
