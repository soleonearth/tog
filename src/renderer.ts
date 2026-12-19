import RenderingContext from "./renderingContext";
import Vec2 from "./vec2";
import type Camera from "./camera";

export type RenderViewport = Readonly<{ width: number; height: number }>;

const virtualHeight = 800;

function getViewport(width: number, height: number): RenderViewport {
  return { width: (width / height) * virtualHeight, height: virtualHeight };
}

/** Screen coordinates start at the viewport center. World coordinates also follow the camera. */
export type RenderLayer = Readonly<{
  id: string;
  space: "world" | "screen";
  draw: (viewport: RenderViewport, ctx: RenderingContext) => void;
}>;

class Renderer {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: RenderingContext;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      alert("CanvasRenderingContext2D is not supported!");
      throw new Error("CanvasRenderingContext2D is not supported!");
    }
    this.canvas = canvas;
    this.ctx = new RenderingContext(ctx);
  }

  /** Map browser coordinates to virtual coordinates measured from the top left. */
  toGamePosition(clientX: number, clientY: number): Vec2 | null {
    const { left, top, width, height } = this.canvas.getBoundingClientRect();
    const x = clientX - left;
    const y = clientY - top;
    if (x < 0 || y < 0 || x >= width || y >= height) return null;

    const scale = virtualHeight / height;
    return new Vec2(x * scale, y * scale);
  }

  /** Convert a virtual screen point by reversing the world-layer transform. */
  toWorldPosition(position: Vec2, camera: Camera): Vec2 {
    const { width, height } = this.canvas.getBoundingClientRect();
    const viewport = getViewport(width, height);
    const center = new Vec2(viewport.width / 2, viewport.height / 2);
    return position.sub(center).add(camera.position);
  }

  render(
    layers: readonly RenderLayer[],
    camera: Camera,
    fadeOpacity = 0,
  ): void {
    const { width, height } = this.canvas.getBoundingClientRect();
    if (width <= 0 || height <= 0) return;
    const viewport = getViewport(width, height);
    const dpr = window.devicePixelRatio || 1;
    const backingWidth = Math.max(1, Math.round(width * dpr));
    const backingHeight = Math.max(1, Math.round(height * dpr));
    if (this.canvas.width !== backingWidth) this.canvas.width = backingWidth;
    if (this.canvas.height !== backingHeight)
      this.canvas.height = backingHeight;

    this.ctx.resetTransform();
    this.ctx.clearRect(new Vec2(0, 0), new Vec2(backingWidth, backingHeight));
    // Correct for backing-store rounding so the displayed scale stays uniform.
    this.ctx.scale(
      new Vec2(backingWidth / viewport.width, backingHeight / viewport.height),
    );
    this.ctx.imageSmoothingEnabled = false;
    for (const layer of layers) {
      this.#drawLayer(layer, viewport, camera);
    }

    if (fadeOpacity > 0) {
      this.#drawLayer(
        {
          id: "transition-fade",
          space: "screen",
          draw({ width, height }, ctx) {
            ctx.globalAlpha = fadeOpacity;
            ctx.fillStyle = "black";
            ctx.fillRect(
              new Vec2(-width / 2, -height / 2),
              new Vec2(width, height),
            );
          },
        },
        viewport,
        camera,
      );
    }
  }

  #drawLayer(
    layer: RenderLayer,
    viewport: RenderViewport,
    camera: Camera,
  ): void {
    const ctx = this.ctx;
    ctx.save();
    try {
      // The current path is outside the Canvas save/restore stack.
      ctx.beginPath();
      ctx.translate(new Vec2(viewport.width / 2, viewport.height / 2));
      if (layer.space === "world") {
        ctx.translate(camera.position.scale(-1));
      }
      layer.draw(viewport, ctx);
    } finally {
      ctx.restore();
    }
  }
}

export default Renderer;
