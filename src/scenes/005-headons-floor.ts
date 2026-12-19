import Scene from "../scene";
import Player, { type MovementDirection } from "../player";
import floorBackdrop from "./floorBackdrop";
import type Camera from "../camera";
import type { SpawnPoint } from "../sceneManager";
import type Vec2 from "../vec2";
import { BamSpriteAssets } from "../assets/assets";

class Scene005HeadonsFloor extends Scene {
  override readonly layers: Scene["layers"] = [
    floorBackdrop,
    {
      id: "player",
      space: "world",
      draw: (_viewport, ctx) => this.player.render(ctx),
    },
  ];

  readonly player: Player;

  constructor(assetStore: BamSpriteAssets, spawn?: SpawnPoint) {
    super();
    this.player = new Player(assetStore, spawn);
  }

  override get canWalk(): boolean {
    return true;
  }

  override setTouchMovement(
    direction: MovementDirection,
    pressed: boolean,
  ): void {
    this.player.setTouchMovement(direction, pressed);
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
