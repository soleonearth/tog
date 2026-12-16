import Player from "../player";
import RegionTrigger from "../regionTrigger";
import Scene from "../scene";
import Tween from "../tween";
import floorBackdrop from "./floorBackdrop";
import Vec2 from "../vec2";
import type RenderingContext from "../renderingContext";
import type Camera from "../camera";
import type { PlayerSpriteAssets } from "../player";
import type { SpawnPoint } from "../sceneManager";

class Scene003IntoTheTower extends Scene {
  override readonly layers: Scene["layers"] = [
    floorBackdrop,
    { id: "movement-hint", space: "world", draw: (_viewport, ctx) => this.#drawMovementHint(ctx) },
    { id: "gate-hint", space: "world", draw: (_viewport, ctx) => this.#drawGateHint(ctx) },
    { id: "room-geometry", space: "world", draw: (_viewport, ctx) => this.#drawGeometry(ctx) },
    { id: "player", space: "world", draw: (_viewport, ctx) => this.player.render(ctx) },
  ];

  readonly player: Player;
  readonly onEnterGate: () => void;

  #gateHintOpacity = new Tween(0);
  #gate = new RegionTrigger(({ x }) => x > 850, {
    onEnter: () => this.#gateHintOpacity.tweenTo(1, 0.3),
    onLeave: () => this.#gateHintOpacity.tweenTo(0, 0.3),
  });

  constructor(assetStore: PlayerSpriteAssets, onEnterGate: () => void, spawn?: SpawnPoint) {
    super();
    this.player = new Player(assetStore, spawn);
    this.onEnterGate = onEnterGate;
  }

  override update(dt: number, camera: Camera): void {
    this.player.update(dt);
    if (this.player.position.x + Player.hitbox.from.x < -500) {
      this.player.position.x = -Player.hitbox.from.x - 500;
    }
    if (this.player.position.x + Player.hitbox.to.x > 1000) {
      this.player.position.x = 1000 - Player.hitbox.to.x;
    }
    camera.updateTarget(this.player.position, dt);
    this.#gate.update(this.player.position);
    this.#gateHintOpacity.update(dt);
  }

  #drawMovementHint(ctx: RenderingContext): void {
    // arrow
    this.drawArrow(ctx, new Vec2(-40, -200), new Vec2(40, -200), 12, "white");
    // button "D"
    ctx.fillStyle = "gray";
    ctx.fillRect(new Vec2(-40, -180), new Vec2(80, 80));
    ctx.fillStyle = "white";
    ctx.fillRect(new Vec2(-35, -175), new Vec2(70, 70));
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "black";
    ctx.font = "56px m5x7";
    ctx.fillText("D", new Vec2(0, -145));
  }

  #drawGateHint(ctx: RenderingContext): void {
    ctx.globalAlpha = this.#gateHintOpacity.value;
    ctx.fillStyle = "gray";
    ctx.fillRect(new Vec2(900 - 40, -180), new Vec2(80, 80));
    ctx.fillStyle = "white";
    ctx.fillRect(new Vec2(900 - 35, -175), new Vec2(70, 70));
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "black";
    ctx.font = "56px m5x7";
    ctx.fillText("E", new Vec2(900, -145));
  }

  #drawGeometry(ctx: RenderingContext): void {
    // left & right wall
    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(new Vec2(-10000, -10000), new Vec2(10000 - 500, 100000));
    ctx.fillRect(new Vec2(1000, -10000), new Vec2(10000 - 500, 100000));
    // gate
    ctx.fillStyle = "gray";
    ctx.fillRect(new Vec2(1000, -400), new Vec2(300, 430));
    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(new Vec2(1010, -390), new Vec2(280, 410));
    ctx.fillStyle = "gray";
    ctx.fillRect(new Vec2(1145, -390), new Vec2(10, 410));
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
    ctx.lineTo(new Vec2(
      to.x - headLen * Math.cos(angle - headAngle),
      to.y - headLen * Math.sin(angle - headAngle),
    ));
    ctx.lineTo(new Vec2(
      to.x - headLen * Math.cos(angle + headAngle),
      to.y - headLen * Math.sin(angle + headAngle),
    ));
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  override onClick(_pos: Vec2, _left: boolean): void {}

  override keyUp(key: string): void {
    if (key === "e" && this.#gate.contains(this.player.position)) {
      this.onEnterGate();
    }
    this.player.keyUp(key);
  }

  override keyDown(key: string): boolean {
    return this.player.keyDown(key);
  }
}

export default Scene003IntoTheTower;
