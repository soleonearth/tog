import Engine from "./engine.js";
import createScenes from "./game.js";

const canvas = /** @type {HTMLCanvasElement} */ (
  document.getElementById("tog-canvas")
);

const engine = new Engine(canvas, createScenes(), "loading");
engine.start();
