import Camera from "./camera.js";
import Renderer from "./renderer.js";
import TextScene from "./textScene.js";
import Vec2 from "./vec2.js";
import Scene001Intro from "./scenes/001-intro.js";

class Engine {
  /** @type {Renderer} */
  renderer;
  /** @type {Camera} */
  camera;
  currentScene;

  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.renderer = new Renderer(canvas);
    this.camera = new Camera();
    // this.currentScene = new TextScene([
    //   "What do you desire?",
    //   "Money and wealth?",
    //   "Honor and pride?",
    //   "Authority and power?",
    //   "Revenge?",
    //   "Or",
    //   "Something that transcends all these?",
    //   "Whatever you desire ...",
    //   "... is here.",
    // ]);
    this.currentScene = new Scene001Intro();

    this.attachEventListeners();
  }

  start() {
    let lastTime;
    const _loop = (t) => {
      const dt = t - lastTime;
      this.loop(dt);
      lastTime = t;
      requestAnimationFrame(_loop);
    };
    lastTime = performance.now();
    requestAnimationFrame(_loop);
  }

  /**
   * @param {number} dt
   */
  loop(dt) {
    this.currentScene.update(dt);
    this.renderer.render(this.currentScene, this.camera);
  }

  attachEventListeners() {
    this.renderer.canvas.addEventListener("click", (e) => {
      // TODO: screen to world space
      this.currentScene.onClick(new Vec2(e.clientX, e.clientY), true);
    });
  }
}

export default Engine;
