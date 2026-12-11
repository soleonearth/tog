/** @import Vec2 from "./vec2.js"; */

class Sprite {
  /** @type {HTMLImageElement} */
  image;

  row = 0;
  startColumn = 0;

  currentFrame = 0;
  elapsedTime = 0;
  /** @type {Vec2} */
  frameSize;
  /** @type {number} */
  frameCount;
  /** @type {number} */
  frameDuration;

  /**
   * @param {HTMLImageElement} image
   * @param {Vec2} frameSize
   * @param {number} frameCount
   * @param {number} frameDuration
   */
  constructor(image, frameSize, frameCount, frameDuration) {
    this.image = image;

    this.frameSize = frameSize;
    this.frameCount = frameCount;
    this.frameDuration = frameDuration;
  }

  /** @param {number} dt */
  update(dt) {
    if (this.frameCount <= 1) return;

    this.elapsedTime += dt;

    while (this.elapsedTime >= this.frameDuration) {
      this.elapsedTime -= this.frameDuration;
      this.currentFrame = (this.currentFrame + 1) % this.frameCount;
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Vec2} pos
   * @param {Vec2} size
   */
  render(ctx, pos, size) {
    const sx = (this.startColumn + this.currentFrame) * this.frameSize.x;
    const sy = this.row * this.frameSize.y;

    ctx.imageSmoothingEnabled = false;
    ctx.save();
    ctx.translate(-size.x / 2, -size.y / 2);
    ctx.drawImage(
      this.image,
      sx,
      sy,
      this.frameSize.x,
      this.frameSize.y,
      pos.x,
      pos.y,
      size.x,
      size.y,
    );
  }

  /**
   * @param {number} row
   * @param {number} frameCount
   * @param {number} [startColumn]
   */
  setAnimation(row, frameCount, startColumn = 0) {
    if (this.row === row && this.startColumn === startColumn) return;

    this.row = row;
    this.frameCount = frameCount;
    this.startColumn = startColumn;
    this.currentFrame = 0;
    this.elapsedTime = 0;
  }
}

export default Sprite;
