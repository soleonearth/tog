import Scene from "../scene.js";

/** @import Asset from "./asset.js"; */

/** @template {Record<string, Asset<any>>} T */
class Loader extends Scene {
  /** @type {{ [K in keyof T]: { loaded: number, total: number, } }} */
  progress = {};
  progressPercentage = 0;
  maxSpeed = 0.001;
  isDone = false;

  /** @param {T} assets */
  constructor(assets) {
    super();
    this.assets = assets;
  }

  /** @returns {Promise<{ [K in keyof T]: T[K] extends Asset<infer V> ? V: never }>} */
  async load() {
    const mkOnProgress = (key) => (loaded, total) => {
      this.progress.key = { loaded, total };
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
   */
  update(dt) {
    const values = Object.values(this.progress);
    if (values.length == 0) return;

    const { total, loaded } = values.reduce(
      (prev, curr) => ({
        loaded: prev.loaded + curr.loaded,
        total: prev.total + curr.total,
      }),
      { loaded: 0, total: 0 },
    );
    const newPercentage = loaded / total;
    const diff = newPercentage - this.progressPercentage;
    let speed = Math.min(diff / dt, this.maxSpeed);

    if (speed > this.maxSpeed) {
      this.progressPercentage += this.maxSpeed * dt;
    } else {
    }

    this.progressPercentage = Math.min(1, this.progressPercentage + speed * dt);

    return this.progressPercentage > 0.99 && this.isDone;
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
   * @param {HTMLCanvasElement} canvas
   * @param {CanvasRenderingContext2D} ctx
   */
  renderWorld(canvas, ctx) {}

  /**
   * @param {Vec2} pos
   * @param {boolean} left
   */
  onClick(pos, left) {}
}

export default Loader;
