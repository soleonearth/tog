import Vec2 from "./vec2";
import type { MovementDirection } from "./player";
import type { RenderLayer, RenderViewport } from "./renderer";
import type RenderingContext from "./renderingContext";
import type Scene from "./scene";

export const touchInputQuery = "(pointer: coarse) and (hover: none)";

type Button = Readonly<{
  direction: MovementDirection;
  position: Vec2;
  size: number;
}>;

class TouchControls {
  readonly #touchInput = globalThis.matchMedia?.(touchInputQuery);
  readonly #holds = new Map<number, MovementDirection>();
  readonly #layer: RenderLayer = {
    id: "touch-controls",
    space: "screen",
    draw: (viewport, ctx) => this.#draw(viewport, ctx),
  };
  #scene: Scene | null = null;
  #buttons: readonly Button[] = [];

  constructor(private readonly canvas: HTMLCanvasElement) {
    globalThis.addEventListener?.("blur", () => this.#releaseAll());
  }

  get layer(): RenderLayer | null {
    return this.#scene ? this.#layer : null;
  }

  get isHeld(): boolean {
    return this.#holds.size > 0;
  }

  update(inputScene: Scene | null): void {
    const scene =
      this.#touchInput?.matches && inputScene?.canWalk ? inputScene : null;
    if (this.#scene === scene) return;

    this.#releaseAll();
    this.#buttons = [];
    this.#scene = scene;
  }

  press(position: Vec2, pointerId: number): boolean {
    const scene = this.#scene;
    if (!scene?.canWalk) return false;

    const button = this.#buttons.find(
      ({ position: corner, size }) =>
        position.x >= corner.x &&
        position.x < corner.x + size &&
        position.y >= corner.y &&
        position.y < corner.y + size,
    );
    if (!button) return false;
    if ([...this.#holds.values()].includes(button.direction)) return true;

    this.canvas.setPointerCapture(pointerId);
    this.#holds.set(pointerId, button.direction);
    scene.setTouchMovement(button.direction, true);
    return true;
  }

  release(pointerId: number): boolean {
    const direction = this.#holds.get(pointerId);
    if (!direction) return false;

    this.#holds.delete(pointerId);
    this.#scene?.setTouchMovement(direction, false);
    if (this.canvas.hasPointerCapture(pointerId)) {
      this.canvas.releasePointerCapture(pointerId);
    }
    return true;
  }

  #releaseAll(): void {
    for (const pointerId of this.#holds.keys()) this.release(pointerId);
  }

  #draw({ width, height }: RenderViewport, ctx: RenderingContext): void {
    const cssHeight = this.canvas.clientHeight;
    if (!cssHeight) {
      this.#buttons = [];
      return;
    }

    // Keep the touch targets the same size in CSS pixels as the viewport changes.
    const unitsPerPixel = height / cssHeight;
    const size = 56 * unitsPerPixel;
    const gap = 12 * unitsPerPixel;
    const bottomGap = Math.min(72, Math.max(24, cssHeight * 0.08)) * unitsPerPixel;
    const left =
      width <= height ? (width - 2 * size - gap) / 2 : 18 * unitsPerPixel;
    const top = height - bottomGap - size;

    this.#buttons = [
      { direction: "left", position: new Vec2(left, top), size },
      { direction: "right", position: new Vec2(left + size + gap, top), size },
    ];

    const center = new Vec2(width / 2, height / 2);
    const pressed = [...this.#holds.values()];
    for (const button of this.#buttons) {
      this.#drawButton(
        ctx,
        button,
        center,
        unitsPerPixel,
        pressed.includes(button.direction),
      );
    }
  }

  #drawButton(
    ctx: RenderingContext,
    { direction, position, size }: Button,
    center: Vec2,
    unitsPerPixel: number,
    pressed: boolean,
  ): void {
    const corner = position.sub(center);
    const inset = 2 * unitsPerPixel;
    ctx.fillStyle = pressed ? "white" : "#aaa";
    ctx.fillRect(corner, new Vec2(size, size));
    ctx.fillStyle = pressed ? "#ddd" : "#181818";
    ctx.fillRect(
      corner.add(new Vec2(inset, inset)),
      new Vec2(size - 2 * inset, size - 2 * inset),
    );

    const middle = corner.add(new Vec2(size / 2, size / 2));
    const tip = (direction === "left" ? -1 : 1) * 9 * unitsPerPixel;
    const halfHeight = 10 * unitsPerPixel;
    ctx.fillStyle = pressed ? "#181818" : "white";
    ctx.beginPath();
    ctx.moveTo(middle.add(new Vec2(tip, 0)));
    ctx.lineTo(middle.add(new Vec2(-tip, -halfHeight)));
    ctx.lineTo(middle.add(new Vec2(-tip, halfHeight)));
    ctx.closePath();
    ctx.fill();
  }
}

export default TouchControls;
