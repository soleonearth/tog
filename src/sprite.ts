import { AnimationPlayback } from "./animation";
import Vec2 from "./vec2";
import type RenderingContext from "./renderingContext";
import type { PlaybackHooks, PlaybackOptions } from "./animation";
import type { SpriteClip, SpriteFrame } from "./spriteClips";

class Sprite<Name extends string> {
  readonly image: HTMLImageElement;
  readonly frameSize: Vec2;
  readonly #clips: Readonly<Record<Name, SpriteClip>>;
  #baseName: Name;
  #base: AnimationPlayback<SpriteFrame | null>;
  #oneShot: AnimationPlayback<SpriteFrame | null> | null = null;

  constructor(
    image: HTMLImageElement,
    frameSize: Vec2,
    clips: Readonly<Record<Name, SpriteClip>>,
    initialClip: NoInfer<Name>,
  ) {
    if (
      !Number.isInteger(frameSize.x) ||
      frameSize.x <= 0 ||
      !Number.isInteger(frameSize.y) ||
      frameSize.y <= 0
    ) {
      throw new Error("Invalid sprite frame size");
    }
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    for (const name of Object.keys(clips) as Name[]) {
      const { rows, columns } = clips[name];
      if (columns * frameSize.x > width || rows * frameSize.y > height) {
        throw new Error(`Sprite clip "${name}" extends beyond the atlas`);
      }
    }

    this.image = image;
    this.frameSize = frameSize;
    this.#clips = clips;
    this.#baseName = initialClip;
    this.#base = new AnimationPlayback(this.#getClip(initialClip));
  }

  update(dt: number): void {
    if (this.#oneShot) {
      dt = this.#oneShot.update(dt);
      if (this.#oneShot) return;
    }

    this.#base.update(dt);
  }

  render(ctx: RenderingContext, pos: Vec2, size: Vec2, flip = false): void {
    const frame = (this.#oneShot ?? this.#base).value;
    if (!frame) return;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(pos);
    ctx.scale(new Vec2(flip ? -1 : 1, 1));
    ctx.drawImage(
      this.image,
      new Vec2(frame.column * this.frameSize.x, frame.row * this.frameSize.y),
      this.frameSize,
      size.scale(-0.5),
      size,
    );
    ctx.restore();
  }

  /**
   * Repeating the current name leaves its playhead where it is.
   */
  play(name: Name, options?: PlaybackOptions): void {
    if (name === this.#baseName) return;

    const next = new AnimationPlayback(this.#getClip(name), options);
    this.#base.cancel();
    this.#base = next;
    this.#baseName = name;
  }

  /**
   * A one-shot pauses the base playhead. The completion callback can start another clip.
   */
  playOnce(name: Name, options?: PlaybackHooks): void {
    if (this.#oneShot) return;

    this.#oneShot = new AnimationPlayback(this.#getClip(name), {
      ...options,
      loop: false,
      onComplete: () => {
        this.#oneShot = null;
        options?.onComplete?.();
      },
    });
  }

  #getClip(name: Name): SpriteClip["clip"] {
    if (!Object.hasOwn(this.#clips, name))
      throw new Error(`Unknown sprite clip "${name}"`);
    return this.#clips[name].clip;
  }
}

export default Sprite;
