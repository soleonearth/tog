import Scene from "./scene.js";

/** @import Camera from "./camera.js"; */
/** @import Vec2 from "./vec2.js"; */

class TextScene extends Scene {
  /** @type {Array<string>} */
  texts;
  currentTextIndex = 0;
  currentCharIndex = 0;
  currentText = "";
  charDelay = 120;
  timer = 0;
  isTyping = true;
  isFinished = false;

  /** @param {Array<string>} texts */
  constructor(texts) {
    super();

    this.texts = texts;
  }

  /**
   * @param {number} dt
   * @param {Camera} _camera
   * @returns {boolean}
   */
  update(dt, _camera) {
    if (!this.isTyping) return this.isFinished;

    const text = this.texts[this.currentTextIndex];

    this.timer += dt;

    while (this.timer >= this.charDelay) {
      this.timer -= this.charDelay;

      if (this.currentCharIndex < text.length) {
        this.currentCharIndex++;
        this.currentText = text.substring(0, this.currentCharIndex);
      }

      if (this.currentCharIndex >= text.length) {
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
    ctx.fillStyle = "white";
    ctx.font = "32px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const lineHeight = 40;
    const lines = this.wrapText(ctx, this.currentText, canvas.width - 40);
    const startY = -((lines.length - 1) * lineHeight) / 2;

    lines.forEach((line, i) => {
      ctx.fillText(line, 0, startY + i * lineHeight);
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
      this.nextText();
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
        this.nextText();
      } else {
        this.isFinished = true;
      }
      return true;
    }
    return false;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {number} maxWidth
   * @returns {string[]}
   */
  wrapText(ctx, text, maxWidth) {
    const lines = [];

    for (const paragraph of text.split("\n")) {
      const words = paragraph.split(/\s+/);
      let line = "";

      for (const word of words) {
        const next = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(next).width > maxWidth) {
          lines.push(line);
          line = word;
        } else {
          line = next;
        }
      }

      lines.push(line);
    }

    return lines;
  }

  /** @returns {boolean} */
  isDone() {
    return (
      this.texts.length === 0 ||
      (this.currentTextIndex === this.texts.length - 1 && !this.isTyping)
    );
  }

  nextText() {
    if (this.isTyping) {
      this.currentText = this.texts[this.currentTextIndex];
      this.currentCharIndex = this.currentText.length;
      this.isTyping = false;
      return;
    }

    if (this.currentTextIndex >= this.texts.length - 1) return;

    this.currentTextIndex++;
    this.currentCharIndex = 0;
    this.currentText = "";
    this.timer = 0;
    this.isTyping = true;
  }
}

export default TextScene;
