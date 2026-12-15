import Scene from "../scene.js";

/** @import Asset from "./asset.js"; */
/** @import Vec2 from "../vec2.js"; */
/** @import Camera from "../camera.js"; */

/** @template {Record<string, Asset<unknown>>} T */
class Loader extends Scene {
  /** @type {Record<string, { loaded: number, total: number, }>} */
  progress = {};
  progressPercentage = 0;
  maxSpeed = 3;
  isDone = false;

  /** @param {T} assets */
  constructor(assets) {
    super();
    this.assets = assets;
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
   * @returns {"ready" | null}
   */
  update(dt, _camera) {
    const values = Object.values(this.progress);
    if (values.length === 0) return this.isDone ? "ready" : null;

    const { total, loaded } = values.reduce(
      (prev, curr) => ({
        loaded: prev.loaded + curr.loaded,
        total: prev.total + curr.total,
      }),
      { loaded: 0, total: 0 },
    );
    const progress = total > 0 ? Math.min(1, loaded / total) : this.progressPercentage;
    const target = this.isDone ? 1 : progress;
    this.progressPercentage = Math.min(target, this.progressPercentage + this.maxSpeed * dt);

    return this.progressPercentage > 0.99 && this.isDone ? "ready" : null;
  }

  /**
   * @param {HTMLCanvasElement} canvas
   * @param {CanvasRenderingContext2D} ctx
   */
  renderScreen(canvas, ctx) {
    ctx.fillStyle = "black";
    ctx.fillRect(
      -canvas.width / 2,
      -canvas.height / 2,
      canvas.width,
      canvas.height,
    );

    const progressBarWidth = Math.min(600, canvas.width - 80);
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
      this.showClickIndicator(canvas, ctx);
    }
  }

  /**
   * @param {HTMLCanvasElement} _canvas
   * @param {CanvasRenderingContext2D} _ctx
   */
  renderWorld(_canvas, _ctx) {}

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
