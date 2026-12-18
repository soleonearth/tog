import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false },
});
after(() => server.close());

const { default: TextPlayback } = await server.ssrLoadModule(
  "/src/textPlayback.ts",
);
const { drawTextPage } = await server.ssrLoadModule("/src/textLayout.ts");
const { default: TextScene } = await server.ssrLoadModule("/src/textScene.ts");
const { default: DialogScene } = await server.ssrLoadModule(
  "/src/dialogScene.ts",
);
const { default: createOpening } = await server.ssrLoadModule(
  "/src/scenes/001-opening-narration.ts",
);
const { default: createRachelScene } = await server.ssrLoadModule(
  "/src/scenes/002-rachel.ts",
);
const { default: RenderingContext } = await server.ssrLoadModule(
  "/src/renderingContext.ts",
);
const { default: Vec2 } = await server.ssrLoadModule("/src/vec2.ts");

function sample(playback, index = 0) {
  return playback.sample(playback.page.spans[index]);
}

function drawScene(scene, ctx) {
  const rendering = new RenderingContext(ctx);
  for (const layer of scene.layers) {
    layer.draw({ width: 800, height: 600 }, rendering);
  }
}

function recordingContext() {
  const draws = [];
  const states = [];
  return {
    draws,
    font: "10px monospace",
    globalAlpha: 0.8,
    textAlign: "center",
    measureText: (text) => ({ width: text.length * 10 }),
    fillText(text, x, y) {
      draws.push({ text, x, y, alpha: this.globalAlpha });
    },
    save() {
      states.push({ globalAlpha: this.globalAlpha, textAlign: this.textAlign });
    },
    restore() {
      Object.assign(this, states.pop());
    },
    fillRect() {},
    scale() {},
    drawImage() {},
  };
}

test("plain pages reveal whole graphemes at the existing typewriter cadence", () => {
  const emoji = "👩‍🚀";
  const text = `e\u0301${emoji}!`;
  const playback = new TextPlayback([text], 0.1);

  playback.update(0.1);
  assert.equal(text.slice(0, sample(playback).length), "e\u0301");
  playback.update(0.1);
  assert.equal(text.slice(0, sample(playback).length), `e\u0301${emoji}`);
  assert.equal(playback.ready, false);
  playback.update(0.1);
  assert.equal(sample(playback).length, text.length);
  assert.equal(playback.ready, true);
  assert.equal(playback.finished, false);
});

test("a later span can start first while typing and entrance effects overlap", () => {
  const playback = new TextPlayback(
    [
      {
        spans: [
          { text: "First ", start: 0.5, charDelay: 0.05 },
          {
            text: "last",
            start: 0,
            charDelay: 0,
            enter: { duration: 1, opacity: 0, y: 8 },
          },
        ],
      },
    ],
    0.1,
  );

  playback.update(0.25);
  assert.equal(sample(playback, 0).length, 0);
  assert.deepEqual(sample(playback, 1), {
    length: 4,
    opacity: 0.25,
    x: 0,
    y: 6,
  });
  playback.update(0.35);
  assert.equal(sample(playback, 0).length, 2);
  assert.equal(playback.ready, false);
  playback.update(15);
  assert.equal(sample(playback, 0).length, 6);
  assert.deepEqual(sample(playback, 1), { length: 4, opacity: 1, x: 0, y: 0 });
  assert.equal(playback.ready, true);
  assert.equal(playback.index, 0);
});

test("advance settles an active page, then resets the clock for the next page", () => {
  const playback = new TextPlayback(
    [
      {
        spans: [
          {
            text: "A",
            start: 2,
            enter: { duration: 1, x: 8 },
            idle: { duration: 1, y: 4 },
          },
        ],
      },
      { spans: [{ text: "B", charDelay: 0, idle: { duration: 1, y: 4 } }] },
    ],
    0.1,
  );

  playback.advance();
  assert.equal(playback.index, 0);
  assert.deepEqual(sample(playback), { length: 1, opacity: 1, x: 0, y: 0 });
  playback.update(3.5);
  assert.equal(sample(playback).y, 0);
  playback.advance();
  assert.equal(playback.index, 1);
  assert.equal(sample(playback).y, 0);
  playback.update(0.5);
  assert.equal(sample(playback).y, 4);
  assert.equal(playback.ready, true);
  playback.advance();
  assert.equal(playback.finished, true);
});

