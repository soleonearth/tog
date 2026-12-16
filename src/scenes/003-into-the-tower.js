import KeyframedAnimation, { lerp } from "../animation.js";
import Player from "../player.js";
import Scene from "../scene.js";
import floorBackdrop from "./floorBackdrop.js";

/** @import AssetStore from "../assets/store.js"; */
/** @import Vec2 from "../vec2.js"; */
/** @import Camera from "../camera.js"; */

class Scene003IntoTheTower extends Scene {
  /** @type {Scene["layers"]} */
  layers = [
    floorBackdrop,
    { id: "movement-hint", space: "world", draw: (_viewport, ctx) => this.#drawMovementHint(ctx) },
    { id: "gate-hint", space: "world", draw: (_viewport, ctx) => this.#drawGateHint(ctx) },
    { id: "room-geometry", space: "world", draw: (_viewport, ctx) => this.#drawGeometry(ctx) },
    { id: "player", space: "world", draw: (_viewport, ctx) => this.player.render(ctx) },
  ];

  /** @type {Player} */
  player;

  animations = {
    eKeyHintOpacity: new KeyframedAnimation(
      [
        {
          time: 0,
          value: 0,
        },
      ],
      lerp,
    ),
  };

  /**
   * @param {AssetStore} assetStore
   * @param {() => void} onEnterGate
   */
  constructor(assetStore, onEnterGate) {
    super();
    this.player = new Player(assetStore);
    this.onEnterGate = onEnterGate;
  }

  /**
   * @param {number} dt
   * @param {Camera} camera
   */
  update(dt, camera) {
    const prevPosition = this.player.position.x;
    this.player.update(dt);
    if (this.player.position.x + Player.hitbox.from.x < -500) {
      this.player.position.x = -Player.hitbox.from.x - 500;
    }
    if (this.player.position.x + Player.hitbox.to.x > 1000) {
      this.player.position.x = 1000 - Player.hitbox.to.x;
    }
    camera.updateTarget(this.player.position, dt);
    if (this.player.position.x > 850 && prevPosition <= 850) {
      this.animations.eKeyHintOpacity = new KeyframedAnimation(
        [
          {
            time: 0,
            value: this.animations.eKeyHintOpacity.getValue(),
          },
          {
            time: 0.3,
            value: 1,
          },
        ],
        lerp,
      );
    }

    if (this.player.position.x <= 850 && prevPosition > 850) {
      this.animations.eKeyHintOpacity = new KeyframedAnimation(
        [
          {
            time: 0,
            value: this.animations.eKeyHintOpacity.getValue(),
          },
          {
            time: 0.3,
            value: 0,
          },
        ],
        lerp,
      );
    }

    Object.values(this.animations).forEach((animation) => animation.update(dt));
  }

  /** @param {CanvasRenderingContext2D} ctx */
  #drawMovementHint(ctx) {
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

  /** @param {CanvasRenderingContext2D} ctx */
  #drawGateHint(ctx) {
    ctx.globalAlpha = this.animations.eKeyHintOpacity.getValue();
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

  /** @param {CanvasRenderingContext2D} ctx */
  #drawGeometry(ctx) {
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

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} fromX
   * @param {number} fromY
   * @param {number} toX
   * @param {number} toY
   * @param {number} headLen
   * @param {string} color
   */
  drawArrow(ctx, fromX, fromY, toX, toY, headLen = 12, color = "#000") {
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

  /**
   * @param {Vec2} _pos
   * @param {boolean} _left
   */
  onClick(_pos, _left) {}

  /** @param {string} key */
  keyUp(key) {
    if (this.player.position.x > 850 && key === "e") {
      this.onEnterGate();
    }
    this.player.keyUp(key);
  }

  /**
   * @param {string} key
   * @returns {boolean}
   */
  keyDown(key) {
    return this.player.keyDown(key);
  }
}

export default Scene003IntoTheTower;
