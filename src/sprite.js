import { AnimationPlayback } from "./animation.js";

/** @import Vec2 from "./vec2.js"; */
/** @import { PlaybackHooks, PlaybackOptions } from "./animation.js"; */
/** @import { SpriteClip, SpriteFrame } from "./spriteClips.js"; */

/** @template {string} Name */
class Sprite {
  /** @type {Readonly<Record<Name, SpriteClip>>} */
  #clips;
  /** @type {Name} */
  #baseName;
  /** @type {AnimationPlayback<SpriteFrame | null>} */
  #base;
  /** @type {AnimationPlayback<SpriteFrame | null> | null} */
  #oneShot = null;

  /**
   * @param {HTMLImageElement} image
   * @param {Vec2} frameSize
   * @param {Readonly<Record<Name, SpriteClip>>} clips
   * @param {NoInfer<Name>} initialClip
   */
  constructor(image, frameSize, clips, initialClip) {
    if (!Number.isInteger(frameSize.x) || frameSize.x <= 0 || !Number.isInteger(frameSize.y) || frameSize.y <= 0) {
      throw new Error("Invalid sprite frame size");
    }
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    for (const name of /** @type {Name[]} */ (Object.keys(clips))) {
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

  /** @param {number} dt */
  update(dt) {
    if (this.#oneShot) {
      dt = this.#oneShot.update(dt);
      if (this.#oneShot) return;
    }

    this.#base.update(dt);
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Vec2} pos
   * @param {Vec2} size
   * @param {boolean} [flip]
   */
  render(ctx, pos, size, flip = false) {
    const frame = (this.#oneShot ?? this.#base).value;
    if (!frame) return;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(pos.x, pos.y);
    ctx.scale(flip ? -1 : 1, 1);
    ctx.drawImage(
      this.image,
      frame.column * this.frameSize.x,
      frame.row * this.frameSize.y,
      this.frameSize.x,
      this.frameSize.y,
      -size.x / 2,
      -size.y / 2,
      size.x,
      size.y,
    );
    ctx.restore();
  }

  /**
   * Repeating the current name leaves its playhead where it is.
   * @param {Name} name
   * @param {PlaybackOptions} [options]
   */
  play(name, options) {
    if (name === this.#baseName) return;

    const next = new AnimationPlayback(this.#getClip(name), options);
    this.#base.cancel();
    this.#base = next;
    this.#baseName = name;
  }

  /**
   * A one-shot pauses the base playhead. The completion callback can start another clip.
   * @param {Name} name
   * @param {PlaybackHooks} [options]
   */
  playOnce(name, options) {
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

  /**
   * @param {Name} name
   * @returns {SpriteClip["clip"]}
   */
  #getClip(name) {
    if (!Object.hasOwn(this.#clips, name)) throw new Error(`Unknown sprite clip "${name}"`);
    return this.#clips[name].clip;
  }
}

export default Sprite;
