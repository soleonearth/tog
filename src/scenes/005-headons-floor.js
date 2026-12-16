import Scene from "../scene.js";
import Player from "../player.js";
import floorBackdrop from "./floorBackdrop.js";

/** @import Camera from "../camera.js"; */
/** @import Vec2 from "../vec2.js"; */
/** @import { PlayerSpriteAssets } from "../player.js"; */
/** @import { SpawnPoint } from "../sceneManager.js"; */

class Scene005HeadonsFloor extends Scene {
  /** @type {Scene["layers"]} */
  layers = [
    floorBackdrop,
    { id: "player", space: "world", draw: (_viewport, ctx) => this.player.render(ctx) },
  ];

  /** @type {Player} */
  player;

  /**
   * @param {PlayerSpriteAssets} assetStore
   * @param {SpawnPoint} [spawn]
   */
  constructor(assetStore, spawn) {
    super();
    this.player = new Player(assetStore, spawn);
  }

  /**
   * @param {number} dt
   * @param {Camera} camera
   */
  update(dt, camera) {
    this.player.update(dt);
    camera.updateTarget(this.player.position, dt);
  }

  /**
   * @param {Vec2} _pos
   * @param {boolean} _left
   */
  onClick(_pos, _left) {}

  /** @param {string} key */
  keyUp(key) {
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

export default Scene005HeadonsFloor;
