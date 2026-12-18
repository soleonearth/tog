import Renderer from "./renderer";
import SceneManager from "./sceneManager";
import Vec2 from "./vec2";
import type { SceneAssets } from "./assets/store";
import type Scene from "./scene";
import type { SceneRegistry } from "./sceneManager";

type KeyPress = {
  scene: Scene | null;
  key: string;
  captured: boolean;
};

class Engine<
  SceneId extends string = string,
  AssetKey extends string = string,
> {
  readonly renderer: Renderer;
  readonly scenes: SceneManager<SceneId, AssetKey>;
  readonly #heldKeys = new Map<string, KeyPress>();

  constructor(
    canvas: HTMLCanvasElement,
    scenes: SceneRegistry<SceneId, AssetKey>,
    startId: NoInfer<SceneId>,
    { spawn, assets }: { spawn?: string; assets?: SceneAssets<AssetKey> } = {},
  ) {
    this.renderer = new Renderer(canvas);
    this.scenes = new SceneManager(scenes, startId, spawn, assets);
    this.attachEventListeners();
  }

  start(): void {
    let lastTime: number | undefined;
    const frame = (t: number) => {
      const dt = Math.max(0, t - (lastTime ?? t));
      this.loop(dt / 1000);
      lastTime = t;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  loop(dt: number): void {
    this.scenes.update(dt);
    const { layers, camera, fadeOpacity } = this.scenes.renderView;
    this.renderer.render(layers, camera, fadeOpacity);
  }

  attachEventListeners(): void {
    this.renderer.canvas.addEventListener("click", (e) => {
      e.preventDefault();
      this.scenes.inputScene?.onClick(new Vec2(e.clientX, e.clientY), true);
    });
    this.renderer.canvas.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      this.scenes.inputScene?.onClick(new Vec2(e.clientX, e.clientY), false);
    });
    document.addEventListener("keyup", (e) => {
      const id = e.code || e.key;
      const press = this.#heldKeys.get(id);
      this.#heldKeys.delete(id);
      if (press?.captured) e.preventDefault();

      // A frozen scene still needs releases for keys held before a cancellable load.
      const owner = press?.scene;
      if (
        owner &&
        (owner === this.scenes.inputScene ||
          owner === this.scenes.active?.scene)
      ) {
        owner.keyUp(press.key);
      }
    });
    document.addEventListener("keydown", (e) => {
      const id = e.code || e.key;
      const scene = this.scenes.inputScene;
      // Repeats belong to the scene where the key was originally pressed.
      const held = e.repeat ? this.#heldKeys.get(id) : undefined;
      const press = held ?? { scene, key: e.key, captured: false };
      this.#heldKeys.set(id, press);

      if (scene && press.scene === scene) {
        press.captured = scene.keyDown(press.key) || press.captured;
      }
      if (press.captured) e.preventDefault();
    });
  }
}

export default Engine;
