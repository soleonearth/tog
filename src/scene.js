/** @import Vec2 from "./vec2.js"; */
/** @import Camera from "./camera.js"; */

class Scene {
  constructor() {
    if (new.target === Scene) {
      throw new Error("Cannot instantiate Scene directly (abstract class)");
    }
  }

  onEnter() {}

  onExit() {}

  /**
   * @abstract
   * @param {number} _dt
   * @param {Camera} _camera
   * @returns {string | null} The requested exit, or null to stay in the scene.
   */
  update(_dt, _camera) {
    return unimplemented("update");
  }

  /**
   * Render stuff in screen space
   * @abstract
   * @param {HTMLCanvasElement} _canvas
   * @param {CanvasRenderingContext2D} _ctx
   */
  renderScreen(_canvas, _ctx) {
    unimplemented("renderScreen");
  }

  /**
   * Render stuff in world space
   * @abstract
   * @param {HTMLCanvasElement} _canvas
   * @param {CanvasRenderingContext2D} _ctx
   */
  renderWorld(_canvas, _ctx) {
    unimplemented("renderWorld");
  }

  /**
   * @abstract
   * @param {Vec2} _pos
   * @param {boolean} _left
   */
  onClick(_pos, _left) {
    unimplemented("onClick");
  }

  /**
   * Draws a "[Click]" indicator on the bottom left of the screen, should be
   * called in screen space.
   * @param {HTMLCanvasElement} canvas
   * @param {CanvasRenderingContext2D} ctx
   */
  showClickIndicator(canvas, ctx) {
    ctx.fillStyle = "white";
    ctx.font = "32px m5x7";
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    const padding = 40;
    ctx.fillText(
      "[Click]",
      canvas.width / 2 - padding,
      canvas.height / 2 - padding,
    );
  }

  /**
   * @abstract
   * @param {string} _key
   */
  keyUp(_key) {
    unimplemented("keyUp");
  }

  /**
   * // return `true` to capture the key, preventing default behavior.
   * @abstract
   * @param {string} _key
   * @returns {boolean}
   */
  keyDown(_key) {
    return unimplemented("keyDown");
  }
}

/**
 * @param {string} name
 * @returns {never}
 */
function unimplemented(name) {
  throw new Error(
    "Method Scene." + name + "() must be implemented by subclass",
  );
}

export default Scene;
