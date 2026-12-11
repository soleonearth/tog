import Scene from "./scene.js";

class TextScene extends Scene {
  /** @type {Array<string>} */
  texts;
  currentTextIndex = 0;
  currentCharIndex = 0;
  currentText = "";
  charDelay = 120;
  timer = 0;
  isTyping = true;

  constructor(texts) {
    super();

    this.texts = texts;
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    if (!this.isTyping) return;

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
  }

  /**
   * @param {HTMLCanvasElement} canvas
   * @param {CanvasRenderingContext2D} ctx
   */
  render(canvas, ctx) {
    ctx.fillStyle = "black";
    ctx.fillRect(
      -canvas.width / 2,
      -canvas.height / 2,
      canvas.width,
      canvas.height,
    );
    ctx.fillStyle = "white";
    ctx.font = "24px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillText(this.currentText, 0, 0);
    if (!this.isTyping) {
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      const padding = 40;
      ctx.fillText(
        "[Click]",
        canvas.width / 2 - padding,
        canvas.height / 2 - padding,
      );
    }
  }

  /**
   * @returns {boolean}
   */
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

  onClick() {
    if (this.isDone()) {
      this.onComplete();
    } else {
      this.nextText();
    }
  }
}

export default TextScene;
