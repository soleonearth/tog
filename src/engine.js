import Renderer from "./renderer.js";
import SceneManager from "./sceneManager.js";
import Vec2 from "./vec2.js";

/** @import Scene from "./scene.js"; */
/** @import { SceneRegistry } from "./sceneManager.js"; */

class Engine {
  /** @type {Map<string, { scene: Scene | null; key: string; captured: boolean }>} */
  #heldKeys = new Map();

  /**
   * @param {HTMLCanvasElement} canvas
   * @param {SceneRegistry} scenes
   * @param {string} startId
   * @param {string} [startSpawn]
   */
  constructor(canvas, scenes, startId, startSpawn) {
    this.renderer = new Renderer(canvas);
    this.scenes = new SceneManager(scenes, startId, startSpawn);
    this.attachEventListeners();
  }

  start() {
    /** @type {number | undefined} */
    let lastTime;
    /** @param {number} t */
    const _loop = (t) => {
      const dt = Math.max(0, t - (lastTime ?? t));
      this.loop(dt / 1000);
      lastTime = t;
      requestAnimationFrame(_loop);
    };
    requestAnimationFrame(_loop);
  }

  /** @param {number} dt */
  loop(dt) {
    this.scenes.update(dt);
    const { scene, camera } = this.scenes.active;
    this.renderer.render(scene.layers, camera, this.scenes.fadeOpacity);
  }

  attachEventListeners() {
    this.renderer.canvas.addEventListener("click", (e) => {
      e.preventDefault();
      this.scenes.inputScene?.onClick(new Vec2(e.clientX, e.clientY), true);
    });
    this.renderer.canvas.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      this.scenes.inputScene?.onClick(new Vec2(e.clientX, e.clientY), false);
    });
    document.addEventListener("keyup", (e) => {
      const id = e.code || e.key;
      const press = this.#heldKeys.get(id);
      this.#heldKeys.delete(id);
      if (press?.captured) e.preventDefault();

      const scene = this.scenes.inputScene;
      if (scene && press?.scene === scene) scene.keyUp(press.key);
    });
    document.addEventListener("keydown", (e) => {
      const id = e.code || e.key;
      const scene = this.scenes.inputScene;
      // Repeats belong to the scene where the key was originally pressed.
      const held = e.repeat ? this.#heldKeys.get(id) : undefined;
      const press = held ?? { scene, key: e.key, captured: false };
      this.#heldKeys.set(id, press);

      if (scene && press.scene === scene) {
        press.captured = scene.keyDown(press.key) || press.captured;
      }
      if (press.captured) e.preventDefault();
    });
  }
}

export default Engine;
