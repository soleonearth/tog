import Sprite from "./sprite.js";
import Vec2 from "./vec2.js";

/** @import AssetStore from "./assets/store.js"; */

class Player {
  /** @type {Sprite} */
  sprite;
  /** @type {Vec2} */
  position = new Vec2(0, 0);

  static speed = 200;

  /** @type {"idle" | "walking" | "walking"} */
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
  /** @type {{ name: string; frameCount: number }[]} */
  static states = [
    {
      name: "idle",
      frameCount: 6,
    },
    {
      name: "walk",
      frameCount: 7,
    },
    {
      name: "attack_0",
      frameCount: 6,
    },
    {
      name: "attack_1",
      frameCount: 6,
    },
    {
      name: "attack_2",
      frameCount: 10,
    },
    {
      name: "hurt",
      frameCount: 4,
    },
    {
      name: "death",
      frameCount: 4,
    },
  ];

  /** @param {AssetStore} assetStore */
  constructor(assetStore) {
    this.sprite = new Sprite(
      /** @type {HTMLImageElement} */ (assetStore.get("playerSprite")),
      new Vec2(100, 100),
      6,
      0.1,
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

  /** @param {number} stateIdx */
  setState(stateIdx) {
    const state = Player.states[stateIdx];
    this.sprite.setAnimation(stateIdx, state.frameCount);
  }

  /** @param {number} stateIdx */
  playOnce(stateIdx) {
    const state = Player.states[stateIdx];
    this.sprite.playOnce(stateIdx, state.frameCount);
  }

  updateMovement() {
    if (this.state !== "idle" && this.state !== "walking") return;

    const key = [...this.pressedKeys].at(-1);

    if (!key) {
      this.state = "idle";
      this.setState(0);
      return;
    }

    this.state = "walking";
    this.setState(1);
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
