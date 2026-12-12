import Camera from "./camera.js";
import Renderer from "./renderer.js";
import TextScene from "./textScene.js";
import Vec2 from "./vec2.js";
import ImageAsset from "./assets/image.js";
import Scene001Intro from "./scenes/001-intro.js";
import AssetStore from "./assets/store.js";

/** @import Scene from "./scene.js"; */

class Engine {
  /** @type {Renderer} */
  renderer;
  /** @type {Camera} */
  camera;
  /** @type {(()=>Scene)[]} */
  scenes = [];
  /** @type {Scene} */
  currentScene;
  currentSceneIdx = 0;
  isCurrentSceneFinished = false;
  /** @type {AssetStore} */
  assetStore;

  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.renderer = new Renderer(canvas);
    this.camera = new Camera();
    const assetStore = new AssetStore();
    assetStore.add("playerSprite", new ImageAsset("assets/sprites/player.png"));
    const loader = assetStore.loadInBackground();
    this.assetStore = assetStore;
    this.scenes = [
      () => loader,
      () =>
        new TextScene([
          "What do you desire?",
          "Money and wealth?",
          "Honor and pride?",
          "Authority and power?",
          "Revenge?",
          "Or",
          "Something that transcends all these?",
          "Whatever you desire ...",
          "... is here.",
        ]),
      () => new Scene001Intro(assetStore),
    ];

    this.currentScene = this.scenes[0]();

    this.attachEventListeners();
  }

  start() {
    /** @type {number} */
    let lastTime;
    /** @param {number} t */
    const _loop = (t) => {
      const dt = t - lastTime;
      this.loop(dt);
      lastTime = t;
      requestAnimationFrame(_loop);
    };
    lastTime = performance.now();
    requestAnimationFrame(_loop);
  }

  /** @param {number} dt */
  loop(dt) {
    if (!this.isCurrentSceneFinished) {
      if (this.currentScene.update(dt, this.camera)) {
        this.isCurrentSceneFinished = true;
      }
    }
    this.renderer.render(this.currentScene, this.camera);
  }

  attachEventListeners() {
    this.renderer.canvas.addEventListener("click", (e) => {
      e.preventDefault();
      if (this.isCurrentSceneFinished) {
        if (this.currentSceneIdx < this.scenes.length - 1) {
          this.currentSceneIdx++;
          this.isCurrentSceneFinished = false;
          this.camera = new Camera();
          this.currentScene = this.scenes[this.currentSceneIdx]();
        }
        return;
      }
      this.currentScene.onClick(new Vec2(e.clientX, e.clientY), true);
    });
    this.renderer.canvas.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (this.isCurrentSceneFinished) return;
      this.currentScene.onClick(new Vec2(e.clientX, e.clientY), false);
    });
    document.addEventListener("keyup", (e) => {
      e.preventDefault();
      if (this.isCurrentSceneFinished) return;
      this.currentScene.keyUp(e.key);
    });
    document.addEventListener("keydown", (e) => {
      e.preventDefault();
      if (this.isCurrentSceneFinished) return;
      this.currentScene.keyDown(e.key);
    });
  }
}

export default Engine;
