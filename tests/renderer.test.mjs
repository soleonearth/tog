import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false },
});
after(() => server.close());

const { default: Renderer } = await server.ssrLoadModule("/src/renderer.ts");
const { default: RenderingContext } = await server.ssrLoadModule(
  "/src/renderingContext.ts",
);
const { default: Vec2 } = await server.ssrLoadModule("/src/vec2.ts");
const { default: TouchControls } = await server.ssrLoadModule("/src/touchControls.ts");

test("rendering context forwards vector coordinates and preserves canvas argument order", () => {
  const calls = [];
  const native = {
    globalAlpha: 1,
    drawImage(...args) {
      assert.equal(this, native);
      calls.push(["image", ...args]);
    },
    fillText(...args) {
      calls.push(["text", ...args]);
    },
  };
  const ctx = new RenderingContext(native);
  const image = {};
  const position = new Vec2(2, 3);
  const size = new Vec2(4, 5);

  ctx.drawImage(image, position);
  ctx.drawImage(image, position, size);
  ctx.drawImage(image, position, size, new Vec2(6, 7), new Vec2(8, 9));
  ctx.fillText("title", position);
  ctx.fillText("subtitle", position, 20);
  ctx.globalAlpha = 0.5;
  assert.equal(native.globalAlpha, 0.5);
  assert.equal(ctx.globalAlpha, 0.5);
  assert.deepEqual(calls, [
    ["image", image, 2, 3],
    ["image", image, 2, 3, 4, 5],
    ["image", image, 2, 3, 4, 5, 6, 7, 8, 9],
    ["text", "title", 2, 3],
    ["text", "subtitle", 2, 3, 20],
  ]);
});

test("layers interleave in draw order with independent transforms, opacity, and paths", (t) => {
  const output = [];
  const stack = [];
  const native = {
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    globalAlpha: 1,
    path: [],
    save() {
      const { x, y, scaleX, scaleY, globalAlpha } = this;
      stack.push({ x, y, scaleX, scaleY, globalAlpha });
    },
    restore() {
      Object.assign(this, stack.pop());
    },
    beginPath() {
      this.path = [];
    },
    moveTo(x, y) {
      this.path.push([x, y]);
    },
    translate(x, y) {
      this.x += x * this.scaleX;
      this.y += y * this.scaleY;
    },
    scale(x, y) {
      this.scaleX *= x;
      this.scaleY *= y;
    },
    resetTransform() {
      Object.assign(this, { x: 0, y: 0, scaleX: 1, scaleY: 1 });
    },
    clearRect(...rect) {
      output.push(["clear", ...rect]);
    },
    fillRect(x, y, width, height) {
      output.push([
        "fade",
        x * this.scaleX + this.x,
        y * this.scaleY + this.y,
        width * this.scaleX,
        height * this.scaleY,
        this.globalAlpha,
      ]);
    },
  };

  const bounds = { width: 1000, height: 500 };
  const canvas = {
    width: 0,
    height: 0,
    getBoundingClientRect: () => bounds,
    getContext: () => native,
  };
  const window = { devicePixelRatio: 1 };
  const originalWindow = globalThis.window;
  globalThis.window = window;
  t.after(() => {
    globalThis.window = originalWindow;
  });

  function layer(id, space) {
    return {
      id,
      space,
      draw(viewport, ctx) {
        output.push([
          id,
          native.x,
          native.y,
          ctx.globalAlpha,
          native.path.length,
          viewport,
          ctx.imageSmoothingEnabled,
        ]);
        ctx.translate(new Vec2(100, 200));
        ctx.globalAlpha = 0.25;
        ctx.moveTo(new Vec2(0, 0));
      },
    };
  }

  const renderer = new Renderer(canvas);
  const layers = [
    layer("terrain", "world"),
    layer("hud", "screen"),
    layer("effects", "world"),
  ];
  const camera = { position: new Vec2(30, -15) };
  const landscape = { width: 1600, height: 800 };
  renderer.render(layers, camera, 0.5);
  assert.deepEqual(output, [
    ["clear", 0, 0, 1000, 500],
    ["terrain", 481.25, 259.375, 1, 0, landscape, false],
    ["hud", 500, 250, 1, 0, landscape, false],
    ["effects", 481.25, 259.375, 1, 0, landscape, false],
    ["fade", 0, 0, 1000, 500, 0.5],
  ]);

  output.length = 0;
  camera.position.x = 80;
  bounds.width = 300;
  bounds.height = 600;
  window.devicePixelRatio = 3;
  native.imageSmoothingEnabled = true;
  renderer.render(layers, camera);
  const portrait = { width: 400, height: 800 };
  assert.equal(canvas.width, 900);
  assert.equal(canvas.height, 1800);
  assert.deepEqual(output, [
    ["clear", 0, 0, 900, 1800],
    ["terrain", 270, 933.75, 1, 0, portrait, false],
    ["hud", 450, 900, 1, 0, portrait, false],
    ["effects", 270, 933.75, 1, 0, portrait, false],
  ]);
});

