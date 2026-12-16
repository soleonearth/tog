/** @import Vec2 from "./vec2.js"; */
/** @import Camera from "./camera.js"; */
/** @import { RenderLayer, RenderViewport } from "./renderer.js"; */

class Scene {
  /**
   * Layers are drawn in array order.
   * @type {readonly RenderLayer[]}
   */
  layers = [];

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
   */
  update(_dt, _camera) {
    unimplemented("update");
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
   * Draws a "[Click]" indicator on the bottom right of the screen, should be
   * called in screen space.
   * @param {RenderViewport} viewport
   * @param {CanvasRenderingContext2D} ctx
   */
  showClickIndicator(viewport, ctx) {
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
