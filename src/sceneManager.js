import Camera from "./camera.js";

/** @import Scene from "./scene.js"; */

/** @typedef {{ to: string; fadeSeconds?: number }} SceneRoute */
/** @typedef {{ create: () => Scene; exits?: Record<string, SceneRoute> }} SceneDefinition */
/** @typedef {Record<string, SceneDefinition>} SceneRegistry */
/** @typedef {{ id: string; scene: Scene; camera: Camera }} ActiveScene */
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
    return this.#fade ? null : this.#active.scene;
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

    const { id, scene, camera } = this.#active;
    const exit = scene.update(dt, camera);
    if (exit === null) return;

    const exits = this.#registry[id].exits;
    if (!exits || !Object.hasOwn(exits, exit)) {
      throw new Error(`Scene "${id}" requested unknown exit "${exit}"`);
    }

    const route = exits[exit];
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

    this.#activate(fade.destination);
    fade.revealing = true;
    fade.elapsed = 0;
  }

  /**
   * @param {string} id
   * @returns {ActiveScene}
   */
  #create(id) {
    return { id, scene: this.#registry[id].create(), camera: new Camera() };
  }

  /** @param {ActiveScene} destination */
  #activate(destination) {
    this.#active.scene.onExit();
    this.#active = destination;
    this.#active.scene.onEnter();
  }
}

export default SceneManager;
