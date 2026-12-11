import Sprite from "./sprite.js";
import Vec2 from "./vec2.js";

class Player {
  /** @type {Sprite} */
  sprite;
  /** @type {Vec2} */
  position = new Vec2(0, 0);

  static spriteSize = new Vec2(400, 400);

  /** @param {HTMLImageElement} image */
  constructor(image) {
    this.sprite = new Sprite(image, new Vec2(100, 100), 6, 200);
  }

  /** @param {number} dt */
  update(dt) {
    this.sprite.update(dt);
  }

  /**
   * @param {HTMLCanvasElement} canvas
   * @param {CanvasRenderingContext2D} ctx
   */
  render(canvas, ctx) {
    this.sprite.render(ctx, this.position, Player.spriteSize);
  }
}

export default Player;
