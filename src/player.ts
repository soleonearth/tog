import Sprite from "./sprite.js";
import { defineSpriteClips } from "./spriteClips.js";
import Vec2 from "./vec2.js";
import type { PlaybackHooks } from "./animation.js";
import type { AssetReader } from "./assets/store.js";

export type PlayerSpriteAssets = AssetReader<{ playerSprite: HTMLImageElement }>;

enum PlayerState {
  Idle = "idle",
  Walking = "walking",
}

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
  readonly sprite: Sprite<keyof typeof playerClips>;
  readonly position: Vec2;

  static speed = 200;

  state = PlayerState.Idle;

  facing: "left" | "right" = "right";

  readonly pressedKeys = new Set<string>();

  static spriteSize = new Vec2(400, 400);
  static hitbox = {
    // top left
    from: new Vec2(-20, -40),
    // bottom right
    to: new Vec2(20, 25),
  };
  static center = Player.hitbox.from.add(Player.hitbox.to).scale(0.5);
  static feet = new Vec2(this.center.x, this.center.y + 35);
  constructor(assetStore: PlayerSpriteAssets, spawn?: Readonly<Pick<Vec2, "x" | "y">>) {
    this.position = new Vec2(spawn?.x ?? 0, spawn?.y ?? 0);
    this.sprite = new Sprite(
      assetStore.get("playerSprite"),
      new Vec2(100, 100),
      playerClips,
      "idle",
    );
  }

  update(dt: number): void {
    this.sprite.update(dt);
    const velocity =
      this.state === PlayerState.Idle
        ? 0
        : this.facing === "left"
          ? -Player.speed
          : Player.speed;
    this.position.x += velocity * dt;
  }

  render(ctx: CanvasRenderingContext2D): void {
    this.sprite.render(
      ctx,
      this.position,
      Player.spriteSize,
      this.facing === "left",
    );
    // this.debugRender(ctx);
  }

  debugRender(ctx: CanvasRenderingContext2D): void {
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

  playOnce(name: keyof typeof playerClips, options?: PlaybackHooks): void {
    this.sprite.playOnce(name, options);
  }

  updateMovement(): void {
    if (this.state !== PlayerState.Idle && this.state !== PlayerState.Walking) return;

    const key = [...this.pressedKeys].at(-1);

    if (!key) {
      this.state = PlayerState.Idle;
      this.sprite.play("idle");
      return;
    }

    this.state = PlayerState.Walking;
    this.sprite.play("walk");
    this.facing = key === "a" || key === "ArrowLeft" ? "left" : "right";
  }

  keyUp(key: string): void {
    if (!this.pressedKeys.delete(key)) return;
    this.updateMovement();
  }

  keyDown(key: string): boolean {
    if (!["a", "d", "ArrowLeft", "ArrowRight"].includes(key)) return false;
    if (this.pressedKeys.has(key)) return true;

    this.pressedKeys.add(key);
    this.updateMovement();
    return true;
  }
}

export default Player;
