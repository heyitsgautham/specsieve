// Geometry builders for the school block and the pulled bar in scene 01.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { SPEC_R, lerp } from "./school-rig";

export function box(w: number, h: number, d: number, x: number, y: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

/** A wall panel with rectangular openings, built in its own plane then turned into place. */
export function panel(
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

export function merged(parts: THREE.BufferGeometry[]) {
  const g = mergeGeometries(parts.map(plain), false);
  if (!g) throw new Error("merge failed");
  return g;
}

/** A specimen bar, lathed along y, with ribs, a neck at the middle, and closed ends. */
export function barProfile(len: number, strain: number, neck: number, from: number, to: number) {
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
