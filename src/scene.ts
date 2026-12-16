import type Camera from "./camera.js";
import type { RenderLayer, RenderViewport } from "./renderer.js";
import type Vec2 from "./vec2.js";

abstract class Scene {
  /** Layers are drawn in array order. */
  readonly layers: readonly RenderLayer[] = [];

  constructor() {
    if (new.target === Scene) {
      throw new Error("Cannot instantiate Scene directly (abstract class)");
    }
  }

  onEnter(): void {}

  onExit(): void {}

  onTransitionCancelled(): void {}

  abstract update(dt: number, camera: Camera): void;

  abstract onClick(position: Vec2, left: boolean): void;

  abstract keyUp(key: string): void;

  /** Return true to capture the key and prevent the browser's default behavior. */
  abstract keyDown(key: string): boolean;

  /** Draw the advance indicator in screen space. */
  protected showClickIndicator(viewport: RenderViewport, ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = "white";
    ctx.font = "32px m5x7";
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    const padding = 40;
    ctx.fillText(
      "[Click]",
      viewport.width / 2 - padding,
      viewport.height / 2 - padding,
    );
  }
}

export default Scene;
