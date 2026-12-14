import Camera from "./camera.js";
import Renderer from "./renderer.js";
import Vec2 from "./vec2.js";
import ImageAsset from "./assets/image.js";
import AssetStore from "./assets/store.js";
import scene001OpeningNarration from "./scenes/001-opening-narration.js";
import scene002Rachel from "./scenes/002-rachel.js";
import Scene003IntoTheTower from "./scenes/003-into-the-tower.js";
import scene004HeadonsIntro from "./scenes/004-headons-intro.js";
import Scene005HeadonsFloor from "./scenes/005-headons-floor.js";
import FontAsset from "./assets/font.js";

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
    assetStore.add("font", new FontAsset("assets/fonts/m5x7.ttf"));
    const loader = assetStore.loadInBackground((assets) => {
      document.fonts.add(/** @type {FontFace} */ (assets.font));
    });
    this.assetStore = assetStore;
    this.scenes = [
      () => loader,
      // () => scene001OpeningNarration,
      // () => scene002Rachel(this.assetStore),
      () => new Scene003IntoTheTower(assetStore),
      () => scene004HeadonsIntro(this.assetStore),
      () => new Scene005HeadonsFloor(assetStore),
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
      this.loop(dt / 1000);
      lastTime = t;
      requestAnimationFrame(_loop);
    };
    lastTime = performance.now();
    requestAnimationFrame(_loop);
  }

  /** @param {number} dt */
  loop(dt) {
    if (this.currentScene.update(dt, this.camera)) {
      if (this.currentSceneIdx < this.scenes.length - 1) {
        this.currentSceneIdx++;
        this.currentScene = this.scenes[this.currentSceneIdx]();
        this.camera = new Camera();
        this.loop(dt);
        return;
      }
    }
    this.renderer.render(this.currentScene, this.camera);
  }

  attachEventListeners() {
    this.renderer.canvas.addEventListener("click", (e) => {
      e.preventDefault();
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
      if (this.isCurrentSceneFinished) return;
      if (this.currentScene.keyDown(e.key)) e.preventDefault();
    });
  }
}

export default Engine;
