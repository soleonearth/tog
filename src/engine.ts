import Renderer from "./renderer";
import SceneManager from "./sceneManager";
import TouchControls from "./touchControls";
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
  readonly #touchControls: TouchControls;

  constructor(
    canvas: HTMLCanvasElement,
    scenes: SceneRegistry<SceneId, AssetKey>,
    startId: NoInfer<SceneId>,
    { spawn, assets }: { spawn?: string; assets?: SceneAssets<AssetKey> } = {},
  ) {
    this.renderer = new Renderer(canvas);
    this.scenes = new SceneManager(scenes, startId, spawn, assets);
    this.#touchControls = new TouchControls(canvas);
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
    this.#touchControls.update(this.scenes.inputScene);
    const { layers, camera, fadeOpacity } = this.scenes.renderView;
    const controls = this.#touchControls.layer;
    this.renderer.render(
      controls ? [...layers, controls] : layers,
      camera,
      fadeOpacity,
    );
  }

  attachEventListeners(): void {
    const { canvas } = this.renderer;
    const pointerButtons = new Map<number, number>();
    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.button !== 2) return;
      const position = this.renderer.toGamePosition(e.clientX, e.clientY);
      if (!position) return;
      if (e.button === 0 && this.#touchControls.press(position, e.pointerId)) {
        e.preventDefault();
        return;
      }

      // A finger holding a movement button can stay down while another taps the game.
      const holdingMovement =
        e.pointerType === "touch" && this.#touchControls.isHeld;
      if (!e.isPrimary && !holdingMovement) return;
      pointerButtons.set(e.pointerId, e.button);
    });
    canvas.addEventListener("pointerup", (e) => {
      if (this.#touchControls.release(e.pointerId)) return;
      const button = pointerButtons.get(e.pointerId);
      pointerButtons.delete(e.pointerId);
      if (button === undefined || e.button !== button) return;

      const position = this.renderer.toGamePosition(e.clientX, e.clientY);
      const scene = this.scenes.inputScene;
      if (!position || !scene) return;

      const { camera } = this.scenes.renderView;
      const worldPosition = this.renderer.toWorldPosition(position, camera);
      scene.onClick(position, button === 0, worldPosition);
    });
    canvas.addEventListener("pointerleave", (e) => pointerButtons.delete(e.pointerId));
    const cancelPress = (e: PointerEvent) => {
      this.#touchControls.release(e.pointerId);
      pointerButtons.delete(e.pointerId);
    };
    canvas.addEventListener("pointercancel", cancelPress);
    canvas.addEventListener("lostpointercapture", cancelPress);
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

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
