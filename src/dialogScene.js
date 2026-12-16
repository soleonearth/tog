import Scene from "./scene.js";
import TextPlayback from "./textPlayback.js";
import { drawTextPage } from "./textLayout.js";

/** @import Vec2 from "./vec2.js"; */
/** @import Camera from "./camera.js"; */
/** @import { TextPage } from "./textPlayback.js"; */

/** @typedef {{ image: HTMLImageElement, start: Vec2, size: Vec2 }} Sprite */
/** @typedef {{ name: string; sprite: Sprite }} Character */
/** @typedef {{ character: string; text: TextPage; isLeft: boolean }} Dialog */

class NPCDialogScene extends Scene {
  /** @type {Record<string, Sprite>} */
  characterSprites;
  /** @type {Dialog[]} */
  dialogs;

  /**
   * @param {Character[]} characters
   * @param {Dialog[]} dialogs
   * @param {() => void} [onComplete]
   */
  constructor(characters, dialogs, onComplete) {
    super();
    this.characterSprites = {};
    for (const npc of characters) {
      this.characterSprites[npc.name] = npc.sprite;
    }
    this.dialogs = dialogs;
    this.playback = new TextPlayback(dialogs.map((dialog) => dialog.text), 0.05, onComplete);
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
    if (this.playback.finished) return;

    ctx.save();
    const characterWidth = 200;
    const dialog = this.dialogs[this.playback.index];
    const char = this.characterSprites[dialog.character];
    const characterHeight = char.size.y * (characterWidth / char.size.x);
    ctx.imageSmoothingEnabled = false;

    ctx.scale(dialog.isLeft ? 1 : -1, 1);
    ctx.drawImage(
      char.image,
      char.start.x,
      char.start.y,
      char.size.x,
      char.size.y,
      -canvas.width / 2 + 40,
      60 - characterHeight,
      characterWidth,
      characterHeight,
    );

    ctx.restore();

    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(-canvas.width / 2, 0, canvas.width, canvas.height / 2);
    ctx.fillStyle = "gray";
    ctx.fillRect(-canvas.width / 2, -5, canvas.width, 10);

    ctx.fillStyle = "white";
    ctx.font = "56px m5x7";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(dialog.character + ":", 40 - canvas.width / 2, 40);
    ctx.font = "40px m5x7";

    ctx.fillStyle = "#bababa";
    drawTextPage(ctx, this.playback, {
      x: 60 - canvas.width / 2,
      y: 120,
      width: canvas.width - 120,
      lineHeight: 32,
    });

    if (this.playback.ready) {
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

export default NPCDialogScene;
