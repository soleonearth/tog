import Scene from "./scene.js";
import TextPlayback from "./textPlayback.js";
import { drawTextPage } from "./textLayout.js";

/** @import Camera from "./camera.js"; */
/** @import Vec2 from "./vec2.js"; */
/** @import { TextPage } from "./textPlayback.js"; */
/** @import { RenderViewport } from "./renderer.js"; */

class TextScene extends Scene {
  /** @type {Scene["layers"]} */
  layers = [
    { id: "narration", space: "screen", draw: (viewport, ctx) => this.#drawText(viewport, ctx) },
  ];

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
   * @param {RenderViewport} viewport
   * @param {CanvasRenderingContext2D} ctx
   */
  #drawText(viewport, ctx) {
    const { width, height } = viewport;
    ctx.fillStyle = "black";
    ctx.fillRect(-width / 2, -height / 2, width, height);
    ctx.fillStyle = "white";
    ctx.font = "56px m5x7";
    ctx.textBaseline = "middle";

    drawTextPage(ctx, this.playback, {
      x: 0,
      y: 0,
      width: width - 40,
      lineHeight: 40,
      center: true,
    });

    if (this.playback.ready && !this.playback.finished) {
      this.showClickIndicator(viewport, ctx);
    }
  }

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
