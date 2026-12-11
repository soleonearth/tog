/** @import Vec2 from "./vec2.js"; */

class Scene {
  onComplete = () => {};

  constructor() {
    if (new.target === Scene) {
      throw new Error("Cannot instantiate Scene directly (abstract class)");
    }
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    throw new Error("Scene.update() must be implemented by subclass");
  }

  /**
   * @param {HTMLCanvasElement} canvas
   * @param {CanvasRenderingContext2D} ctx
   */
  render(canvas, ctx) {
    throw new Error("Scene.render() must be implemented by subclass");
  }

  /**
   * @param {Vec2} pos
   * @param {boolean} left
   */
  onClick(pos, left) {
    throw new Error("Scene.onClick() must be implemented by subclass");
  }
}

export default Scene;
