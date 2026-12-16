import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false },
});
after(() => server.close());

const { default: Engine } = await server.ssrLoadModule("/src/engine.js");
const { default: Scene } = await server.ssrLoadModule("/src/scene.js");
const { default: SceneManager } = await server.ssrLoadModule("/src/sceneManager.js");
const { default: createScenes } = await server.ssrLoadModule("/src/game.js");
const { default: Loader } = await server.ssrLoadModule("/src/assets/loader.js");

class TestScene extends Scene {
  constructor(id, events, onUpdate) {
    super();
    this.id = id;
    this.events = events;
    this.onUpdate = onUpdate;
    this.layers = [
      { id: "screen", space: "screen", draw: () => events.push([id, "screen"]) },
      { id: "world", space: "world", draw: () => events.push([id, "world"]) },
    ];
  }

  onEnter() {
    this.events.push([this.id, "enter"]);
  }

  onExit() {
    this.events.push([this.id, "exit"]);
  }

  update(dt) {
    this.events.push([this.id, "update", dt]);
    this.onUpdate?.();
  }

  keyDown(key) {
    this.events.push([this.id, "keydown", key]);
    return true;
  }

  keyUp(key) {
    this.events.push([this.id, "keyup", key]);
  }

  onClick() {
    this.events.push([this.id, "click"]);
  }
}

test("a cut switches once at the update boundary and resets the camera", () => {
  const events = [];
  const scenes = new SceneManager({
    first: {
      create: (exit) => new TestScene("first", events, exit("next")),
      exits: { next: { to: "second" } },
    },
    second: {
      create: (exit) => new TestScene("second", events, exit("next")),
      exits: { next: { to: "third" } },
    },
    third: { create: () => new TestScene("third", events) },
  }, "first");

  scenes.active.camera.position.x = 900;
  scenes.update(0.125);
  assert.equal(scenes.active.id, "second");
  assert.equal(scenes.active.camera.position.x, 0);
  assert.deepEqual(events, [
    ["first", "enter"],
    ["first", "update", 0.125],
    ["first", "exit"],
    ["second", "enter"],
  ]);

  scenes.update(0.25);
  assert.equal(scenes.active.id, "third");
  assert.deepEqual(events.slice(4), [
    ["second", "update", 0.25],
    ["second", "exit"],
    ["third", "enter"],
  ]);
});

test("exit callbacks queue the first request and expire when their scene visit ends", async () => {
  const events = [];
  const scenes = new SceneManager({
    hub: {
      create: (exit) => Object.assign(new TestScene("hub", events), {
        takeStairs: exit("stairs"),
        openDoor: exit("door"),
      }),
      exits: { stairs: { to: "upper" }, door: { to: "lower" } },
    },
    upper: { create: () => new TestScene("upper", events) },
    lower: {
      create: (exit) => new TestScene("lower", events, exit("return")),
      exits: { return: { to: "hub" } },
    },
  }, "hub");

  const firstVisit = scenes.active.scene;
  await Promise.resolve().then(firstVisit.openDoor);
  firstVisit.takeStairs();
  assert.equal(scenes.active.scene, firstVisit);
  assert.equal(scenes.inputScene, null);
  scenes.update(0.01);
  assert.equal(scenes.active.id, "lower");
  scenes.update(0.01);
  assert.equal(scenes.active.id, "hub");
  assert.notEqual(scenes.active.scene, firstVisit);
  await Promise.resolve().then(firstVisit.openDoor);
  scenes.update(0.01);
  assert.equal(scenes.active.id, "hub");
  scenes.active.scene.takeStairs();
  scenes.update(0.01);
  assert.equal(scenes.active.id, "upper");

  const registry = createScenes();
  const read = new SceneManager(registry, "opening").active.scene;
  read.onClick(null, true);
  read.onClick(null, true);
  assert.equal(read.playback.index, 1);
  assert.equal(new SceneManager(registry, "opening").active.scene.playback.index, 0);
});

