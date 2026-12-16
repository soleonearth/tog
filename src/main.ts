import Engine from "./engine.js";
import createScenes from "./game.js";

const canvas = document.getElementById("tog-canvas");
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Game canvas is missing");
}

const engine = new Engine(canvas, createScenes(), "loading");
engine.start();
