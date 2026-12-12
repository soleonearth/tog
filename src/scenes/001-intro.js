import Player from "../player.js";
import Scene from "../scene.js";

/** @import AssetStore from "../assets/store.js"; */
/** @import Vec2 from "../vec2.js"; */
/** @import Camera from "../camera.js"; */

class Scene001Intro extends Scene {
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
    this.player.render(ctx);
  }

  /**
   * @param {HTMLCanvasElement} _canvas
   * @param {CanvasRenderingContext2D} _ctx
   */
  renderWorld(_canvas, _ctx) {}

  /**
   * @param {Vec2} _pos
   * @param {boolean} left
   */
  onClick(_pos, left) {
    this.player.playOnce(left ? 2 : 3);
  }

  /** @param {string} key */
  keyUp(key) {
    this.player.keyUp(key);
  }

  /** @param {string} key */
  keyDown(key) {
    this.player.keyDown(key);
  }
}

export default Scene001Intro;
