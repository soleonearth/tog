import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false },
});
after(() => server.close());

const { default: Renderer } = await server.ssrLoadModule("/src/renderer.ts");

test("layers interleave in draw order with independent transforms, opacity, and paths", (t) => {
  const output = [];
  const stack = [];
  const ctx = {
    x: 0,
    y: 0,
    globalAlpha: 1,
    path: [],
    save() {
      const { x, y, globalAlpha } = this;
      stack.push({ x, y, globalAlpha });
    },
    restore() { Object.assign(this, stack.pop()); },
    beginPath() { this.path = []; },
    translate(x, y) {
      this.x += x;
      this.y += y;
    },
    clearRect(...rect) { output.push(["clear", ...rect]); },
    fillRect(x, y, width, height) {
      output.push(["fade", x + this.x, y + this.y, width, height, this.globalAlpha]);
    },
  };

  const canvas = { width: 0, height: 0, getContext: () => ctx };
  const window = { innerWidth: 800, innerHeight: 600 };
  const originalWindow = globalThis.window;
  globalThis.window = window;
  t.after(() => { globalThis.window = originalWindow; });

  function layer(id, space) {
    return {
      id,
      space,
      draw(viewport, ctx) {
        output.push([id, ctx.x, ctx.y, ctx.globalAlpha, ctx.path.length, viewport.width]);
        ctx.translate(100, 200);
        ctx.globalAlpha = 0.25;
        ctx.path.push("point");
      },
    };
  }

  const renderer = new Renderer(canvas);
  const layers = [layer("terrain", "world"), layer("hud", "screen"), layer("effects", "world")];
  const camera = { position: { x: 30, y: -15 } };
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
