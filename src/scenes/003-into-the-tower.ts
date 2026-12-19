import Player, { type MovementDirection } from "../player";
import RegionTrigger from "../regionTrigger";
import Scene from "../scene";
import { touchInputQuery } from "../touchControls";
import Tween from "../tween";
import floorBackdrop from "./floorBackdrop";
import Vec2 from "../vec2";
import type RenderingContext from "../renderingContext";
import type Camera from "../camera";
import type { SpawnPoint } from "../sceneManager";
import { AnimationClip, defineClip, keyframeClip, lerp } from "../animation";
import { BamSpriteAssets } from "../assets/assets";

const gatePrompt = new Vec2(900, -140);
const keycapSize = 80;

class Scene003IntoTheTower extends Scene {
  override readonly layers: Scene["layers"] = [
    floorBackdrop,
    {
      id: "movement-hint",
      space: "world",
      draw: (_viewport, ctx) => this.#drawMovementHint(ctx),
    },
    {
      id: "gate-hint",
      space: "world",
      draw: (_viewport, ctx) => this.#drawGateHint(ctx),
    },
    {
      id: "walls",
      space: "world",
      draw: (_viewport, ctx) => this.#drawWalls(ctx),
    },
    {
      id: "gate-left",
      space: "world",
      draw: (_viewport, ctx) => this.#drawGateLeft(ctx),
    },
    {
      id: "player",
      space: "world",
      draw: (_viewport, ctx) => this.player.render(ctx),
    },
    {
      id: "gate-left",
      space: "world",
      draw: (_viewport, ctx) => this.#drawGateRight(ctx),
    },
    {
      id: "end-wall",
      space: "world",
      draw: (_viewport, ctx) => this.#drawEndWall(ctx),
    },
  ];

  readonly player: Player;
  readonly onEnterGate: () => void;

