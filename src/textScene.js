import Scene from "./scene.js";

/** @import Camera from "./camera.js"; */

class TextScene extends Scene {
  /** @type {Array<string>} */
  texts;
  currentTextIndex = 0;
  currentCharIndex = 0;
  currentText = "";
  charDelay = 120;
  timer = 0;
  isTyping = true;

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
    if (!this.isTyping) return this.isDone();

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

    return this.isDone();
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

    ctx.fillText(this.currentText, 0, 0);
    if (!this.isTyping) {
      this.showClickIndicator(canvas, ctx);
    }
  }

  /**
   * @param {HTMLCanvasElement} _canvas
   * @param {CanvasRenderingContext2D} _ctx
   */
  renderWorld(_canvas, _ctx) {}

  onClick() {
    if (!this.isDone()) {
      this.nextText();
    }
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

  /** @param {string} _key */
  keyUp(_key) {}

  /** @param {string} _key */
  keyDown(_key) {
    if (!this.isDone()) {
      this.nextText();
    }
  }
}

export default TextScene;
