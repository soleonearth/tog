import Scene from "./scene";
import TextPlayback from "./textPlayback";
import { drawTextPage } from "./textLayout";
import Vec2 from "./vec2";
import type RenderingContext from "./renderingContext";
import type Camera from "./camera";
import type { RenderViewport } from "./renderer";
import type { TextPage } from "./textPlayback";

type Portrait = { image: HTMLImageElement; start: Vec2; size: Vec2 };
type Character<Speaker extends string> = { name: Speaker; sprite: Portrait };
type Dialogue<Speaker extends string> = {
  character: Speaker;
  text: TextPage;
  isLeft: boolean;
};

class NPCDialogScene<Speaker extends string> extends Scene {
  readonly playback: TextPlayback;
  override readonly layers: Scene["layers"] = [
    {
      id: "dialogue",
      space: "screen",
      draw: (viewport, ctx) => this.#drawDialogue(viewport, ctx),
    },
  ];

  readonly characterSprites: ReadonlyMap<Speaker, Portrait>;
  readonly dialogs: readonly Dialogue<Speaker>[];

  constructor(
    characters: readonly Character<Speaker>[],
    dialogs: readonly Dialogue<NoInfer<Speaker>>[],
    onComplete?: () => void,
  ) {
    super();
    this.characterSprites = new Map(
      characters.map(({ name, sprite }) => [name, sprite]),
    );
    this.dialogs = dialogs;
    this.playback = new TextPlayback(
      dialogs.map((dialog) => dialog.text),
      0.05,
      onComplete,
    );
  }

  override update(dt: number, _camera: Camera): void {
    this.playback.update(dt);
  }

  override onTransitionCancelled(): void {
    this.playback.restoreCompletedPage();
  }

  #drawDialogue(viewport: RenderViewport, ctx: RenderingContext): void {
    const { width, height } = viewport;
    ctx.fillStyle = "black";
    ctx.fillRect(new Vec2(-width / 2, -height / 2), new Vec2(width, height));
    if (this.playback.finished) return;

    const characterWidth = 200;
    const dialog = this.dialogs[this.playback.index];
    const char = this.characterSprites.get(dialog.character);
    if (!char)
      throw new Error(`Unknown dialogue speaker "${dialog.character}"`);

    ctx.save();
    const characterHeight = char.size.y * (characterWidth / char.size.x);
    ctx.imageSmoothingEnabled = false;

    ctx.scale(new Vec2(dialog.isLeft ? 1 : -1, 1));
    ctx.drawImage(
      char.image,
      char.start,
      char.size,
      new Vec2(-width / 2 + 40, 60 - characterHeight),
      new Vec2(characterWidth, characterHeight),
    );

    ctx.restore();

    ctx.fillStyle = "#1e1e1e";
    ctx.fillRect(new Vec2(-width / 2, 0), new Vec2(width, height / 2));
    ctx.fillStyle = "gray";
    ctx.fillRect(new Vec2(-width / 2, -5), new Vec2(width, 10));

    ctx.fillStyle = "white";
    ctx.font = "56px m5x7";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(
      dialog.character + ":",
      new Vec2(40 - width / 2, 40),
      width - 80,
    );
    ctx.font = "40px m5x7";

    ctx.fillStyle = "#bababa";
    drawTextPage(ctx, this.playback, {
      position: new Vec2(60 - width / 2, 120),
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