test("a fade hands off at full cover, freezes updates, and consumes transition input", () => {
  const events = [];
  const document = new EventTarget();
  const canvas = new EventTarget();
  const ctx = {
    clearRect() {},
    beginPath() {},
    save() {},
    restore() {},
    translate() {},
    fillRect(...rect) {
      events.push(["fade", this.globalAlpha, ...rect]);
    },
  };
  canvas.getContext = () => ctx;

  const oldWindow = globalThis.window;
  const oldDocument = globalThis.document;
  globalThis.window = { innerWidth: 800, innerHeight: 600 };
  globalThis.document = document;
  try {
    const engine = new Engine(canvas, {
      first: {
        create: (exit) => new TestScene("first", events, exit("next")),
        exits: { next: { to: "second", fadeSeconds: 1 } },
      },
      second: { create: () => new TestScene("second", events) },
    }, "first");

    function key(type, repeat = false) {
      const event = new Event(type, { cancelable: true });
      Object.assign(event, { key: "Enter", code: "Enter", repeat });
      document.dispatchEvent(event);
      return event.defaultPrevented;
    }

    assert.equal(key("keydown"), true);
    engine.loop(0.01);
    assert.equal(engine.scenes.inputScene, null);
    const click = Object.assign(new Event("click"), { clientX: 20, clientY: 40 });
    canvas.dispatchEvent(click);

    engine.loop(0.25);
    assert.equal(engine.scenes.active.id, "first");
    assert.deepEqual(events.at(-1), ["fade", 0.5, -400, -300, 800, 600]);
    engine.loop(0.3);
    assert.equal(engine.scenes.active.id, "second");
    assert.deepEqual(events.slice(-5), [
      ["first", "exit"], ["second", "enter"], ["second", "screen"], ["second", "world"],
      ["fade", 1, -400, -300, 800, 600],
    ]);
    engine.loop(0.25);
    assert.deepEqual(events.at(-1), ["fade", 0.5, -400, -300, 800, 600]);
    engine.loop(0.25);
    assert.equal(engine.scenes.fadeOpacity, 0);
    assert.equal(engine.scenes.inputScene.id, "second");
    assert.equal(events.some(([, event]) => event === "click"), false);
    assert.deepEqual(events.filter(([, event]) => event === "update"), [["first", "update", 0.01]]);

    assert.equal(key("keydown", true), true);
    key("keyup");
    assert.equal(events.some(([id, event]) => id === "second" && event.startsWith("key")), false);
    assert.equal(key("keydown"), true);
    key("keyup");
    engine.loop(0.016);
    assert.deepEqual(events.slice(-5), [
      ["second", "keydown", "Enter"], ["second", "keyup", "Enter"],
      ["second", "update", 0.016], ["second", "screen"], ["second", "world"],
    ]);
  } finally {
    globalThis.window = oldWindow;
    globalThis.document = oldDocument;
  }
});

test("invalid routes fail with scene and exit information", () => {
  const create = (exit) => new TestScene("source", [], exit("leave"));
  assert.throws(() => new SceneManager({}, "source"), /Unknown starting scene "source"/);
  assert.throws(() => new SceneManager({
    source: { create, exits: { leave: { to: "missing" } } },
  }, "source"), /Scene "source" exit "leave" targets unknown scene "missing"/);
  assert.throws(() => new SceneManager({
    source: { create, exits: { leave: { to: "source", fadeSeconds: -1 } } },
  }, "source"), /Scene "source" exit "leave" has an invalid fade duration/);
  assert.throws(() => new SceneManager({ source: { create } }, "source"), /Scene "source" has no exit "leave"/);
});

test("a failed factory leaves the outgoing scene active", () => {
  const events = [];
  const scenes = new SceneManager({
    source: {
      create: (exit) => new TestScene("source", events, exit("leave")),
      exits: { leave: { to: "destination", fadeSeconds: 0.5 } },
    },
    destination: { create: () => { throw new Error("factory failed"); } },
  }, "source");

  const active = scenes.active;
  assert.throws(() => scenes.update(0.01), /factory failed/);
  assert.equal(scenes.active, active);
  assert.equal(scenes.inputScene, active.scene);
  assert.deepEqual(events, [["source", "enter"], ["source", "update", 0.01]]);
});

test("boot can take its ready exit with no content length or initial elapsed time", async () => {
  let readyCalls = 0;
  const loader = new Loader({
    image: { load: async (onProgress) => { onProgress(10, 0); return {}; } },
  }, () => { readyCalls++; });

  const loading = loader.load();
  loader.update(0, null);
  assert.equal(readyCalls, 0);
  assert.equal(loader.progressPercentage, 0);
  await loading;
  loader.update(0.5, null);
  loader.update(0.5, null);
  assert.equal(readyCalls, 1);
  assert.equal(loader.progressPercentage, 1);
});
