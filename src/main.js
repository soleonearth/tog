import Engine from "./engine.js";

/** @type {HTMLCanvasElement} */
const canvas = document.getElementById("tog-canvas");

const engine = new Engine(canvas);
engine.start();