test("pointer coordinates use the current canvas bounds in CSS pixels", () => {
  const bounds = { left: 56, top: 0, width: 600, height: 500 };
  const renderer = new Renderer({
    getContext: () => ({}),
    getBoundingClientRect: () => bounds,
  });

  assert.deepEqual(renderer.toGamePosition(56, 0), new Vec2(0, 0));
  assert.deepEqual(renderer.toGamePosition(356, 250), new Vec2(480, 400));
  assert.equal(renderer.toGamePosition(55, 250), null);
  assert.equal(renderer.toGamePosition(656, 250), null);

  Object.assign(bounds, { left: 0, top: 300, width: 300, height: 600 });
  assert.deepEqual(renderer.toGamePosition(150, 600), new Vec2(200, 400));
  assert.equal(renderer.toGamePosition(100, 299), null);
  assert.equal(renderer.toGamePosition(100, 900), null);

  const camera = { position: new Vec2(840, 20) };
  const tap = renderer.toGamePosition(195, 480);
  assert.deepEqual(renderer.toWorldPosition(tap, camera), new Vec2(900, -140));
});

test("canvas touch controls hit the drawn buttons and release when walking ends", (t) => {
  const originalMatchMedia = globalThis.matchMedia;
  const media = { matches: true };
  globalThis.matchMedia = () => media;
  t.after(() => { globalThis.matchMedia = originalMatchMedia; });

  const captured = new Set();
  const controls = new TouchControls({
    clientHeight: 800,
    setPointerCapture: (id) => captured.add(id),
    hasPointerCapture: (id) => captured.has(id),
    releasePointerCapture: (id) => captured.delete(id),
  });
  const movement = [];
  const scene = {
    canWalk: true,
    setTouchMovement: (...args) => movement.push(args),
  };
  const rectangles = [];
  const ctx = new RenderingContext({
    fillRect: (...args) => rectangles.push(args),
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    fill() {},
  });

  controls.update(scene);
  assert.equal(controls.layer.space, "screen");
  controls.layer.draw({ width: 400, height: 800 }, ctx);
  assert.deepEqual(rectangles[0], [-62, 280, 56, 56]);
  assert.deepEqual(rectangles[2], [6, 280, 56, 56]);
  assert.equal(controls.press(new Vec2(200, 708), 1), false);
  assert.equal(controls.press(new Vec2(166, 708), 1), true);
  assert.equal(controls.press(new Vec2(234, 708), 2), true);
  assert.equal(controls.release(1), true);
  assert.deepEqual(captured, new Set([2]));

  scene.canWalk = false;
  controls.update(scene);
  assert.equal(controls.layer, null);
  assert.equal(controls.isHeld, false);
  assert.equal(captured.size, 0);
  assert.deepEqual(movement, [["left", true], ["right", true], ["left", false], ["right", false]]);

  scene.canWalk = true;
  media.matches = false;
  controls.update(scene);
  assert.equal(controls.layer, null);
});
