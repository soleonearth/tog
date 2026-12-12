/** @import Vec2 from "./vec2.js"; */

class Sprite {
  /** @type {HTMLImageElement} */
  image;

  /** @type {Vec2} */
  frameSize;
  /** @type {number} */
  frameDuration;

  /** @type {Animation} */
  animation;

  /**
   * @type {Animation | null}
   */
  oneShot = null;

  /**
   * @param {HTMLImageElement} image
   * @param {Vec2} frameSize
   * @param {number} frameCount
   * @param {number} frameDuration
   */
  constructor(image, frameSize, frameCount, frameDuration) {
    this.image = image;

    this.frameSize = frameSize;
    this.frameDuration = frameDuration;

    this.animation = new Animation(0, frameCount);
  }

  /** @param {number} dt */
  update(dt) {
    if (this.oneShot) {
      const result = this.processAnimation(this.oneShot, dt, true);
      if (!result.finished) return;

      this.oneShot = null;
      dt = result.timeRemaining;
    }

    this.processAnimation(this.animation, dt, false);
  }

  /**
   * @param {Animation} animation
   * @param {number} dt
   * @param {boolean} once
   * @returns {{ finished: boolean, timeRemaining: number }}
   */
  processAnimation(animation, dt, once) {
    animation.elapsedTime += dt;

    while (animation.elapsedTime >= this.frameDuration) {
      animation.elapsedTime -= this.frameDuration;
      animation.currentFrame++;
      if (animation.currentFrame >= animation.frameCount) {
        if (once) {
          return { finished: true, timeRemaining: animation.elapsedTime };
        } else {
          animation.currentFrame = 0;
        }
      }
    }

    return { finished: false, timeRemaining: animation.elapsedTime };
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Vec2} pos
   * @param {Vec2} size
   * @param {boolean} [flip]
   */
  render(ctx, pos, size, flip = false) {
    const animation = this.oneShot ?? this.animation;
    const sx =
      (animation.startColumn + animation.currentFrame) * this.frameSize.x;
    const sy = animation.row * this.frameSize.y;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    ctx.translate(pos.x, pos.y);
    ctx.scale(flip ? -1 : 1, 1);
    ctx.drawImage(
      this.image,
      sx,
      sy,
      this.frameSize.x,
      this.frameSize.y,
      -size.x / 2,
      -size.y / 2,
      size.x,
      size.y,
    );
    ctx.restore();
  }

  /**
   * @param {number} row
   * @param {number} frameCount
   * @param {number} [startColumn]
   */
  setAnimation(row, frameCount, startColumn = 0) {
    if (
      this.animation.row === row &&
      this.animation.startColumn === startColumn
    )
      return;

    this.animation = new Animation(row, frameCount, startColumn);
  }

  /**
   * @param {number} row
   * @param {number} frameCount
   * @param {number} [startColumn]
   */
  playOnce(row, frameCount, startColumn = 0) {
    if (this.oneShot) return;
    this.oneShot = new Animation(row, frameCount, startColumn);
  }
}

class Animation {
  /** @type {number} */
  row;
  /** @type {number} */
  startColumn;
  /** @type {number} */
  frameCount;
  /** @type {number} */
  currentFrame = 0;
  /** @type {number} */
  elapsedTime = 0;

  /**
   * @param {number} row
   * @param {number} frameCount
   * @param {number} [startColumn]
   */
  constructor(row, frameCount, startColumn = 0) {
    this.row = row;
    this.frameCount = frameCount;
    this.startColumn = startColumn;
  }
}

export default Sprite;
