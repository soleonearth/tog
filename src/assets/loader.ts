import Scene from "../scene.js";
import type Camera from "../camera.js";
import type { RenderViewport } from "../renderer.js";
import type Vec2 from "../vec2.js";
import type { AssetManifest, AssetProgress, LoadedAssets } from "./asset.js";

class Loader<Manifest extends AssetManifest> extends Scene {
  readonly #assets: Manifest;
  override readonly layers: Scene["layers"] = [
    { id: "loading", space: "screen", draw: (viewport, ctx) => this.#drawProgress(viewport, ctx) },
  ];

  readonly progress: Record<string, { loaded: number; total: number }> = Object.create(null);
  progressPercentage = 0;
  maxSpeed = 3;
  isDone = false;
  #onReady?: () => void;

  constructor(assets: Manifest, onReady?: () => void) {
    super();
    this.#assets = assets;
    this.#onReady = onReady;
  }

  async load(onLoaded?: (assets: LoadedAssets<Manifest>) => void): Promise<LoadedAssets<Manifest>> {
    const mkOnProgress = (key: string): AssetProgress => (loaded, total) => {
      this.progress[key] = { loaded, total };
    };
    const entries = await Promise.all(
      Object.entries(this.#assets).map(async ([key, asset]) => [
        key,
        await asset.load(mkOnProgress(key)),
      ]),
    );

    // Each manifest key is paired with the result of that asset's load method.
    const loaded = Object.fromEntries(entries) as LoadedAssets<Manifest>;
    onLoaded?.(loaded);
    this.isDone = true;
    return loaded;
  }

  override update(dt: number, _camera: Camera): void {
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

  #drawProgress(viewport: RenderViewport, ctx: CanvasRenderingContext2D): void {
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

  override onClick(_pos: Vec2, _left: boolean): void {}

  override keyUp(_key: string): void {}

  override keyDown(_key: string): boolean {
    return false;
  }
}

export default Loader;
