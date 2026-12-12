import Scene from "./scene.js";
import { wrapText } from "./textScene.js";

/** @import Vec2 from "./vec2.js"; */
/** @import Camera from "./camera.js"; */

/** @typedef {{ image: HTMLImageElement, start: Vec2, size: Vec2 }} Sprite */
/** @typedef {{ name: string; sprite: Sprite }} Character */
/** @typedef {{ character: string; text: string; isLeft: boolean }} Dialog */

class NPCDialogScene extends Scene {
  /** @type {Record<string, Sprite>} */
  characterSprites;
  /** @type {Dialog[]} */
  dialogs;

  currentDialogIndex = 0;
  currentCharIndex = 0;
  currentText = "";
  charDelay = 0.05;
  timer = 0;
  isTyping = true;
  isFinished = false;

  /**
   * @param {Character[]} characters
   * @param {Dialog[]} dialogs
   */
  constructor(characters, dialogs) {
    super();
    this.characterSprites = {};
    for (const npc of characters) {
      this.characterSprites[npc.name] = npc.sprite;
    }
    this.dialogs = dialogs;
  }

  /**
   * @param {number} dt
   * @param {Camera} _camera
   * @returns {boolean}
   */
  update(dt, _camera) {
    if (!this.isTyping) return this.isFinished;

    const dialog = this.dialogs[this.currentDialogIndex];

    this.timer += dt;

    while (this.timer >= this.charDelay) {
      this.timer -= this.charDelay;

      if (this.currentCharIndex < dialog.text.length) {
        this.currentCharIndex++;
        this.currentText = dialog.text.substring(0, this.currentCharIndex);
      }

      if (this.currentCharIndex >= dialog.text.length) {
        this.isTyping = false;
        this.timer = 0;
        break;
      }
    }

    return this.isFinished;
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

    ctx.save();
    const characterWidth = 200;
    const dialog = this.dialogs[this.currentDialogIndex];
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
    ctx.font = "40px Arial";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(dialog.character + ":", 40 - canvas.width / 2, 40);
    ctx.font = "28px Arial";

    const startY = 120;
    const lineHeight = 32;

    ctx.fillStyle = "#bababa";
    const lines = wrapText(ctx, this.currentText, canvas.width - 120);

    lines.forEach((line, i) => {
      ctx.fillText(line, 60 - canvas.width / 2, startY + i * lineHeight);
    });

    if (!this.isTyping) {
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
    if (!this.isDone()) {
      this.nextDialog();
    } else {
      this.isFinished = true;
    }
  }

  /** @param {string} _key */
  keyUp(_key) {}

  /**
   * @param {string} key
   * @returns {boolean}
   */
  keyDown(key) {
    if (key === " " || key === "Enter") {
      if (!this.isDone()) {
        this.nextDialog();
      } else {
        this.isFinished = true;
      }
      return true;
    }
    return false;
  }

  /** @returns {boolean} */
  isDone() {
    return (
      this.dialogs.length === 0 ||
      (this.currentDialogIndex === this.dialogs.length - 1 && !this.isTyping)
    );
  }

  nextDialog() {
    if (this.isTyping) {
      this.currentText = this.dialogs[this.currentDialogIndex].text;
      this.currentCharIndex = this.currentText.length;
      this.isTyping = false;
      return;
    }

    if (this.currentDialogIndex >= this.dialogs.length - 1) return;

    this.currentDialogIndex++;
    this.currentCharIndex = 0;
    this.currentText = "";
    this.timer = 0;
    this.isTyping = true;
  }
}

export default NPCDialogScene;