test("full-page layout holds visible text in place and reflows live playback", () => {
  const playback = new TextPlayback(
    [
      {
        spans: [
          { text: "head ", start: 1, charDelay: 0 },
          { text: "word", start: 0, charDelay: 0 },
        ],
      },
    ],
    0.1,
  );
  const ctx = recordingContext();
  const rendering = new RenderingContext(ctx);
  const options = {
    position: new Vec2(0, 0),
    width: 100,
    lineHeight: 20,
    center: true,
  };

  drawTextPage(rendering, playback, options);
  const earlyWord = ctx.draws.pop();
  assert.deepEqual(earlyWord, { text: "word", x: 5, y: -10, alpha: 0.8 });
  assert.equal(ctx.draws.length, 0);
  playback.update(1);
  drawTextPage(rendering, playback, options);
  assert.deepEqual(ctx.draws.pop(), earlyWord);
  drawTextPage(rendering, playback, { ...options, width: 55 });
  assert.deepEqual(ctx.draws.pop(), { text: "word", x: -20, y: 0, alpha: 0.8 });
  assert.equal(playback.ready, true);
  assert.equal(ctx.textAlign, "center");
  assert.equal(ctx.globalAlpha, 0.8);
});

test("both scene views reveal before advancing via their normal input methods", () => {
  const page = { spans: [{ text: "word", start: 2 }] };
  const portrait = { image: {}, start: { x: 0, y: 0 }, size: { x: 20, y: 20 } };
  let completions = 0;
  const onComplete = () => {
    completions++;
  };
  const scenes = [
    new TextScene([page], onComplete),
    new DialogScene(
      [{ name: "NPC", sprite: portrait }],
      [{ character: "NPC", text: page, isLeft: true }],
      onComplete,
    ),
  ];

  for (const scene of scenes) {
    const ctx = recordingContext();
    const before = completions;
    assert.equal(scene.keyDown("d"), false);
    assert.equal(scene.keyDown("Enter"), true);
    scene.update(0.1, null);
    assert.equal(completions, before);
    drawScene(scene, ctx);
    assert.ok(ctx.draws.some(({ text }) => text === "word"));
    assert.ok(ctx.draws.some(({ text }) => text === "[Click]"));
    scene.onClick(null, true);
    assert.equal(completions, before + 1);
    scene.update(0.1, null);
    scene.onClick(null, true);
    assert.equal(completions, before + 1);

    scene.onTransitionCancelled();
    assert.equal(scene.playback.finished, false);
    assert.equal(scene.playback.ready, true);
    scene.onClick(null, true);
    assert.equal(completions, before + 2);
  }
});

test("the opening and Rachel's dialogue use the original plain typewriter", () => {
  const ctx = recordingContext();
  const opening = createOpening();

  opening.update(0.5, null);
  drawScene(opening, ctx);
  assert.deepEqual(ctx.draws[0], { text: "What ", x: 0, y: -20, alpha: 0.8 });

  const rachel = createRachelScene({ get: () => ({}) });
  rachel.keyDown("Enter");
  rachel.keyDown("Enter");
  rachel.update(0.4, null);
  ctx.draws.length = 0;
  drawScene(rachel, ctx);
  assert.deepEqual(
    ctx.draws.filter(({ text }) => text).map(({ text }) => text),
    ["Bam:", "Where-", "W"],
  );
});

test("blank scenes, instant pages, and invalid authoring data are handled explicitly", () => {
  let completions = 0;
  const onComplete = () => {
    completions++;
  };
  new TextScene([], onComplete).update(0.1, null);
  new DialogScene([], [], onComplete).update(0.1, null);
  assert.equal(completions, 2);

  const playback = new TextPlayback(
    [
      {
        instant: true,
        spans: [{ text: "now", start: 10, enter: { duration: 2, opacity: 0 } }],
      },
    ],
    0.1,
  );
  assert.deepEqual(sample(playback), { length: 3, opacity: 1, x: 0, y: 0 });
  assert.equal(playback.ready, true);

  assert.throws(
    () =>
      new TextPlayback(
        [{ id: "greeting", spans: [{ text: "hello", start: -1 }] }],
        0.1,
      ),
    /Text page greeting, span 1 has invalid reveal timing/,
  );
});
