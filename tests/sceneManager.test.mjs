import assert from "node:assert/strict";
import { after, test } from "node:test";
import { setImmediate as flushLoads } from "node:timers/promises";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, ws: false },
});
after(() => server.close());

const { default: Engine } = await server.ssrLoadModule("/src/engine.ts");
const { default: Scene } = await server.ssrLoadModule("/src/scene.ts");
const { default: SceneManager } = await server.ssrLoadModule(
  "/src/sceneManager.ts",
);
const { default: RenderingContext } = await server.ssrLoadModule(
  "/src/renderingContext.ts",
);
const { default: createGame } = await server.ssrLoadModule("/src/game.ts");
const { default: AssetStore } = await server.ssrLoadModule(
  "/src/assets/store.ts",
);
const { default: TowerApproach } = await server.ssrLoadModule(
  "/src/scenes/003-into-the-tower.ts",
);
const { default: HeadonsFloor } = await server.ssrLoadModule(
  "/src/scenes/005-headons-floor.ts",
);

class TestScene extends Scene {
  constructor(id, events, onUpdate) {
    super();
    this.id = id;
    this.events = events;
    this.onUpdate = onUpdate;
    this.layers = [
      {
        id: "screen",
        space: "screen",
        draw: () => events.push([id, "screen"]),
      },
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

  onClick({ x, y }, left) {
    this.events.push([this.id, "click", x, y, left]);
  }
}

test("a cut switches once at the update boundary and resets the camera", () => {
  const events = [];
  const scenes = new SceneManager(
    {
      first: {
        create: (exit) => new TestScene("first", events, exit("next")),
        exits: { next: { to: "second" } },
      },
      second: {
        create: (exit) => new TestScene("second", events, exit("next")),
        exits: { next: { to: "third" } },
      },
      third: { create: () => new TestScene("third", events) },
    },
    "first",
  );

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
  const scenes = new SceneManager(
    {
      hub: {
        create: (exit) =>
          Object.assign(new TestScene("hub", events), {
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
    },
    "hub",
  );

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

  const { scenes: registry } = createGame();
  const createOpening = () => registry.opening.create(() => () => {}, {});
  const read = createOpening();
  read.onClick(null, true);
  read.onClick(null, true);
  assert.equal(read.playback.index, 1);
  assert.equal(createOpening().playback.index, 0);
});

test("a story choice branches on shared progress and returns through named spawns", () => {
  const events = [];
  const progress = { passedTrial: false };
  const assets = { get: () => ({ naturalWidth: 900, naturalHeight: 700 }) };
  const scenes = new SceneManager(
    {
      approach: {
        create: (exit, { spawn }) =>
          new TowerApproach(assets, exit("gate"), spawn),
        defaultSpawn: "path",
        spawns: {
          path: { x: 0, y: 0 },
          "trial-door": { x: 880, y: 0 },
          "upper-door": { x: 920, y: 0 },
        },
        exits: {
          gate: {
            branches: [
              {
                when: () => progress.passedTrial,
                to: "upper",
                spawn: "arrival",
                fadeSeconds: 0.5,
              },
              { when: () => progress.passedTrial, to: "alternate" },
            ],
            fallback: { to: "trial" },
          },
        },
      },
      trial: {
        create: (exit) => {
          const returnToPath = exit("back");
          return Object.assign(new TestScene("trial", events), {
            pass() {
              progress.passedTrial = true;
              returnToPath();
            },
          });
        },
        exits: { back: { to: "approach", spawn: "trial-door" } },
      },
      upper: {
        create: (exit, { spawn }) =>
          Object.assign(new HeadonsFloor(assets, spawn), {
            goBack: exit("back"),
          }),
        spawns: { arrival: { x: 62, y: -12 } },
        exits: { back: { to: "approach", spawn: "upper-door" } },
      },
      alternate: { create: () => new TestScene("alternate", events) },
    },
    "approach",
  );

  function assertSpawn(id, name, x, y) {
    const { scene, camera, spawn } = scenes.active;
    assert.equal(scenes.active.id, id);
    assert.deepEqual(spawn, { name, x, y });
    assert.deepEqual(scene.player.position, camera.position);
    assert.notEqual(scene.player.position, camera.position);
    assert.equal(camera.position.x, x);
    assert.equal(camera.position.y, y);
  }

  assertSpawn("approach", "path", 0, 0);
  const firstVisit = scenes.active.scene;
  firstVisit.keyDown("d");
  scenes.update(4.4);
  firstVisit.keyUp("d");
  firstVisit.keyUp("e");
  scenes.update(0);
  assert.equal(scenes.active.id, "trial");

  scenes.active.scene.pass();
  scenes.update(0);
  assertSpawn("approach", "trial-door", 880, 0);
  const secondVisit = scenes.active.scene;
  assert.notEqual(secondVisit, firstVisit);
  assert.equal(secondVisit.player.pressedKeys.size, 0);
  assert.equal(progress.passedTrial, true);

  secondVisit.keyUp("e");
  // A story change after the gate has accepted a route applies to the next request.
  progress.passedTrial = false;
  scenes.update(0);
  assert.equal(scenes.active.scene, secondVisit);
  scenes.update(0.25);
  assertSpawn("upper", "arrival", 62, -12);
  assert.equal(scenes.fadeOpacity, 1);
  scenes.update(0.25);
  scenes.active.scene.goBack();
  scenes.update(0);
  assertSpawn("approach", "upper-door", 920, 0);
  assert.notEqual(scenes.active.scene, secondVisit);
});

test("a fade hands off at full cover, freezes updates, and consumes transition input", () => {
  const events = [];
  const document = new EventTarget();
  const canvas = new EventTarget();
  const ctx = {
    clearRect() {},
    beginPath() {},
    resetTransform() {},
    scale() {},
    save() {},
    restore() {},
    translate() {},
    fillRect(...rect) {
      events.push(["fade", this.globalAlpha, ...rect]);
    },
  };
  canvas.getContext = () => ctx;
  canvas.getBoundingClientRect = () => ({
    left: 20,
    top: 40,
    width: 800,
    height: 500,
  });

  const oldWindow = globalThis.window;
  const oldDocument = globalThis.document;
  globalThis.window = { devicePixelRatio: 1 };
  globalThis.document = document;
  try {
    const engine = new Engine(
      canvas,
      {
        first: {
          create: (exit) => new TestScene("first", events, exit("next")),
          exits: { next: { to: "second", fadeSeconds: 1 } },
        },
        second: { create: () => new TestScene("second", events) },
      },
      "first",
    );

    function key(type, repeat = false, name = "Enter") {
      const event = new Event(type, { cancelable: true });
      Object.assign(event, { key: name, code: name, repeat });
      document.dispatchEvent(event);
      return event.defaultPrevented;
    }

    function pointer(
      type,
      { x = 420, y = 290, button = 0, isPrimary = true } = {},
    ) {
      canvas.dispatchEvent(
        Object.assign(new Event(type), {
          clientX: x,
          clientY: y,
          button,
          pointerId: 1,
          isPrimary,
        }),
      );
    }

    assert.equal(key("keydown"), true);
    assert.equal(key("keydown", false, "ArrowRight"), true);
    engine.loop(0.01);
    assert.equal(engine.scenes.inputScene, null);
    assert.equal(key("keyup", false, "ArrowRight"), true);
    assert.ok(
      events.some(
        ([id, event, name]) =>
          id === "first" && event === "keyup" && name === "ArrowRight",
      ),
    );
    pointer("pointerdown");
    pointer("pointerup");

    engine.loop(0.25);
    assert.equal(engine.scenes.active.id, "first");
    assert.deepEqual(events.at(-1), ["fade", 0.5, -800, -500, 1600, 1000]);
    engine.loop(0.3);
    assert.equal(engine.scenes.active.id, "second");
    assert.deepEqual(events.slice(-5), [
      ["first", "exit"],
      ["second", "enter"],
      ["second", "screen"],
      ["second", "world"],
      ["fade", 1, -800, -500, 1600, 1000],
    ]);
    engine.loop(0.25);
    assert.deepEqual(events.at(-1), ["fade", 0.5, -800, -500, 1600, 1000]);
    engine.loop(0.25);
    assert.equal(engine.scenes.fadeOpacity, 0);
    assert.equal(engine.scenes.inputScene.id, "second");
    assert.equal(
      events.some(([, event]) => event === "click"),
      false,
    );
    assert.deepEqual(
      events.filter(([, event]) => event === "update"),
      [["first", "update", 0.01]],
    );

    assert.equal(key("keydown", true), true);
    key("keyup");
    assert.equal(
      events.some(([id, event]) => id === "second" && event.startsWith("key")),
      false,
    );
    assert.equal(key("keydown"), true);
    key("keyup");
    engine.loop(0.016);
    assert.deepEqual(events.slice(-5), [
      ["second", "keydown", "Enter"],
      ["second", "keyup", "Enter"],
      ["second", "update", 0.016],
      ["second", "screen"],
      ["second", "world"],
    ]);

    pointer("pointerdown");
    pointer("pointerup", { x: 0 });
    pointer("pointerdown", { x: 0 });
    pointer("pointerup");
    pointer("pointerdown", { isPrimary: false });
    pointer("pointerup");
    pointer("pointerdown");
    pointer("pointercancel");
    pointer("pointerup");
    pointer("pointerdown");
    pointer("pointerup");
    pointer("pointerdown", { button: 2 });
    pointer("pointerup", { button: 2 });
    assert.deepEqual(
      events.filter(([, event]) => event === "click"),
      [
        ["second", "click", 800, 500, true],
        ["second", "click", 800, 500, false],
      ],
    );
  } finally {
    globalThis.window = oldWindow;
    globalThis.document = oldDocument;
  }
});

test("invalid routes fail with scene and exit information", () => {
  const create = (exit) => new TestScene("source", [], exit("leave"));
  assert.throws(
    () => new SceneManager({}, "source"),
    /Unknown starting scene "source"/,
  );
  assert.throws(
    () =>
      new SceneManager(
        {
          source: { create, exits: { leave: { to: "missing" } } },
        },
        "source",
      ),
    /Scene "source" exit "leave" targets unknown scene "missing"/,
  );
  assert.throws(
    () =>
      new SceneManager(
        {
          source: {
            create,
            exits: { leave: { to: "source", fadeSeconds: -1 } },
          },
        },
        "source",
      ),
    /Scene "source" exit "leave" has an invalid fade duration/,
  );
  assert.throws(
    () => new SceneManager({ source: { create } }, "source"),
    /Scene "source" has no exit "leave"/,
  );
});

test("spawn points and every branch destination are validated before constructing a scene", () => {
  const create = () => new TestScene("room", []);
  const room = { create, spawns: { entry: { x: -32, y: 16 } } };

  const start = new SceneManager({ room }, "room", "entry");
  assert.deepEqual(start.active.spawn, { name: "entry", x: -32, y: 16 });
  assert.throws(
    () => new SceneManager({ room }, "room", "missing"),
    /unknown spawn "missing" in scene "room"/,
  );
  assert.throws(
    () =>
      new SceneManager(
        {
          room: {
            ...room,
            defaultSpawn: "entry",
            spawns: { entry: { x: NaN, y: 0 } },
          },
        },
        "room",
      ),
    /Scene "room" has an invalid spawn "entry"/,
  );

  assert.throws(
    () =>
      new SceneManager(
        {
          source: { create, exits: { back: { to: "room" } } },
          room,
        },
        "source",
      ),
    /Scene "source" exit "back" needs a spawn for scene "room"/,
  );
  assert.throws(
    () =>
      new SceneManager(
        {
          source: {
            create,
            exits: {
              back: {
                branches: [{ when: () => false, to: "room", spawn: "missing" }],
                fallback: { to: "room", spawn: "entry" },
              },
            },
          },
          room,
        },
        "source",
      ),
    /Scene "source" exit "back" branch 1 targets unknown spawn "missing" in scene "room"/,
  );
  assert.throws(
    () =>
      new SceneManager(
        {
          source: {
            create,
            exits: { back: { branches: [], fallback: { to: "room" } } },
          },
          room,
        },
        "source",
      ),
    /Scene "source" exit "back" fallback needs a spawn for scene "room"/,
  );
});

test("a failed factory leaves the outgoing scene active", () => {
  const events = [];
  const scenes = new SceneManager(
    {
      source: {
        create: (exit) => new TestScene("source", events, exit("leave")),
        exits: { leave: { to: "destination", fadeSeconds: 0.5 } },
      },
      destination: {
        create: () => {
          throw new Error("factory failed");
        },
      },
    },
    "source",
  );

  const active = scenes.active;
  assert.throws(() => scenes.update(0.01), /factory failed/);
  assert.equal(scenes.active, active);
  assert.equal(scenes.inputScene, active.scene);
  assert.deepEqual(events, [
    ["source", "enter"],
    ["source", "update", 0.01],
  ]);
});

test("boot loads only the first scene's assets and retries before activating it", async () => {
  const events = [];
  const attempts = [];
  const font = Promise.withResolvers();
  const store = new AssetStore({
    font: {
      load: (report) => {
        attempts.push("font");
        report(10, 0);
        if (attempts.length === 1) return Promise.reject(new Error("offline"));
        return font.promise;
      },
    },
    sprite: {
      load: async () => {
        attempts.push("sprite");
        return {};
      },
    },
  });
  const registry = {
    opening: {
      assets: ["font"],
      create: () => {
        assert.equal(store.get("font"), "decoded font");
        return new TestScene("opening", events);
      },
    },
    later: { assets: ["sprite"], create: () => new TestScene("later", events) },
  };
  assert.throws(
    () =>
      new SceneManager(
        {
          ...registry,
          unused: {
            assets: ["missing"],
            create: () => new TestScene("unused", events),
          },
        },
        "opening",
        undefined,
        store,
      ),
    /Scene "unused" requires unknown asset "missing"/,
  );
  assert.deepEqual(events, []);
  const scenes = new SceneManager(registry, "opening", undefined, store);
  assert.equal(scenes.active, null);
  scenes.update(0);
  await flushLoads();
  assert.deepEqual(attempts, ["font"]);
  assert.equal(scenes.active, null);
  scenes.inputScene.keyDown("Enter");
  await flushLoads();
  assert.deepEqual(attempts, ["font", "font"]);

  scenes.update(0);
  const rectangles = [];
  const ctx = new RenderingContext({
    fillRect: (...rect) => rectangles.push(rect),
  });
  scenes.renderView.layers[0].draw({ width: 800, height: 600 }, ctx);
  assert.ok(rectangles.every((rect) => rect.every(Number.isFinite)));
  assert.ok(
    rectangles.at(-1)[2] > 0,
    "unknown content length uses an indeterminate bar",
  );
  font.resolve("decoded font");
  await flushLoads();
  assert.equal(scenes.active, null);
  scenes.update(0.5);
  assert.equal(scenes.active.id, "opening");
  assert.deepEqual(events, [["opening", "enter"]]);
});

test("a delayed destination cannot enter after cancelling its load", async () => {
  const events = [];
  const download = Promise.withResolvers();
  const store = new AssetStore({ tiles: { load: () => download.promise } });
  const scenes = new SceneManager(
    {
      source: {
        create: (exit) =>
          Object.assign(new TestScene("source", events), {
            leave: exit("leave"),
          }),
        exits: { leave: { to: "room", fadeSeconds: 0.5 } },
      },
      room: { assets: ["tiles"], create: () => new TestScene("room", events) },
    },
    "source",
    undefined,
    store,
  );
  const outgoing = scenes.active;
  outgoing.scene.leave();
  scenes.update(0.01);
  assert.equal(scenes.inputScene, null);
  scenes.update(0.25);
  assert.equal(scenes.renderView.layers[0].id, "loading");
  assert.equal(scenes.active, outgoing);
  scenes.inputScene.keyDown("Escape");
  scenes.update(0);
  assert.equal(scenes.fadeOpacity, 1);
  assert.equal(scenes.renderView.layers[0].id, "screen");
  download.resolve({});
  await flushLoads();
  scenes.update(0.25);
  assert.equal(scenes.active, outgoing);
  assert.equal(scenes.inputScene, outgoing.scene);
  assert.equal(
    events.some(([id, event]) => id === "source" && event === "exit"),
    false,
  );
  assert.equal(
    events.some(([id]) => id === "room"),
    false,
  );

  outgoing.scene.leave();
  scenes.update(0);
  assert.equal(
    scenes.renderView.layers[0].id,
    "screen",
    "cached tiles skip the loading screen",
  );
  scenes.update(0.25);
  assert.equal(scenes.active.id, "room");
});

test("asset requests share transfers and retry only failed keys", async () => {
  const calls = [];
  const firstSprite = Promise.withResolvers();
  let reportSprite;
  const store = new AssetStore({
    font: {
      load: async () => {
        calls.push("font");
        return "font";
      },
    },
    sprite: {
      load: (report) => {
        calls.push("sprite");
        reportSprite = report;
        return calls.filter((key) => key === "sprite").length === 1
          ? firstSprite.promise
          : Promise.resolve("sprite");
      },
    },
  });
  assert.throws(() => store.get("sprite"), /not ready/);
  assert.throws(() => store.get("missing"), /Unknown asset/);

  const firstController = new AbortController();
  const observed = [];
  const keepWatching = [];
  const results = Promise.allSettled([
    store.load(
      ["font", "sprite"],
      (progress) => observed.push(progress),
      firstController.signal,
    ),
    store.load(["sprite"], (progress) => keepWatching.push(progress)),
  ]);
  await flushLoads();
  assert.deepEqual(calls, ["font", "sprite"]);
  assert.equal(store.get("font"), "font");
  firstController.abort();
  reportSprite(20, 60);
  assert.equal(
    observed.some(({ name }) => name === "sprite"),
    false,
  );
  assert.equal(keepWatching.at(-1).loaded, 20);
  firstSprite.reject(new Error("offline"));
  const failed = await results;
  assert.ok(
    failed.every(
      (result) =>
        result.status === "rejected" && result.reason.asset === "sprite",
    ),
  );

  await store.load(["font", "sprite"]);
  assert.deepEqual(calls, ["font", "sprite", "sprite"]);
  assert.equal(store.get("sprite"), "sprite");
});
