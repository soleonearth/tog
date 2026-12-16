import Scene from "../scene.js";
import Player from "../player.js";
import floorBackdrop from "./floorBackdrop.js";
import type Camera from "../camera.js";
import type { PlayerSpriteAssets } from "../player.js";
import type { SpawnPoint } from "../sceneManager.js";
import type Vec2 from "../vec2.js";

class Scene005HeadonsFloor extends Scene {
  override readonly layers: Scene["layers"] = [
    floorBackdrop,
    { id: "player", space: "world", draw: (_viewport, ctx) => this.player.render(ctx) },
  ];

  readonly player: Player;

  constructor(assetStore: PlayerSpriteAssets, spawn?: SpawnPoint) {
    super();
    this.player = new Player(assetStore, spawn);
  }

  override update(dt: number, camera: Camera): void {
    this.player.update(dt);
    camera.updateTarget(this.player.position, dt);
  }

  override onClick(_pos: Vec2, _left: boolean): void {}

  override keyUp(key: string): void {
    this.player.keyUp(key);
  }

  override keyDown(key: string): boolean {
    return this.player.keyDown(key);
  }
}

export default Scene005HeadonsFloor;
