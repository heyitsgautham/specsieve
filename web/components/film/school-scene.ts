// Scene 01 in 3D. A three-storey RC school block assembles, sways in an earthquake, opens one
// ground-floor column, and pulls one of its bars until it necks and snaps.
//
// World builds the WebGL scene once and draws any second of it. rig(t) in school-rig.ts says where
// the camera is and how far each part has moved, and World.render(t) draws that frame. Nothing
// keeps a clock, so the recorder's fake clock decides every frame and two takes come out the same.
import * as THREE from "three";
import { clamp01 } from "@/lib/clock";
import { barProfile, box } from "./school-geometry";
import { COL, FOCUS, GAUGE, LEVELS, type Rig, SPEC_L, SPEC_R, STAGE_H, STAGE_W, STOREY, cameraFor, rig, specimenPose } from "./school-rig";
import { INK, type Storey, buildGround, buildStorey, makeKit } from "./school-site";

const PAPER = new THREE.Color("#faf8f3");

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

    const kit = makeKit();
    this.site.add(...buildGround(kit));
    for (let s = 0; s < 3; s++) {
      const storey = buildStorey(s, kit);
      this.site.add(storey.frame, storey.slab);
      this.storeys.push(storey);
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
