/** @import Camera from "./camera.js"; */

/** @typedef {Readonly<{ width: number; height: number }>} RenderViewport */
/**
 * Screen coordinates start at the viewport center. World coordinates also follow the camera.
 * @typedef {Readonly<{
 *   id: string;
 *   space: "world" | "screen";
 *   draw: (viewport: RenderViewport, ctx: CanvasRenderingContext2D) => void;
 * }>} RenderLayer
 */

class Renderer {
  /** @type {HTMLCanvasElement} */
  canvas;
  /** @type {CanvasRenderingContext2D} */
  ctx;

  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      alert("CanvasRenderingContext2D is not supported!");
      throw new Error("CanvasRenderingContext2D is not supported!");
    }
    this.canvas = canvas;
    this.ctx = ctx;
  }

  /**
   * @param {readonly RenderLayer[]} layers
   * @param {Camera} camera
   * @param {number} fadeOpacity
   */
  render(layers, camera, fadeOpacity = 0) {
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    if (this.canvas.width !== viewport.width) this.canvas.width = viewport.width;
    if (this.canvas.height !== viewport.height) this.canvas.height = viewport.height;

    this.ctx.clearRect(0, 0, viewport.width, viewport.height);
    for (const layer of layers) {
      this.#drawLayer(layer, viewport, camera);
    }

    if (fadeOpacity > 0) {
      this.#drawLayer({
        id: "transition-fade",
        space: "screen",
        draw({ width, height }, ctx) {
          ctx.globalAlpha = fadeOpacity;
          ctx.fillStyle = "black";
          ctx.fillRect(-width / 2, -height / 2, width, height);
        },
      }, viewport, camera);
    }
  }

  /**
   * @param {RenderLayer} layer
   * @param {RenderViewport} viewport
   * @param {Camera} camera
   */
  #drawLayer(layer, viewport, camera) {
    const ctx = this.ctx;
    ctx.save();
    try {
      // The current path is outside the Canvas save/restore stack.
      ctx.beginPath();
      ctx.translate(viewport.width / 2, viewport.height / 2);
      if (layer.space === "world") {
        ctx.translate(-camera.position.x, -camera.position.y);
      }
      layer.draw(viewport, ctx);
    } finally {
      ctx.restore();
    }
  }
}

export default Renderer;
