import Engine from "./engine.js";
import createGame from "./game.js";

const canvas = document.getElementById("tog-canvas");
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Game canvas is missing");
}

const { scenes, assets } = createGame();
const engine = new Engine(canvas, scenes, "opening", { assets });
engine.start();
