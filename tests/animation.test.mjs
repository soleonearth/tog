import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false },
});
after(() => server.close());

const { AnimationPlayback, keyframeClip, lerp } =
  await server.ssrLoadModule("/src/animation.ts");
const { defineSpriteClips } = await server.ssrLoadModule("/src/spriteClips.ts");
const { default: Sprite } = await server.ssrLoadModule("/src/sprite.ts");
const { default: Camera } = await server.ssrLoadModule("/src/camera.ts");
const { default: RenderingContext } = await server.ssrLoadModule(
  "/src/renderingContext.ts",
);
const { default: Vec2 } = await server.ssrLoadModule("/src/vec2.ts");
const { default: Tween } = await server.ssrLoadModule("/src/tween.ts");
const { default: TowerApproach } = await server.ssrLoadModule(
  "/src/scenes/003-into-the-tower.ts",
);

test("keyframe definitions can be reused with independent playheads", () => {
  const frames = [
    { time: 0, value: 0 },
    { time: 1, value: 8 },
  ];
  const clip = keyframeClip(frames, lerp);
  const first = new AnimationPlayback(clip);
  const second = new AnimationPlayback(clip);

  frames[1].value = 100;
  first.update(0.25);
  second.update(0.5);
  first.paused = true;
  first.update(0.5);
  assert.equal(first.value, 2);
  assert.equal(second.value, 4);
  assert.equal(clip.sample(0.75), 6);
  assert.throws(
    () => keyframeClip([{ time: -1, value: 1 }], lerp),
    /Invalid keyframe/,
  );
  assert.throws(
    () =>
      keyframeClip(frames, lerp, {
        markers: [{ time: 2, name: "outside" }],
      }),
    /Invalid animation marker/,
  );
});

test("loop markers keep timeline order across dropped frames and wrap boundaries", () => {
  const clip = keyframeClip(
    [
      { time: 0, value: 0 },
      { time: 1, value: 1 },
    ],
    lerp,
    {
      loop: true,
      markers: [
        { time: 1, name: "end" },
        { time: 0.25, name: "step" },
        { time: 0, name: "start" },
        { time: 0.25, name: "dust" },
        { time: 0.75, name: "land" },
      ],
    },
  );
  const events = [];
  const playback = new AnimationPlayback(clip, {
    onMarker: (name) => events.push(name),
  });

  playback.update(0);
  assert.deepEqual(events, ["start"]);
  playback.update(2.25);
  assert.deepEqual(events, [
    "start",
    "step",
    "dust",
    "land",
    "end",
    "start",
    "step",
    "dust",
    "land",
    "end",
    "start",
    "step",
    "dust",
  ]);
  assert.equal(playback.value, 0.25);

  events.length = 0;
  playback.seek(0.5);
  playback.update(0);
  assert.deepEqual(events, []);
  playback.update(0.5);
  assert.deepEqual(events, ["land", "end", "start"]);
  playback.cancel();
  playback.update(10);
  assert.deepEqual(events, ["land", "end", "start"]);
});

test("one-shots complete once and preserve unused time", () => {
  const events = [];
  const clip = keyframeClip(
    [
      { time: 0, value: 0 },
      { time: 0.5, value: 1 },
    ],
    lerp,
    {
      markers: [{ time: 0.5, name: "impact" }],
    },
  );
  const playback = new AnimationPlayback(clip, {
    onMarker: (name) => events.push(name),
    onComplete: () => events.push("complete"),
  });
  assert.equal(playback.update(0.75), 0.25);
  assert.equal(playback.value, 1);
  assert.equal(playback.update(0.5), 0.5);
  assert.deepEqual(events, ["impact", "complete"]);
});

