import Scene from "../scene.js";
import Player from "../player.js";

/** @import Camera from "../camera.js"; */
/** @import Vec2 from "../vec2.js"; */
/** @import AssetStore from "../assets/store.js"; */

class Scene005HeadonsFloor extends Scene {
  /** @type {Player} */
  player;

  /** @param {AssetStore} assetStore  */
  constructor(assetStore) {
    super();
    this.player = new Player(assetStore);
  }

  /**
   * @param {number} dt
   * @param {Camera} camera
   * @returns {boolean}
   */
  update(dt, camera) {
    this.player.update(dt);
    camera.updateTarget(this.player.position, dt);
    return false;
  }

  /**
   * @param {HTMLCanvasElement} canvas
   * @param {CanvasRenderingContext2D} ctx
   */
  renderScreen(canvas, ctx) {
    ctx.fillStyle = "black";
    ctx.fillRect(
      -canvas.width / 2,
      -canvas.height / 2,
      canvas.width,
      canvas.height,
    );
    ctx.fillStyle = "gray";
    ctx.fillRect(-canvas.width / 2, 20, canvas.width, 10000);
    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(-canvas.width / 2, 30, canvas.width, 10000);
  }

  /**
   * @param {HTMLCanvasElement} _canvas
   * @param {CanvasRenderingContext2D} ctx
   */
  renderWorld(_canvas, ctx) {
    this.player.render(ctx);
  }

  /**
   * @param {Vec2} _pos
   * @param {boolean} _left
   */
  onClick(_pos, _left) {}

  /** @param {string} key */
  keyUp(key) {
    this.player.keyUp(key);
  }

  /**
   * @param {string} key
   * @returns {boolean}
   */
  keyDown(key) {
    return this.player.keyDown(key);
  }
}

export default Scene005HeadonsFloor;
