// Records the demo video from the running app, frame by frame, on a fake clock, so every
// take is identical and nothing depends on how busy the machine is.
//
// Copy this file to <repo>/recording/record.mjs, add playwright as a dev dependency, write
// recording/storyboard.mjs (format below), start the app, then:
//
//   node recording/record.mjs                       the full take
//   node recording/record.mjs --only 03-hero        re-record one scene into a slice
//
// Writes recording/out/demo.mp4 (or demo-<ids>.mp4 for --only), and recording/out/scenes.json,
// which voice_mux.py and voiceover_page.py read. scenes.json also records each scene's peak count
// of words on screen, sampled every half second, and the run warns when a scene passes maxWords
// (default 60). JPEG frames go to recording/out/frames-*/ and are deleted after encoding.
// Needs ffmpeg on PATH.
//
// Time. Before the page loads, Playwright's clock replaces Date, timers, requestAnimationFrame
// and performance.now, and each frame advances it by 1000/fps ms. runFor() rounds a fractional step
// up to a whole millisecond, so the recorder steps whole milliseconds that add up to exactly
// frame * 1000 / fps, or a 30 fps take's page clock runs 2% fast. CSS animations and
// transitions are paused and seeked to the same virtual time. If the app also exposes
// window.__story.advance(ms), it is called each frame too.
//
// storyboard.mjs:
//
//   export default {
//     url: "http://localhost:3108",            // base URL, ?film=1 is added to every goto
//     fps: 30, viewport: { width: 1600, height: 900, scale: 1.2 },   // 1.2 x 1600 = 1920 wide
//     title: "<Product> demo", leadIn: 0.3,     // leadIn, seconds of quiet before each voice line
//     clockStart: "2026-10-07T10:00:00",        // what Date.now() reads on the first frame
//     maxWords: 60,                             // on-screen word budget per scene, a wall of text above it
//     say: [["IS 694", "I S six nine four"]],  // pronunciation rows for voiceover.html
//     scenes: [
//       { id: "01-world", name: "The world", duration: 12,
//         screen: "what the viewer sees", line: "what the voice says, numbers from the engine",
//         async enter(ctx) { await ctx.goto("/"); },          // put the app in this scene's start state
//         at: { 2: (ctx) => ctx.click("[data-testid=play]"),  // seconds into the scene
//               7.5: (ctx) => ctx.story("setView", "field") } },
//     ],
//   };
//
// Make every scene's enter() self-contained, through a deep link or window.__story, so --only works.
//
// ctx: page, goto(path), click(selector, frames = 14), pointTo(selector, frames = 14),
//      hideCursor(), showCursor(), story(method, ...args), evaluate(fn, arg).
// The cursor is drawn by the page, eased over the given frames, and parks where it stops.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const here = path.dirname(new URL(import.meta.url).pathname);
const only = (process.argv.includes("--only") ? process.argv[process.argv.indexOf("--only") + 1] : "").split(",").filter(Boolean);
const sb = (await import(pathToFileURL(path.join(here, "storyboard.mjs")).href)).default;
const fps = sb.fps ?? 30;
const dt = 1000 / fps;
const vp = sb.viewport ?? { width: 1600, height: 900, scale: 1.2 };
const out = path.join(here, "out");
const tag = only.length ? `-${only.join("_")}` : "";
const frames = path.join(out, `frames${tag || "-full"}`);
rmSync(frames, { recursive: true, force: true });
mkdirSync(frames, { recursive: true });

// Scene windows on the full timeline, whatever is recorded. Word counts from an earlier take
// carry over for scenes this run doesn't record.
let prev = {};
try {
  prev = Object.fromEntries(JSON.parse(readFileSync(path.join(out, "scenes.json"), "utf8")).scenes.map((s) => [s.id, s.words]));
} catch {
  /* no earlier take, so no word counts to carry */
}
let t = 0;
const timeline = sb.scenes.map((s) => {
  const row = {
    id: s.id,
    name: s.name ?? s.id,
    start: +t.toFixed(3),
    end: +(t + s.duration).toFixed(3),
    screen: s.screen ?? "",
    line: s.line ?? "",
    words: prev[s.id],
  };
  t += s.duration;
  return row;
});
const writeScenes = () =>
  writeFileSync(
    path.join(out, "scenes.json"),
    JSON.stringify(
      {
        title: sb.title ?? "Demo",
        video: "recording/out/demo.mp4",
        duration: +t.toFixed(3),
        leadIn: sb.leadIn ?? 0.3,
        say: sb.say ?? [],
        scenes: timeline,
      },
      null,
      2,
    ),
  );
