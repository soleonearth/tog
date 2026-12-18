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
    globalAlpha: 1,
    path: [],
    save() {
      const { x, y, globalAlpha } = this;
      stack.push({ x, y, globalAlpha });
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
      this.x += x;
      this.y += y;
    },
    clearRect(...rect) {
      output.push(["clear", ...rect]);
    },
    fillRect(x, y, width, height) {
      output.push([
        "fade",
        x + this.x,
        y + this.y,
        width,
        height,
        this.globalAlpha,
      ]);
    },
  };

  const canvas = { width: 0, height: 0, getContext: () => native };
  const window = { innerWidth: 800, innerHeight: 600 };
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
          viewport.width,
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
  renderer.render(layers, camera, 0.5);
  assert.deepEqual(output, [
    ["clear", 0, 0, 800, 600],
    ["terrain", 370, 315, 1, 0, 800],
    ["hud", 400, 300, 1, 0, 800],
    ["effects", 370, 315, 1, 0, 800],
    ["fade", 0, 0, 800, 600, 0.5],
  ]);

  output.length = 0;
  camera.position.x = 80;
  window.innerWidth = 840;
  renderer.render(layers, camera);
  assert.equal(canvas.width, 840);
  assert.deepEqual(output, [
    ["clear", 0, 0, 840, 600],
    ["terrain", 340, 315, 1, 0, 840],
    ["hud", 420, 300, 1, 0, 840],
    ["effects", 340, 315, 1, 0, 840],
  ]);
});