  readonly #touchInput = globalThis.matchMedia?.(touchInputQuery);
  #gateHintOpacity = new Tween(0);
  #gate = new RegionTrigger(({ x }) => x > 850, {
    onEnter: () => this.#gateHintOpacity.tweenTo(1, 0.3),
    onLeave: () => this.#gateHintOpacity.tweenTo(0, 0.3),
  });
  #gateInside = new Vec2(1400, 0);
  #gateOpeningAnimation?: {
    elapsed: number;
    clip: AnimationClip<{
      openness: number;
      position: Vec2;
      sprite: "walk" | "idle";
    }>;
  };

  constructor(
    assetStore: BamSpriteAssets,
    onEnterGate: () => void,
    spawn?: SpawnPoint,
  ) {
    super();
    this.player = new Player(assetStore, spawn);
    this.onEnterGate = onEnterGate;
  }

  override get canWalk(): boolean {
    return !this.#gateOpeningAnimation;
  }

  override setTouchMovement(
    direction: MovementDirection,
    pressed: boolean,
  ): void {
    if (!pressed || this.canWalk) this.player.setTouchMovement(direction, pressed);
  }

  override update(dt: number, camera: Camera): void {
    if (this.#gateOpeningAnimation) {
      this.#gateOpeningAnimation.elapsed += dt;
      const sampled = this.#gateOpeningAnimation.clip.sample(
        this.#gateOpeningAnimation.elapsed,
      );
      this.player.position.x = sampled.position.x;
      this.player.position.y = sampled.position.y;
      if (this.player.state !== sampled.sprite) {
        this.player.sprite.play(sampled.sprite);
      }
      if (
        this.#gateOpeningAnimation.elapsed >=
        this.#gateOpeningAnimation.clip.duration
      ) {
        return this.onEnterGate();
      }
    } else {
      if (this.player.position.x + Player.hitbox.from.x < -500) {
        this.player.position.x = -Player.hitbox.from.x - 500;
      }
      if (this.player.position.x + Player.hitbox.to.x > 1000) {
        this.player.position.x = 1000 - Player.hitbox.to.x;
      }
    }
    this.player.update(dt);
    camera.updateTarget(this.player.position, dt);
    this.#gate.update(this.player.position);
    this.#gateHintOpacity.update(dt);
  }

  #drawMovementHint(ctx: RenderingContext): void {
    this.drawArrow(ctx, new Vec2(-40, -200), new Vec2(40, -200), 12, "white");
    if (!this.canWalk || this.#touchInput?.matches) return;

    this.#drawKeycap(ctx, new Vec2(0, -140), "D");
  }

  #drawGateHint(ctx: RenderingContext): void {
    ctx.globalAlpha = this.#gateHintOpacity.value;
    const showCircle = this.#touchInput?.matches;
    this.#drawKeycap(ctx, gatePrompt, showCircle ? undefined : "E");
    if (!showCircle) return;

    ctx.fillStyle = "black";
    const rows = [16, 24, 32, 32, 32, 32, 24, 16];
    const rowHeight = 4;
    const top = gatePrompt.y - (rows.length * rowHeight) / 2;
    rows.forEach((width, index) => {
      ctx.fillRect(
        new Vec2(gatePrompt.x - width / 2, top + index * rowHeight),
        new Vec2(width, rowHeight),
      );
    });
  }

  #drawKeycap(ctx: RenderingContext, center: Vec2, label?: string): void {
    const halfSize = keycapSize / 2;
    ctx.fillStyle = "gray";
    ctx.fillRect(
      center.sub(new Vec2(halfSize, halfSize)),
      new Vec2(keycapSize, keycapSize),
    );
    ctx.fillStyle = "white";
    ctx.fillRect(center.add(new Vec2(-35, -35)), new Vec2(70, 70));

    if (label === undefined) return;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "black";
    ctx.font = "56px m5x7";
    ctx.fillText(label, center.add(new Vec2(0, -5)));
  }

  #drawGateLeft(ctx: RenderingContext): void {
    // gate
    const gateWidth = 300;
    const gateHeight = 430;
    const padding = 10;
    const gateOpen = this.#gateOpeningAnimation
      ? this.#gateOpeningAnimation.clip.sample(
          this.#gateOpeningAnimation.elapsed,
        ).openness
      : 0;
    ctx.save();
    ctx.translate(new Vec2(1000, 50));
    ctx.fillStyle = "gray";
    ctx.fillRect(
      new Vec2(0, -(gateHeight + 2 * padding)),
      new Vec2(gateWidth, gateHeight),
    );
    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(
      new Vec2(padding, -gateHeight - padding),
      new Vec2(gateWidth - 2 * padding, gateHeight - 2 * padding),
    );
    ctx.fillStyle = "gray";
    ctx.fillRect(
      new Vec2(
        lerp(gateWidth * 0.5 - padding, padding, gateOpen),
        -(gateHeight + 2 * padding),
      ),
      new Vec2(
        lerp(2 * padding, gateWidth - 2 * padding, gateOpen),
        gateHeight,
      ),
    );
    if (gateOpen > 0.0001) {
      ctx.fillStyle = "black";
      ctx.fillRect(
        new Vec2(
          lerp(gateWidth * 0.5, 2 * padding, gateOpen),
          -gateHeight - padding,
        ),
        new Vec2(
          lerp(0, gateWidth - 4 * padding, gateOpen),
          gateHeight - 2 * padding,
        ),
      );
    }
    ctx.restore();
  }

  #drawGateRight(ctx: RenderingContext): void {
    // gate
    const gateWidth = 300;
    const gateHeight = 430;
    const padding = 10;

    const gateOpen = this.#gateOpeningAnimation
      ? this.#gateOpeningAnimation.clip.sample(
          this.#gateOpeningAnimation.elapsed,
        ).openness
      : 0;

    ctx.save();
    ctx.translate(new Vec2(1000, 50));
    ctx.fillStyle = "gray";
    ctx.fillRect(
      new Vec2(
        lerp(gateWidth * 0.5, gateWidth - 2 * padding, gateOpen),
        -(gateHeight + 2 * padding),
      ),
      new Vec2(lerp(gateWidth * 0.5, 2 * padding, gateOpen), gateHeight),
    );
    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(
      new Vec2(
        lerp(gateWidth * 0.5 + padding, gateWidth - padding, gateOpen),
        -(gateHeight + padding),
      ),
      new Vec2(
        lerp((gateWidth - 4 * padding) * 0.5, 0, gateOpen),
        gateHeight - 2 * padding,
      ),
    );
    ctx.restore();
  }

  #drawWalls(ctx: RenderingContext): void {
    // left & right wall
    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(new Vec2(-10000, -10000), new Vec2(10000 - 500, 100000));
    ctx.fillRect(new Vec2(1000, -10000), new Vec2(10000 - 500, 100000));
  }

  #drawEndWall(ctx: RenderingContext): void {
    // left & right wall
    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(new Vec2(1300, -10000), new Vec2(10000 - 500, 100000));
  }

  drawArrow(
    ctx: RenderingContext,
    from: Vec2,
    to: Vec2,
    headLen = 12,
    color = "#000",
  ): void {
    const angle = Math.atan2(to.y - from.y, to.x - from.x);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Shaft
    ctx.beginPath();
    ctx.moveTo(from);
    ctx.lineTo(to);
    ctx.stroke();

    // Arrowhead (30 degrees on each side)
    const headAngle = Math.PI / 6;
    ctx.beginPath();
    ctx.moveTo(to);
    ctx.lineTo(
      new Vec2(
        to.x - headLen * Math.cos(angle - headAngle),
        to.y - headLen * Math.sin(angle - headAngle),
      ),
    );
    ctx.lineTo(
      new Vec2(
        to.x - headLen * Math.cos(angle + headAngle),
        to.y - headLen * Math.sin(angle + headAngle),
      ),
    );
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  override onClick(_position: Vec2, left: boolean, worldPosition?: Vec2): void {
    if (!left || !this.#touchInput?.matches || !worldPosition) return;

    const offset = worldPosition.sub(gatePrompt);
    const halfSize = keycapSize / 2;
    if (Math.abs(offset.x) <= halfSize && Math.abs(offset.y) <= halfSize) {
      this.#tryOpenGate();
    }
  }

  override keyUp(key: string): void {
    if (!this.canWalk) return;
    if (key === "e") this.#tryOpenGate();
    this.player.keyUp(key);
  }

  override keyDown(key: string): boolean {
    return this.canWalk && this.player.keyDown(key);
  }

  #tryOpenGate(): void {
    if (this.canWalk && this.#gate.contains(this.player.position)) {
      this.#triggerEndAnimation();
    }
  }

  #createGateOpeningAnimation(): AnimationClip<{
    openness: number;
    position: Vec2;
    sprite: "walk" | "idle";
  }> {
    const door = keyframeClip(
      [
        { time: 0, value: 0 },
        { time: 1.0, value: 0.8 },
      ],
      lerp,
    );

    const walk = keyframeClip(
      [
        { time: 1, value: this.player.position.copy() },
        { time: 5, value: this.#gateInside.copy() },
      ],
      Vec2.lerp,
    );

    return defineClip(5, (time) => ({
      openness: door.sample(time),
      position: walk.sample(time),
      sprite: time >= 1 && time < 2 ? "walk" : "idle",
    }));
  }

  #triggerEndAnimation() {
    this.#gateOpeningAnimation = {
      elapsed: 0,
      clip: this.#createGateOpeningAnimation(),
    };
    this.#gateHintOpacity.tweenTo(0, 0.3);
    this.player.pressedKeys.clear();
    this.player.updateMovement();
    this.player.facing = "right";
  }
}

export default Scene003IntoTheTower;
