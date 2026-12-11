import Scene from "../scene.js";
import Sprite from "../sprite.js";
import Vec2 from "../vec2.js";

class Scene001Intro extends Scene {
  /** @type {HTMLImageElement} */
  playerSpriteImage;
  /** @type {Sprite} */
  playerSprite;
  playerSpriteLoaded = false;

  constructor() {
    super();
    console.log("yo");
    const image = new Image();
    image.src = "assets/sprites/player.png";
    image.onerror = (e) => {
      console.error(e);
    };
    image.onload = () => {
      this.playerSpriteLoaded = true;
    };
    this.playerSprite = new Sprite(image, new Vec2(100, 100), 6, 200);
    this.playerSprite.setAnimation(1, 8);
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    this.playerSprite.update(dt);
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
    if (this.playerSpriteLoaded) {
      this.playerSprite.render(ctx, new Vec2(0, 0), new Vec2(300, 300));
    }
  }
}

export default Scene001Intro;
