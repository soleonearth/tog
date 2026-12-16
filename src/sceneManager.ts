import Camera from "./camera.js";
import Tween from "./tween.js";
import Vec2 from "./vec2.js";
import type Scene from "./scene.js";

export type SpawnPoint = Readonly<{ x: number; y: number }>;
export type SceneSpawn = Readonly<SpawnPoint & { name: string }>;
export type SceneEntry = Readonly<{ spawn?: SceneSpawn }>;
export type SceneRoute<Id extends string = string> = Readonly<{ to: Id; spawn?: string; fadeSeconds?: number }>;

/** A condition reads game progress when an exit is requested. */
export type SceneBranch<Id extends string = string> = SceneRoute<Id> & { when: () => boolean };
export type SceneExit<Id extends string = string> = SceneRoute<Id> | {
  branches: readonly SceneBranch<Id>[];
  fallback: SceneRoute<Id>;
};
export type BindExit = (name: string) => () => void;
export type SceneDefinition<Id extends string = string> = {
  create: (bindExit: BindExit, entry: SceneEntry) => Scene;
  exits?: Readonly<Record<string, SceneExit<Id>>>;
  spawns?: Readonly<Record<string, SpawnPoint>>;
  defaultSpawn?: string;
};
export type SceneRegistry<Id extends string = string> = Readonly<Record<Id, SceneDefinition<NoInfer<Id>>>>;

type ActiveScene<Id extends string> = Readonly<{
  id: Id;
  scene: Scene;
  camera: Camera;
  visit: symbol;
  spawn?: SceneSpawn;
}>;

enum FadePhase {
  Covering = "covering",
  Revealing = "revealing",
}

type SceneFade<Id extends string> = {
  destination: ActiveScene<Id>;
  halfDuration: number;
  opacity: Tween;
  phase: FadePhase;
};

class SceneManager<SceneId extends string = string> {
  readonly #registry: SceneRegistry<SceneId>;
  #active: ActiveScene<SceneId>;
  #pending: SceneRoute<SceneId> | null = null;
  #fade: SceneFade<SceneId> | null = null;

  constructor(registry: SceneRegistry<SceneId>, startId: NoInfer<SceneId>, startSpawn?: string) {
    if (!Object.hasOwn(registry, startId)) {
      throw new Error(`Unknown starting scene "${startId}"`);
    }
    for (const id of Object.keys(registry) as SceneId[]) {
      const definition = registry[id];
      for (const [name, { x, y }] of Object.entries(definition.spawns ?? {})) {
        if (!name.trim() || !Number.isFinite(x) || !Number.isFinite(y)) {
          throw new Error(`Scene "${id}" has an invalid spawn "${name}"`);
        }
      }
      if (definition.defaultSpawn !== undefined) {
        resolveSpawn(definition, definition.defaultSpawn, `Scene "${id}" default`, id);
      }

      for (const [name, exit] of Object.entries(definition.exits ?? {})) {
        const label = `Scene "${id}" exit "${name}"`;
        if ("branches" in exit) {
          exit.branches.forEach((branch, index) => {
            const branchLabel = `${label} branch ${index + 1}`;
            if (typeof branch.when !== "function") throw new Error(`${branchLabel} needs a condition`);
            validateRoute(registry, branch, branchLabel);
          });
          validateRoute(registry, exit.fallback, `${label} fallback`);
        } else {
          validateRoute(registry, exit, label);
        }
      }
    }

    this.#registry = registry;
    this.#active = this.#create(startId, startSpawn);
    this.#active.scene.onEnter();
  }

  get active() {
    return this.#active;
  }

  get inputScene() {
    return this.#pending || this.#fade ? null : this.#active.scene;
  }

  get fadeOpacity() {
    return this.#fade?.opacity.value ?? 0;
  }

  update(dt: number): void {
    if (this.#fade) {
      this.#updateFade(dt, this.#fade);
      return;
    }

    const { scene, camera } = this.#active;
    scene.update(dt, camera);
    const route = this.#pending;
    if (!route) return;

    this.#pending = null;
    const destination = this.#create(route.to, route.spawn);
    const halfDuration = (route.fadeSeconds ?? 0) / 2;
    if (halfDuration === 0) {
      this.#activate(destination);
      return;
    }

    const opacity = new Tween(0);
    opacity.tweenTo(1, halfDuration);
    this.#fade = { destination, halfDuration, opacity, phase: FadePhase.Covering };
  }

  #updateFade(dt: number, fade: SceneFade<SceneId>): void {
    fade.opacity.update(dt);
    if (!fade.opacity.finished) return;

    if (fade.phase === FadePhase.Revealing) {
      this.#fade = null;
      return;
    }

    fade.phase = FadePhase.Revealing;
    fade.opacity.tweenTo(0, fade.halfDuration);
    this.#activate(fade.destination);
  }

  #create(id: SceneId, requestedSpawn?: string): ActiveScene<SceneId> {
    const definition = this.#registry[id];
    const visit = Symbol(id);
    const spawn = resolveSpawn(definition, requestedSpawn, "Scene entry", id);
    const camera = new Camera();
    if (spawn) camera.position = new Vec2(spawn.x, spawn.y);

    const scene = definition.create((name) => {
      const exits = definition.exits;
      if (!exits || !Object.hasOwn(exits, name)) {
        throw new Error(`Scene "${id}" has no exit "${name}"`);
      }
      const exit = exits[name];

      return () => {
        // A callback belongs to one visit, including when its work finishes asynchronously.
        if (this.#active?.visit !== visit || this.#pending) return;
        if (this.#fade?.phase === FadePhase.Covering) return;
        // Evaluate the first matching branch once, when this visit requests the exit.
        this.#pending = "branches" in exit
          ? exit.branches.find((branch) => branch.when()) ?? exit.fallback
          : exit;
      };
    }, { spawn });
    return { id, scene, camera, visit, spawn };
  }

  #activate(destination: ActiveScene<SceneId>): void {
    const outgoing = this.#active;
    this.#active = destination;
    outgoing.scene.onExit();
    destination.scene.onEnter();
  }
}

function validateRoute<Id extends string>(
  registry: SceneRegistry<Id>,
  route: SceneRoute<Id> | undefined,
  label: string,
): void {
  if (!route) throw new Error(`${label} needs a destination`);
  if (!Object.hasOwn(registry, route.to)) {
    throw new Error(`${label} targets unknown scene "${route.to}"`);
  }
  resolveSpawn(registry[route.to], route.spawn, label, route.to);
  const duration = route.fadeSeconds ?? 0;
  if (!Number.isFinite(duration) || duration < 0) {
    throw new Error(`${label} has an invalid fade duration`);
  }
}

function resolveSpawn<Id extends string>(
  definition: SceneDefinition<Id>,
  requested: string | undefined,
  label: string,
  id: Id,
): SceneSpawn | undefined {
  const name = requested ?? definition.defaultSpawn;
  const spawns = definition.spawns;
  if (name === undefined) {
    if (spawns && Object.keys(spawns).length > 0) {
      throw new Error(`${label} needs a spawn for scene "${id}"`);
    }
    return;
  }
  if (!spawns || !Object.hasOwn(spawns, name)) {
    throw new Error(`${label} targets unknown spawn "${name}" in scene "${id}"`);
  }

  const { x, y } = spawns[name];
  return Object.freeze({ name, x, y });
}

export default SceneManager;
