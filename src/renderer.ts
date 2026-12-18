import RenderingContext from "./renderingContext";
import Vec2 from "./vec2";
import type Camera from "./camera";

export type RenderViewport = Readonly<{ width: number; height: number }>;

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

  render(
    layers: readonly RenderLayer[],
    camera: Camera,
    fadeOpacity = 0,
  ): void {
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    if (this.canvas.width !== viewport.width)
      this.canvas.width = viewport.width;
    if (this.canvas.height !== viewport.height)
      this.canvas.height = viewport.height;

    this.ctx.clearRect(
      new Vec2(0, 0),
      new Vec2(viewport.width, viewport.height),
    );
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
