import Vec2 from "./vec2";
import type RenderingContext from "./renderingContext";
import type Camera from "./camera";
import type { MovementDirection } from "./player";
import type { RenderLayer, RenderViewport } from "./renderer";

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

  get canWalk(): boolean {
    return false;
  }

  setTouchMovement(_direction: MovementDirection, _pressed: boolean): void {}

  abstract update(dt: number, camera: Camera): void;

  abstract onClick(position: Vec2, left: boolean, worldPosition?: Vec2): void;

  abstract keyUp(key: string): void;

  /** Return true to capture the key and prevent the browser's default behavior. */
  abstract keyDown(key: string): boolean;

  /** Draw the advance indicator in screen space. */
  protected showClickIndicator(
    viewport: RenderViewport,
    ctx: RenderingContext,
  ): void {
    ctx.fillStyle = "white";
    ctx.font = "32px m5x7";
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    const padding = 40;
    ctx.fillText(
      "[Click]",
      new Vec2(viewport.width / 2 - padding, viewport.height / 2 - padding),
    );
  }
}

export default Scene;
