import Vec2 from "../vec2";
import type { RenderLayer } from "../renderer";

const floorBackdrop: RenderLayer = {
  id: "floor-backdrop",
  space: "screen",
  draw({ width, height }, ctx) {
    ctx.fillStyle = "black";
    ctx.fillRect(new Vec2(-width / 2, -height / 2), new Vec2(width, height));
    ctx.fillStyle = "gray";
    ctx.fillRect(new Vec2(-width / 2, 20), new Vec2(width, 10000));
    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(new Vec2(-width / 2, 30), new Vec2(width, 10000));
  },
};

export default floorBackdrop;
