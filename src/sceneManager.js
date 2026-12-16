import Camera from "./camera.js";

/** @import Scene from "./scene.js"; */

/** @typedef {{ to: string; fadeSeconds?: number }} SceneRoute */
/** @typedef {(name: string) => () => void} BindExit */
/** @typedef {{ create: (bindExit: BindExit) => Scene; exits?: Record<string, SceneRoute> }} SceneDefinition */
/** @typedef {Record<string, SceneDefinition>} SceneRegistry */
/** @typedef {{ id: string; scene: Scene; camera: Camera; visit: symbol }} ActiveScene */
/**
 * @typedef {{
 *   destination: ActiveScene;
 *   halfDuration: number;
 *   elapsed: number;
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
   */
  constructor(registry, startId) {
    if (!Object.hasOwn(registry, startId)) {
      throw new Error(`Unknown starting scene "${startId}"`);
    }
    for (const [id, definition] of Object.entries(registry)) {
      for (const [exit, route] of Object.entries(definition.exits ?? {})) {
        if (!Object.hasOwn(registry, route.to)) {
          throw new Error(`Scene "${id}" exit "${exit}" targets unknown scene "${route.to}"`);
        }
        const duration = route.fadeSeconds ?? 0;
        if (!Number.isFinite(duration) || duration < 0) {
          throw new Error(`Scene "${id}" exit "${exit}" has an invalid fade duration`);
        }
      }
    }

    this.#registry = registry;
    this.#active = this.#create(startId);
    this.#active.scene.onEnter();
  }

  get active() {
    return this.#active;
  }

  get inputScene() {
    return this.#pending || this.#fade ? null : this.#active.scene;
  }

  get fadeOpacity() {
    const fade = this.#fade;
    if (!fade) return 0;

    const progress = fade.elapsed / fade.halfDuration;
    return fade.revealing ? 1 - progress : progress;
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
    const destination = this.#create(route.to);
    const halfDuration = (route.fadeSeconds ?? 0) / 2;
    if (halfDuration === 0) {
      this.#activate(destination);
      return;
    }

    this.#fade = { destination, halfDuration, elapsed: 0, revealing: false };
  }

  /**
   * @param {number} dt
   * @param {SceneFade} fade
   */
  #updateFade(dt, fade) {
    fade.elapsed = Math.min(fade.elapsed + dt, fade.halfDuration);
    if (fade.elapsed < fade.halfDuration) return;

    if (fade.revealing) {
      this.#fade = null;
      return;
    }

    fade.revealing = true;
    fade.elapsed = 0;
    this.#activate(fade.destination);
  }

  /**
   * @param {string} id
   * @returns {ActiveScene}
   */
  #create(id) {
    const definition = this.#registry[id];
    const visit = Symbol(id);
    const scene = definition.create((name) => {
      const exits = definition.exits;
      if (!exits || !Object.hasOwn(exits, name)) {
        throw new Error(`Scene "${id}" has no exit "${name}"`);
      }
      const route = exits[name];

      return () => {
        // A callback belongs to one visit, including when its work finishes asynchronously.
        if (this.#active?.visit !== visit || this.#pending) return;
        if (this.#fade && !this.#fade.revealing) return;
        this.#pending = route;
      };
    });
    return { id, scene, camera: new Camera(), visit };
  }

  /** @param {ActiveScene} destination */
  #activate(destination) {
    const outgoing = this.#active;
    this.#active = destination;
    outgoing.scene.onExit();
    destination.scene.onEnter();
  }
}

export default SceneManager;
