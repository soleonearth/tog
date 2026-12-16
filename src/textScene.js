import Scene from "./scene.js";
import TextPlayback from "./textPlayback.js";
import { drawTextPage } from "./textLayout.js";

/** @import Camera from "./camera.js"; */
/** @import Vec2 from "./vec2.js"; */
/** @import { TextPage } from "./textPlayback.js"; */

class TextScene extends Scene {
  /**
   * @param {TextPage[]} texts
   * @param {() => void} [onComplete]
   */
  constructor(texts, onComplete) {
    super();
    this.playback = new TextPlayback(texts, 0.1, onComplete);
  }

  /**
   * @param {number} dt
   * @param {Camera} _camera
   */
  update(dt, _camera) {
    this.playback.update(dt);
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
    ctx.fillStyle = "white";
    ctx.font = "56px m5x7";
    ctx.textBaseline = "middle";

    drawTextPage(ctx, this.playback, {
      x: 0,
      y: 0,
      width: canvas.width - 40,
      lineHeight: 40,
      center: true,
    });

    if (this.playback.ready && !this.playback.finished) {
      this.showClickIndicator(canvas, ctx);
    }
  }

  /**
   * @param {HTMLCanvasElement} _canvas
   * @param {CanvasRenderingContext2D} _ctx
   */
  renderWorld(_canvas, _ctx) {}

  /**
   * @param {Vec2} _pos
   * @param {boolean} _left
   */
  onClick(_pos, _left) {
    this.playback.advance();
  }

  /** @param {string} _key */
  keyUp(_key) {}

  /**
   * @param {string} key
   * @returns {boolean}
   */
  keyDown(key) {
    if (key !== " " && key !== "Enter") return false;
    this.playback.advance();
    return true;
  }
}

export default TextScene;
export { wrapText } from "./textLayout.js";
