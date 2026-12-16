import Scene from "./scene.js";
import TextPlayback from "./textPlayback.js";
import { drawTextPage } from "./textLayout.js";
import type Camera from "./camera.js";
import type { RenderViewport } from "./renderer.js";
import type { TextPage } from "./textPlayback.js";
import type Vec2 from "./vec2.js";

type Portrait = { image: HTMLImageElement; start: Vec2; size: Vec2 };
type Character<Speaker extends string> = { name: Speaker; sprite: Portrait };
type Dialogue<Speaker extends string> = { character: Speaker; text: TextPage; isLeft: boolean };

class NPCDialogScene<Speaker extends string> extends Scene {
  readonly playback: TextPlayback;
  override readonly layers: Scene["layers"] = [
    { id: "dialogue", space: "screen", draw: (viewport, ctx) => this.#drawDialogue(viewport, ctx) },
  ];

  readonly characterSprites: ReadonlyMap<Speaker, Portrait>;
  readonly dialogs: readonly Dialogue<Speaker>[];

  constructor(
    characters: readonly Character<Speaker>[],
    dialogs: readonly Dialogue<NoInfer<Speaker>>[],
    onComplete?: () => void,
  ) {
    super();
    this.characterSprites = new Map(characters.map(({ name, sprite }) => [name, sprite]));
    this.dialogs = dialogs;
    this.playback = new TextPlayback(dialogs.map((dialog) => dialog.text), 0.05, onComplete);
  }

  override update(dt: number, _camera: Camera): void {
    this.playback.update(dt);
  }

  override onTransitionCancelled(): void {
    this.playback.restoreCompletedPage();
  }

  #drawDialogue(viewport: RenderViewport, ctx: CanvasRenderingContext2D): void {
    const { width, height } = viewport;
    ctx.fillStyle = "black";
    ctx.fillRect(-width / 2, -height / 2, width, height);
    if (this.playback.finished) return;

    const characterWidth = 200;
    const dialog = this.dialogs[this.playback.index];
    const char = this.characterSprites.get(dialog.character);
    if (!char) throw new Error(`Unknown dialogue speaker "${dialog.character}"`);

    ctx.save();
    const characterHeight = char.size.y * (characterWidth / char.size.x);
    ctx.imageSmoothingEnabled = false;

    ctx.scale(dialog.isLeft ? 1 : -1, 1);
    ctx.drawImage(
      char.image,
      char.start.x,
      char.start.y,
      char.size.x,
      char.size.y,
      -width / 2 + 40,
      60 - characterHeight,
      characterWidth,
      characterHeight,
    );

    ctx.restore();

    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(-width / 2, 0, width, height / 2);
    ctx.fillStyle = "gray";
    ctx.fillRect(-width / 2, -5, width, 10);

    ctx.fillStyle = "white";
    ctx.font = "56px m5x7";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(dialog.character + ":", 40 - width / 2, 40);
    ctx.font = "40px m5x7";

    ctx.fillStyle = "#bababa";
    drawTextPage(ctx, this.playback, {
      x: 60 - width / 2,
      y: 120,
      width: width - 120,
      lineHeight: 32,
    });

    if (this.playback.ready) {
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

export default NPCDialogScene;
