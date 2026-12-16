import Camera from "./camera.js";
import Tween from "./tween.js";
import Vec2 from "./vec2.js";

/** @import Scene from "./scene.js"; */

/** @typedef {Readonly<{ x: number; y: number }>} SpawnPoint */
/** @typedef {Readonly<SpawnPoint & { name: string }>} SceneSpawn */
/** @typedef {Readonly<{ spawn?: SceneSpawn }>} SceneEntry */
/** @typedef {Readonly<{ to: string; spawn?: string; fadeSeconds?: number }>} SceneRoute */
/**
 * A condition reads game progress when an exit is requested.
 * @typedef {SceneRoute & { when: () => boolean }} SceneBranch
 */
/** @typedef {SceneRoute | { branches: readonly SceneBranch[]; fallback: SceneRoute }} SceneExit */
/** @typedef {(name: string) => () => void} BindExit */
/**
 * @typedef {{
 *   create: (bindExit: BindExit, entry: SceneEntry) => Scene;
 *   exits?: Readonly<Record<string, SceneExit>>;
 *   spawns?: Readonly<Record<string, SpawnPoint>>;
 *   defaultSpawn?: string;
 * }} SceneDefinition
 */
/** @typedef {Record<string, SceneDefinition>} SceneRegistry */
/** @typedef {{ id: string; scene: Scene; camera: Camera; visit: symbol; spawn?: SceneSpawn }} ActiveScene */
/**
 * @typedef {{
 *   destination: ActiveScene;
 *   halfDuration: number;
 *   opacity: Tween;
 *   revealing: boolean;
 * }} SceneFade
 */

class SceneManager {
  /** @type {SceneRegistry} */
  #registry;
  /** @type {ActiveScene} */
  #active;
  /** @type {SceneRoute | null} */
  #pending = null;
  /** @type {SceneFade | null} */
  #fade = null;

  /**
   * @param {SceneRegistry} registry
   * @param {string} startId
   * @param {string} [startSpawn]
   */
  constructor(registry, startId, startSpawn) {
    if (!Object.hasOwn(registry, startId)) {
      throw new Error(`Unknown starting scene "${startId}"`);
    }
    for (const [id, definition] of Object.entries(registry)) {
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

  /** @param {number} dt */
  update(dt) {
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
    this.#fade = { destination, halfDuration, opacity, revealing: false };
  }

  /**
   * @param {number} dt
   * @param {SceneFade} fade
   */
  #updateFade(dt, fade) {
    fade.opacity.update(dt);
    if (!fade.opacity.finished) return;

    if (fade.revealing) {
      this.#fade = null;
      return;
    }

    fade.revealing = true;
    fade.opacity.tweenTo(0, fade.halfDuration);
    this.#activate(fade.destination);
  }

  /**
   * @param {string} id
   * @param {string} [requestedSpawn]
   * @returns {ActiveScene}
   */
  #create(id, requestedSpawn) {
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
        if (this.#fade && !this.#fade.revealing) return;
        // Evaluate the first matching branch once, when this visit requests the exit.
        this.#pending = "branches" in exit
          ? exit.branches.find((branch) => branch.when()) ?? exit.fallback
          : exit;
      };
    }, { spawn });
    return { id, scene, camera, visit, spawn };
  }

  /** @param {ActiveScene} destination */
  #activate(destination) {
    const outgoing = this.#active;
    this.#active = destination;
    outgoing.scene.onExit();
    destination.scene.onEnter();
  }
}

/**
 * @param {SceneRegistry} registry
 * @param {SceneRoute | undefined} route
 * @param {string} label
 */
function validateRoute(registry, route, label) {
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

/**
 * @param {SceneDefinition} definition
 * @param {string | undefined} requested
 * @param {string} label
 * @param {string} id
 * @returns {SceneSpawn | undefined}
 */
function resolveSpawn(definition, requested, label, id) {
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
