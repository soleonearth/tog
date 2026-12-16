import type { RenderLayer } from "../renderer.js";

const floorBackdrop: RenderLayer = {
  id: "floor-backdrop",
  space: "screen",
  draw({ width, height }, ctx) {
    ctx.fillStyle = "black";
    ctx.fillRect(-width / 2, -height / 2, width, height);
    ctx.fillStyle = "gray";
    ctx.fillRect(-width / 2, 20, width, 10000);
    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(-width / 2, 30, width, 10000);
  },
};

export default floorBackdrop;
