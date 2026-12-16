import Sprite from "./sprite.js";
import { defineSpriteClips } from "./spriteClips.js";
import Vec2 from "./vec2.js";

/** @import AssetStore from "./assets/store.js"; */
/** @import { PlaybackHooks } from "./animation.js"; */

const playerClips = defineSpriteClips({
  idle: { row: 0, frameCount: 6, frameSeconds: 0.1, loop: true },
  walk: { row: 1, frameCount: 7, frameSeconds: 0.1, loop: true },
  attack_0: { row: 2, frameCount: 6, frameSeconds: 0.1 },
  attack_1: { row: 3, frameCount: 6, frameSeconds: 0.1 },
  // The old ten-frame clip ended with a transparent frame beyond the atlas.
  attack_2: { row: 4, frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, null], frameSeconds: 0.1 },
  hurt: { row: 5, frameCount: 4, frameSeconds: 0.1 },
  death: { row: 6, frameCount: 4, frameSeconds: 0.1 },
});

class Player {
  /** @type {Sprite<keyof typeof playerClips>} */
  sprite;
  /** @type {Vec2} */
  position;

  static speed = 200;

  /** @type {"idle" | "walking"} */
  state = "idle";

  /** @type {"left" | "right"} */
  facing = "right";

  /** @type {Set<string>} */
  pressedKeys = new Set();

  static spriteSize = new Vec2(400, 400);
  static hitbox = {
    // top left
    from: new Vec2(-20, -40),
    // bottom right
    to: new Vec2(20, 25),
  };
  static center = Player.hitbox.from.add(Player.hitbox.to).scale(0.5);
  static feet = new Vec2(this.center.x, this.center.y + 35);
  /**
   * @param {AssetStore} assetStore
   * @param {Readonly<Pick<Vec2, "x" | "y">>} [spawn]
   */
  constructor(assetStore, spawn) {
    this.position = new Vec2(spawn?.x ?? 0, spawn?.y ?? 0);
    this.sprite = new Sprite(
      /** @type {HTMLImageElement} */ (assetStore.get("playerSprite")),
      new Vec2(100, 100),
      playerClips,
      "idle",
    );
  }

  /** @param {number} dt */
  update(dt) {
    this.sprite.update(dt);
    const velocity =
      this.state === "idle"
        ? 0
        : this.facing === "left"
          ? -Player.speed
          : Player.speed;
    this.position.x += velocity * dt;
  }

  /** @param {CanvasRenderingContext2D} ctx */
  render(ctx) {
    this.sprite.render(
      ctx,
      this.position,
      Player.spriteSize,
      this.facing === "left",
    );
    // this.debugRender(ctx);
  }

  /** @param {CanvasRenderingContext2D} ctx */
  debugRender(ctx) {
    ctx.save();
    ctx.translate(this.position.x, this.position.y);
    ctx.strokeStyle = "red";
    ctx.lineWidth = 3;
    ctx.strokeRect(
      Player.hitbox.from.x,
      Player.hitbox.from.y,
      Player.hitbox.to.x - Player.hitbox.from.x,
      Player.hitbox.to.y - Player.hitbox.from.y,
    );
    ctx.beginPath();
    ctx.arc(Player.center.x, Player.center.y, 5, 0, 2 * Math.PI);
    ctx.fillStyle = "blue";
    ctx.fill();
    ctx.closePath();
    ctx.fillStyle = "green";
    ctx.fillRect(Player.feet.x - 20, Player.feet.y - 5, 40, 5);
    ctx.restore();
  }

  /**
   * @param {keyof typeof playerClips} name
   * @param {PlaybackHooks} [options]
   */
  playOnce(name, options) {
    this.sprite.playOnce(name, options);
  }

  updateMovement() {
    if (this.state !== "idle" && this.state !== "walking") return;

    const key = [...this.pressedKeys].at(-1);

    if (!key) {
      this.state = "idle";
      this.sprite.play("idle");
      return;
    }

    this.state = "walking";
    this.sprite.play("walk");
    this.facing = key === "a" || key === "ArrowLeft" ? "left" : "right";
  }

  /** @param {string} key */
  keyUp(key) {
    if (!this.pressedKeys.delete(key)) return;
    this.updateMovement();
  }

  /**
   * @param {string} key
   * @returns {boolean}
   */
  keyDown(key) {
    if (!["a", "d", "ArrowLeft", "ArrowRight"].includes(key)) return false;
    if (this.pressedKeys.has(key)) return true;

    this.pressedKeys.add(key);
    this.updateMovement();
    return true;
  }
}

export default Player;
