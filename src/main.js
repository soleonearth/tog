import Engine from "./engine.js";

const canvas = /** @type {HTMLCanvasElement} */ (
  document.getElementById("tog-canvas")
);

const engine = new Engine(canvas);
engine.start();
