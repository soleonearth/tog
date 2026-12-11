import Sprite from "./sprite.js";
import Vec2 from "./vec2.js";

/** @import AssetStore from "./assets/store.js"; */

class Player {
  /** @type {Sprite} */
  sprite;
  /** @type {Vec2} */
  position = new Vec2(0, 0);

  static spriteSize = new Vec2(400, 400);
  static hitbox = {
    // top left
    from: new Vec2(-20, -40),
    // bottom right
    to: new Vec2(20, 25),
  };
  static center = Player.hitbox.from.add(Player.hitbox.to).scale(0.5);
  /** @type {{ name: string; frameCount: number }[]} */
  static states = [
    {
      name: "idle",
      frameCount: 6,
    },
    {
      name: "walking",
      frameCount: 7,
    },
    {
      name: "swing",
      frameCount: 6,
    },
    {
      name: "swing2",
      frameCount: 6,
    },
    {
      name: "bow",
      frameCount: 10,
    },
  ];

  /** @param {AssetStore} assetStore */
  constructor(assetStore) {
    this.sprite = new Sprite(
      /** @type {HTMLImageElement} */ (assetStore.get("playerSprite")),
      new Vec2(100, 100),
      6,
      200,
    );
  }

  /** @param {number} dt */
  update(dt) {
    this.sprite.update(dt);
  }

  /** @param {CanvasRenderingContext2D} ctx */
  render(ctx) {
    // ctx.fillStyle = "red";
    // ctx.fillRect(
    //   Player.hitbox.from.x,
    //   Player.hitbox.from.y,
    //   Player.hitbox.to.x - Player.hitbox.from.x,
    //   Player.hitbox.to.y - Player.hitbox.from.y,
    // );
    this.sprite.render(ctx, this.position, Player.spriteSize);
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
}

export default Player;
