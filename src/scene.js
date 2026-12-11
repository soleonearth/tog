/** @import Vec2 from "./vec2.js"; */

class Scene {
  constructor() {
    if (new.target === Scene) {
      throw new Error("Cannot instantiate Scene directly (abstract class)");
    }
  }

  /**
   * @param {number} dt
   * @returns {boolean}
   */
  update(dt) {
    throw new Error("Scene.update() must be implemented by subclass");
  }

  /**
   * Render stuff in screen space
   * @param {HTMLCanvasElement} canvas
   * @param {CanvasRenderingContext2D} ctx
   */
  renderScreen(canvas, ctx) {
    throw new Error("Scene.renderScreen() must be implemented by subclass");
  }

  /**
   * Render stuff in world space
   * @param {HTMLCanvasElement} canvas
   * @param {CanvasRenderingContext2D} ctx
   */
  renderWorld(canvas, ctx) {
    throw new Error("Scene.renderWorld() must be implemented by subclass");
  }

  /**
   * @param {Vec2} pos
   * @param {boolean} left
   */
  onClick(pos, left) {
    throw new Error("Scene.onClick() must be implemented by subclass");
  }

  /**
   * Draws a "[Click]" indicator on the bottom left of the screen, should be
   * called in screen space.
   * @param {HTMLCanvasElement} canvas
   * @param {CanvasRenderingContext2D} ctx
   */
  showClickIndicator(canvas, ctx) {
    ctx.fillStyle = "white";
    ctx.font = "24px Arial";
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    const padding = 40;
    ctx.fillText(
      "[Click]",
      canvas.width / 2 - padding,
      canvas.height / 2 - padding,
    );
  }
}

export default Scene;
