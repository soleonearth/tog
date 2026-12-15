/** @import Camera from "./camera.js"; */
/** @import Scene from "./scene.js"; */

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
   * @param {Scene} scene
   * @param {Camera} camera
   * @param {number} fadeOpacity
   */
  render(scene, camera, fadeOpacity = 0) {
    const canvas = this.canvas;
    const ctx = this.ctx;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    ctx.save();

    ctx.translate(canvas.width / 2, canvas.height / 2);

    scene.renderScreen(canvas, ctx);

    ctx.translate(-camera.position.x, -camera.position.y);

    scene.renderWorld(canvas, ctx);

    ctx.restore();

    if (fadeOpacity > 0) {
      ctx.save();
      ctx.globalAlpha = fadeOpacity;
      ctx.fillStyle = "black";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
  }
}

export default Renderer;
