import Scene from "./scene";
import TextPlayback from "./textPlayback";
import { drawTextPage } from "./textLayout";
import Vec2 from "./vec2";
import type RenderingContext from "./renderingContext";
import type Camera from "./camera";
import type { RenderViewport } from "./renderer";
import type { TextPage } from "./textPlayback";

class TextScene extends Scene {
  readonly playback: TextPlayback;
  override readonly layers: Scene["layers"] = [
    {
      id: "narration",
      space: "screen",
      draw: (viewport, ctx) => this.#drawText(viewport, ctx),
    },
  ];

  constructor(texts: readonly TextPage[], onComplete?: () => void) {
    super();
    this.playback = new TextPlayback(texts, 0.1, onComplete);
  }

  override update(dt: number, _camera: Camera): void {
    this.playback.update(dt);
  }

  override onTransitionCancelled(): void {
    this.playback.restoreCompletedPage();
  }

  #drawText(viewport: RenderViewport, ctx: RenderingContext): void {
    const { width, height } = viewport;
    ctx.fillStyle = "black";
    ctx.fillRect(new Vec2(-width / 2, -height / 2), new Vec2(width, height));
    ctx.fillStyle = "white";
    ctx.font = "56px m5x7";
    ctx.textBaseline = "middle";

    drawTextPage(ctx, this.playback, {
      position: new Vec2(0, 0),
      width: width - 40,
      lineHeight: 40,
      center: true,
    });

    if (this.playback.ready && !this.playback.finished) {
      this.showClickIndicator(viewport, ctx);
    }
  }

  override onClick(_pos: Vec2, _left: boolean): void {
    this.playback.advance();
  }

  override keyUp(_key: string): void {}

  override keyDown(key: string): boolean {
    if (key !== " " && key !== "Enter") return false;
    this.playback.advance();
    return true;
  }
}

export default TextScene;
export { wrapText } from "./textLayout";
