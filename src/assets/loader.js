import Scene from "../scene.js";

/** @import Asset from "./asset.js"; */
/** @import Vec2 from "../vec2.js"; */
/** @import Camera from "../camera.js"; */
/** @import { RenderViewport } from "../renderer.js"; */

/** @template {Record<string, Asset<unknown>>} T */
class Loader extends Scene {
  /** @type {Scene["layers"]} */
  layers = [
    { id: "loading", space: "screen", draw: (viewport, ctx) => this.#drawProgress(viewport, ctx) },
  ];

  /** @type {Record<string, { loaded: number, total: number, }>} */
  progress = {};
  progressPercentage = 0;
  maxSpeed = 3;
  isDone = false;
  /** @type {(() => void) | undefined} */
  #onReady;

  /**
   * @param {T} assets
   * @param {() => void} [onReady]
   */
  constructor(assets, onReady) {
    super();
    this.assets = assets;
    this.#onReady = onReady;
  }

  /** @returns {Promise<{ [K in keyof T]: T[K] extends Asset<infer V> ? V: never }>} */
  async load() {
    /**
     * @param {string} key
     * @returns {import("./asset.js").onProgressCallback}
     */
    const mkOnProgress = (key) => (loaded, total) => {
      this.progress[key] = { loaded, total };
    };
    const entries = await Promise.all(
      Object.entries(this.assets).map(async ([key, asset]) => [
        key,
        await asset.load(mkOnProgress(key)),
      ]),
    );

    this.isDone = true;
    return Object.fromEntries(entries);
  }

  /**
   * @param {number} dt
   * @param {Camera} _camera
   */
  update(dt, _camera) {
    const values = Object.values(this.progress);

    const { total, loaded } = values.reduce(
      (prev, curr) => ({
        loaded: prev.loaded + curr.loaded,
        total: prev.total + curr.total,
      }),
      { loaded: 0, total: 0 },
    );
    const progress = total > 0 ? Math.min(1, loaded / total) : this.progressPercentage;
    const target = this.isDone ? 1 : progress;
    if (this.isDone && values.length === 0) {
      this.progressPercentage = 1;
    } else {
      this.progressPercentage = Math.min(target, this.progressPercentage + this.maxSpeed * dt);
    }

    if (this.isDone && this.progressPercentage > 0.99) {
      const onReady = this.#onReady;
      this.#onReady = undefined;
      onReady?.();
    }
  }

  /**
   * @param {RenderViewport} viewport
   * @param {CanvasRenderingContext2D} ctx
   */
  #drawProgress(viewport, ctx) {
    const { width, height } = viewport;
    ctx.fillStyle = "black";
    ctx.fillRect(-width / 2, -height / 2, width, height);

    const progressBarWidth = Math.min(600, width - 80);
    const progressBarHeight = 40;

    const margin = 2;

    ctx.fillStyle = "white";
    ctx.fillRect(
      -progressBarWidth / 2,
      -progressBarHeight / 2,
      progressBarWidth,
      progressBarHeight,
    );
    ctx.fillStyle = "green";
    ctx.fillRect(
      -progressBarWidth / 2 + margin,
      -progressBarHeight / 2 + margin,
      (progressBarWidth - 2 * margin) * this.progressPercentage,
      progressBarHeight - 2 * margin,
    );
    if (this.progressPercentage > 0.99 && this.isDone) {
      this.showClickIndicator(viewport, ctx);
    }
  }

  /**
   * @param {Vec2} _pos
   * @param {boolean} _left
   */
  onClick(_pos, _left) {}

  /** @param {string} _key */
  keyUp(_key) {}

  /**
   * @param {string} _key
   * @returns {boolean}
   */
  keyDown(_key) {
    return false;
  }
}

export default Loader;
