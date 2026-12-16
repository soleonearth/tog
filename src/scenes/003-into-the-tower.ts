import Player from "../player.js";
import RegionTrigger from "../regionTrigger.js";
import Scene from "../scene.js";
import Tween from "../tween.js";
import floorBackdrop from "./floorBackdrop.js";
import type Camera from "../camera.js";
import type { PlayerSpriteAssets } from "../player.js";
import type { SpawnPoint } from "../sceneManager.js";
import type Vec2 from "../vec2.js";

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

  #drawMovementHint(ctx: CanvasRenderingContext2D): void {
    // arrow
    this.drawArrow(ctx, -40, -200, 40, -200, 12, "white");
    // button "D"
    ctx.fillStyle = "gray";
    ctx.fillRect(-40, -180, 80, 80);
    ctx.fillStyle = "white";
    ctx.fillRect(-35, -175, 70, 70);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "black";
    ctx.font = "56px m5x7";
    ctx.fillText("D", 0, -145);
  }

  #drawGateHint(ctx: CanvasRenderingContext2D): void {
    ctx.globalAlpha = this.#gateHintOpacity.value;
    ctx.fillStyle = "gray";
    ctx.fillRect(900 - 40, -180, 80, 80);
    ctx.fillStyle = "white";
    ctx.fillRect(900 - 35, -175, 70, 70);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "black";
    ctx.font = "56px m5x7";
    ctx.fillText("E", 900, -145);
  }

  #drawGeometry(ctx: CanvasRenderingContext2D): void {
    // left & right wall
    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(-10000, -10000, 10000 - 500, 100000);
    ctx.fillRect(1000, -10000, 10000 - 500, 100000);
    // gate
    ctx.fillStyle = "gray";
    ctx.fillRect(1000, -400, 300, 430);
    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(1010, -390, 280, 410);
    ctx.fillStyle = "gray";
    ctx.fillRect(1145, -390, 10, 410);
  }

  drawArrow(
    ctx: CanvasRenderingContext2D,
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    headLen = 12,
    color = "#000",
  ): void {
    const angle = Math.atan2(toY - fromY, toX - fromX);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Shaft
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();

    // Arrowhead (30 degrees on each side)
    const headAngle = Math.PI / 6;
    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(
      toX - headLen * Math.cos(angle - headAngle),
      toY - headLen * Math.sin(angle - headAngle),
    );
    ctx.lineTo(
      toX - headLen * Math.cos(angle + headAngle),
      toY - headLen * Math.sin(angle + headAngle),
    );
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
