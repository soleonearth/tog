import Sprite from "./sprite";
import { defineSpriteClips } from "./spriteClips";
import Vec2 from "./vec2";
import type RenderingContext from "./renderingContext";
import type { PlaybackHooks } from "./animation";
import { BamSpriteAssets } from "./assets/assets";

enum PlayerState {
  Idle = "idle",
  Walking = "walking",
}

export type MovementDirection = "left" | "right";

const playerClips = defineSpriteClips({
  idle: { row: 0, frameCount: 6, frameSeconds: 0.1, loop: true },
  walk: { row: 1, frameCount: 6, frameSeconds: 0.1, loop: true },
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
  constructor(
    assetStore: BamSpriteAssets,
    spawn?: Readonly<Pick<Vec2, "x" | "y">>,
  ) {
    this.position = new Vec2(spawn?.x ?? 0, spawn?.y ?? 0);
    this.sprite = new Sprite(
      assetStore.get("bamSprite"),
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

  render(ctx: RenderingContext): void {
    this.sprite.render(
      ctx,
      this.position,
      Player.spriteSize,
      this.facing === "left",
    );
    // this.debugRender(ctx);
  }

  debugRender(ctx: RenderingContext): void {
    ctx.save();
    ctx.translate(this.position);
    ctx.strokeStyle = "red";
    ctx.lineWidth = 3;
    ctx.strokeRect(
      Player.hitbox.from,
      Player.hitbox.to.sub(Player.hitbox.from),
    );
    ctx.beginPath();
    ctx.arc(Player.center, 5, 0, 2 * Math.PI);
    ctx.fillStyle = "blue";
    ctx.fill();
    ctx.closePath();
    ctx.fillStyle = "green";
    ctx.fillRect(
      new Vec2(Player.feet.x - 20, Player.feet.y - 5),
      new Vec2(40, 5),
    );
    ctx.restore();
  }

  playOnce(name: keyof typeof playerClips, options?: PlaybackHooks): void {
    this.sprite.playOnce(name, options);
  }

  updateMovement(): void {
    if (this.state !== PlayerState.Idle && this.state !== PlayerState.Walking)
      return;

    const key = [...this.pressedKeys].at(-1);

    if (!key) {
      this.state = PlayerState.Idle;
      this.sprite.play("idle");
      return;
    }

    this.state = PlayerState.Walking;
    this.sprite.play("walk");
    this.facing =
      key === "a" || key === "ArrowLeft" || key === "touch-left"
        ? "left"
        : "right";
  }

  keyUp(key: string): void {
    if (!this.pressedKeys.delete(key)) return;
    this.updateMovement();
  }

  keyDown(key: string): boolean {
    if (!["a", "d", "ArrowLeft", "ArrowRight"].includes(key)) return false;
    this.#pressMovement(key);
    return true;
  }

  setTouchMovement(direction: MovementDirection, pressed: boolean): void {
    const key = `touch-${direction}`;
    if (pressed) this.#pressMovement(key);
    else this.keyUp(key);
  }

  #pressMovement(key: string): void {
    if (this.pressedKeys.has(key)) return;
    this.pressedKeys.add(key);
    this.updateMovement();
  }
}

export default Player;
