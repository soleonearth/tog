import Camera from "./camera.js";
import Renderer from "./renderer.js";
import TextScene from "./textScene.js";
import Vec2 from "./vec2.js";
import Loader from "./assets/loader.js";
import ImageAsset from "./assets/image.js";

/** @import Scene from "./scene.js"; */

class Engine {
  /** @type {Renderer} */
  renderer;
  /** @type {Camera} */
  camera;
  /** @type {Scene[]} */
  scenes = [];
  currentSceneIdx = 0;
  isCurrentSceneFinished = false;

  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.renderer = new Renderer(canvas);
    this.camera = new Camera();
    const loader = new Loader({
      playerSprite: new ImageAsset("assets/sprites/player.png"),
    });
    loader.load().then((assets) => {
      this.assets = assets;
    });
    this.scenes = [
      loader,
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
    ];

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
      if (this.scenes[this.currentSceneIdx].update(dt)) {
        this.isCurrentSceneFinished = true;
      }
    }
    this.renderer.render(this.scenes[this.currentSceneIdx], this.camera);
  }

  attachEventListeners() {
    this.renderer.canvas.addEventListener("click", (e) => {
      if (this.isCurrentSceneFinished) {
        if (this.currentSceneIdx < this.scenes.length - 1) {
          this.currentSceneIdx++;
          this.isCurrentSceneFinished = false;
        }
        return;
      }
      // TODO: screen to world space
      this.scenes[this.currentSceneIdx].onClick(
        new Vec2(e.clientX, e.clientY),
        true,
      );
    });
  }
}

export default Engine;