test("sprite clips play by name and a one-shot resumes the base without resetting it", () => {
  const clips = defineSpriteClips({
    idle: { row: 0, frameCount: 3, frameSeconds: 0.125, loop: true },
    action: {
      row: 1,
      frames: [1, null],
      frameSeconds: 0.125,
      markers: [
        { time: 0, name: "swing" },
        { time: 0.125, name: "impact" },
      ],
    },
  });
  const image = { naturalWidth: 30, naturalHeight: 20 };
  const size = new Vec2(10, 10);
  const sprite = new Sprite(image, size, clips, "idle");
  let last;
  const ctx = new RenderingContext({
    save() {},
    restore() {},
    translate() {},
    scale() {},
    drawImage(_image, x, y) {
      last = [x, y];
    },
  });
  const frame = () => {
    last = undefined;
    sprite.render(ctx, new Vec2(0, 0), size);
    return last;
  };

  sprite.update(0.0625);
  sprite.play("idle");
  sprite.update(0.0625);
  assert.deepEqual(frame(), [10, 0]);
  const cues = [];
  sprite.playOnce("action", {
    onMarker: (name) => cues.push(name),
    onComplete: () => cues.push("complete"),
  });
  assert.deepEqual(frame(), [10, 10]);
  sprite.update(0.125);
  assert.equal(frame(), undefined);
  sprite.playOnce("action");
  assert.equal(frame(), undefined);
  sprite.update(0.25);
  assert.deepEqual(frame(), [20, 0]);
  assert.deepEqual(cues, ["swing", "impact", "complete"]);

  assert.throws(() => sprite.play("unknown"), /Unknown sprite clip/);
  assert.throws(
    () =>
      new Sprite({ naturalWidth: 20, naturalHeight: 20 }, size, clips, "idle"),
    /idle.*beyond the atlas/,
  );
});

test("a tween can retarget mid-flight and the gate uses one region for animation and interaction", () => {
  const tween = new Tween(0);
  tween.tweenTo(1, 1, (t) => t * t);
  tween.update(0.5);
  assert.equal(tween.value, 0.25);
  tween.tweenTo(0, 0.5);
  assert.equal(tween.value, 0.25);
  tween.update(0.25);
  assert.equal(tween.value, 0.125);

  let gateEntries = 0;
  const scene = new TowerApproach(
    { get: () => ({ naturalWidth: 900, naturalHeight: 700 }) },
    () => {
      gateEntries++;
    },
  );
  const camera = new Camera();
  const hint = scene.layers.find(({ id }) => id === "gate-hint");
  const ctx = new RenderingContext({ fillRect() {}, fillText() {} });
  const step = (x, dt) => {
    scene.player.position.x = x;
    scene.update(dt, camera);
    hint.draw({ width: 800, height: 600 }, ctx);
    return ctx.globalAlpha;
  };

  assert.equal(step(850, 0.1), 0);
  scene.keyUp("e");
  assert.equal(gateEntries, 0);
  assert.equal(step(851, 0.15), 0.5);
  assert.equal(step(851, 0.075), 0.75);
  assert.equal(step(850, 0), 0.75);
  assert.equal(step(850, 0.15), 0.375);
  assert.equal(step(851, 0), 0.375);
  assert.equal(step(851, 0.3), 1);

  assert.equal(scene.canWalk, true);
  scene.keyDown("ArrowRight");
  scene.setTouchMovement("left", true);
  assert.equal(scene.player.facing, "left");
  scene.setTouchMovement("left", false);
  assert.equal(scene.player.facing, "right");
  scene.setTouchMovement("right", true);
  scene.keyUp("ArrowRight");
  assert.equal(scene.player.state, "walking");

  scene.keyUp("e");
  assert.equal(scene.canWalk, false);
  assert.equal(scene.player.pressedKeys.size, 0);
  scene.setTouchMovement("left", true);
  assert.equal(scene.player.pressedKeys.size, 0);
  assert.equal(gateEntries, 0);
  scene.update(4, camera);
  assert.equal(gateEntries, 0);
  scene.update(1, camera);
  assert.equal(gateEntries, 1);
});

test("a mobile gate tap requires the prompt bounds and walking into range", (t) => {
  const originalMatchMedia = globalThis.matchMedia;
  globalThis.matchMedia = () => ({ matches: true });
  t.after(() => {
    globalThis.matchMedia = originalMatchMedia;
  });

  let gateEntries = 0;
  const scene = new TowerApproach(
    { get: () => ({ naturalWidth: 900, naturalHeight: 700 }) },
    () => { gateEntries++; },
    { x: 850, y: 0 },
  );
  const camera = new Camera();
  const screenPoint = new Vec2(50, 50);
  const prompt = new Vec2(900, -140);
  scene.onClick(screenPoint, true, prompt);
  assert.equal(scene.canWalk, true);

  scene.player.position.x = 875;
  scene.onClick(screenPoint, true, new Vec2(941, -140));
  scene.onClick(screenPoint, false, prompt);
  assert.equal(scene.canWalk, true);

  scene.onClick(screenPoint, true, prompt);
  assert.equal(scene.canWalk, false);
  scene.update(4, camera);
  scene.onClick(screenPoint, true, prompt);
  assert.equal(gateEntries, 0);
  scene.update(1, camera);
  assert.equal(gateEntries, 1);
});
