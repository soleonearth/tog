import { AnimationPlayback, keyframeClip, lerp } from "./animation.js";

class Tween {
  #initial;
  /** @type {AnimationPlayback<number> | undefined} */
  #playback;

  /** @param {number} initial */
  constructor(initial) {
    if (!Number.isFinite(initial)) throw new Error("Invalid tween value");
    this.#initial = initial;
  }

  get value() {
    return this.#playback?.value ?? this.#initial;
  }

  get finished() {
    return this.#playback?.finished ?? true;
  }

  /**
   * Retarget from the value currently being displayed.
   * @param {number} value
   * @param {number} duration
   * @param {(progress: number) => number} [ease]
   */
  tweenTo(value, duration, ease) {
    if (!Number.isFinite(value)) throw new Error("Invalid tween value");
    const frames = duration === 0
      ? [{ time: 0, value }]
      : [{ time: 0, value: this.value }, { time: duration, value }];
    /** @type {import("./animation.js").Interpolator<number>} */
    const interpolate = ease ? (a, b, t) => lerp(a, b, ease(t)) : lerp;
    this.#playback = new AnimationPlayback(keyframeClip(frames, interpolate));
    this.#playback.update(0);
  }

  /** @param {number} dt */
  update(dt) {
    this.#playback?.update(dt);
  }
}

export default Tween;