writeScenes();

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: vp.scale ?? 1 });
// install() fakes the timers but lets time flow in real time, so pause it straight away.
// From here only runFor() in advance() moves it.
const t0 = new Date(sb.clockStart ?? "2026-10-07T10:00:00").getTime();
await page.clock.install({ time: t0 - 1000 });
await page.clock.pauseAt(t0);
await page.addInitScript(() => {
  const draw = () => {
    if (document.getElementById("__cursor")) return;
    const c = document.createElement("div");
    c.id = "__cursor";
    c.style.cssText = "position:fixed;left:0;top:0;width:26px;height:26px;z-index:2147483647;pointer-events:none;display:none;transform:translate(-3px,-2px)";
    c.innerHTML =
      '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M3 2l17 9-7.5 1.8L9 20z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(c);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", draw);
  else draw();
});

let cursor = { x: vp.width * 0.82, y: vp.height * 0.9 };
let motion = null; // { from, to, n, i, then }
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const centre = async (sel) => {
  const b = await page.locator(sel).first().boundingBox();
  if (!b) throw new Error(`no element for ${sel}`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const setCursor = (p, show) =>
  page.evaluate(
    ([x, y, s]) => {
      const c = document.getElementById("__cursor");
      if (!c) return;
      c.style.left = x + "px";
      c.style.top = y + "px";
      if (s !== null) c.style.display = s ? "block" : "none";
    },
    [p.x, p.y, show],
  );

const ctx = {
  page,
  goto: async (p) => {
    const u = new URL(p, sb.url);
    u.searchParams.set("film", "1");
    await page.goto(u.href, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await setCursor(cursor, null);
  },
  pointTo: async (sel, n = 14, then = null) => {
    motion = { from: { ...cursor }, to: await centre(sel), n, i: 0, then };
    await setCursor(cursor, true);
  },
  click: (sel, n = 14) =>
    ctx.pointTo(sel, n, () =>
      page
        .locator(sel)
        .first()
        .evaluate((el) => el.click()),
    ),
  hideCursor: () => setCursor(cursor, false),
  showCursor: () => setCursor(cursor, true),
  story: (method, ...args) => page.evaluate(([m, a]) => window.__story?.[m]?.(...a), [method, args]),
  evaluate: (fn, arg) => page.evaluate(fn, arg),
};

// Words a viewer can see now: text nodes in the viewport, shown, and not clipped away by an
// overflow box, such as the hidden digits of an odometer.
// ponytail: ignores overlap, which is enough to catch a wall of text.
const wordsOnScreen = () =>
  page.evaluate(() => {
    let n = 0;
    const range = document.createRange();
    const meets = (a, b) => a.bottom > b.top && a.top < b.bottom && a.right > b.left && a.left < b.right;
    const view = { top: 0, left: 0, bottom: innerHeight, right: innerWidth };
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const text = walk.currentNode.textContent.trim();
      const el = walk.currentNode.parentElement;
      if (!text || !el || el.closest("#__cursor")) continue;
      range.selectNodeContents(walk.currentNode);
      const r = range.getBoundingClientRect();
      if (!r.width || !r.height || !meets(r, view)) continue;
      let shown = true;
      for (let e = el; e && shown; e = e.parentElement) {
        const st = getComputedStyle(e);
        shown = st.display !== "none" && st.visibility !== "hidden" && +st.opacity >= 0.15;
        if (shown && st.overflow !== "visible") shown = meets(r, e.getBoundingClientRect());
      }
      if (shown) n += text.split(/\s+/).length;
    }
    return n;
  });
const maxWords = sb.maxWords ?? 60;

let stepped = 0;
let framesDone = 0;
async function advance() {
  const target = Math.round(++framesDone * dt);
  await page.clock.runFor(target - stepped);
  stepped = target;
  await page.evaluate((ms) => {
    window.__story?.advance?.(ms);
    const seen = (window.__seen ??= new WeakMap());
    for (const a of document.getAnimations()) {
      if (a.playState === "finished") continue;
      const v = (seen.get(a) ?? 0) + ms;
      seen.set(a, v);
      a.pause();
      a.currentTime = v;
    }
  }, dt);
}

let n = 0;
for (const [i, s] of sb.scenes.entries()) {
  if (only.length && !only.includes(s.id)) continue;
  if (s.enter) await s.enter(ctx);
  const actions = Object.entries(s.at ?? {})
    .map(([k, fn]) => [Number(k), fn])
    .sort((a, b) => a[0] - b[0]);
  const count = Math.round(s.duration * fps);
  let words = 0;
  for (let f = 0; f < count; f++) {
    const sec = f / fps;
    while (actions.length && actions[0][0] <= sec + 1e-9) await actions.shift()[1](ctx);
    if (motion) {
      motion.i++;
      const k = ease(Math.min(1, motion.i / motion.n));
      cursor = { x: motion.from.x + (motion.to.x - motion.from.x) * k, y: motion.from.y + (motion.to.y - motion.from.y) * k };
      await setCursor(cursor, null);
      if (motion.i >= motion.n) {
        const then = motion.then;
        motion = null;
        if (then) await then();
      }
    }
    if (f % Math.round(fps / 2) === 0 || f === count - 1) words = Math.max(words, await wordsOnScreen());
    await page.screenshot({ path: path.join(frames, `${String(n++).padStart(6, "0")}.jpg`), type: "jpeg", quality: 90 });
    await advance();
  }
  timeline[i].words = words;
  process.stdout.write(
    `scene ${i + 1}/${sb.scenes.length} ${s.id}, ${n} frames, up to ${words} words on screen${words > maxWords ? `, OVER the ${maxWords}-word budget` : ""}\n`,
  );
}
await browser.close();
writeScenes();

const video = path.join(out, `demo${tag}.mp4`);
execFileSync(
  "ffmpeg",
  [
    "-y",
    "-loglevel",
    "error",
    "-framerate",
    String(fps),
    "-i",
    path.join(frames, "%06d.jpg"),
    "-vf",
    "scale=1920:1080:flags=lanczos",
    "-c:v",
    "libx264",
    "-preset",
    "slow",
    "-crf",
    "17",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    video,
  ],
  { stdio: "inherit" },
);
rmSync(frames, { recursive: true, force: true });
console.log(`wrote ${video}, ${n} frames, ${(n / fps).toFixed(1)} s, and recording/out/scenes.json`);
