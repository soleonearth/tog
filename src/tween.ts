import { AnimationPlayback, keyframeClip, lerp } from "./animation";
import type { Interpolator } from "./animation";

class Tween {
  readonly #initial: number;
  #playback?: AnimationPlayback<number>;

  constructor(initial: number) {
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
   */
  tweenTo(
    value: number,
    duration: number,
    ease?: (progress: number) => number,
  ): void {
    if (!Number.isFinite(value)) throw new Error("Invalid tween value");
    const frames =
      duration === 0
        ? [{ time: 0, value }]
        : [
            { time: 0, value: this.value },
            { time: duration, value },
          ];
    const interpolate: Interpolator<number> = ease
      ? (a, b, t) => lerp(a, b, ease(t))
      : lerp;
    this.#playback = new AnimationPlayback(keyframeClip(frames, interpolate));
    this.#playback.update(0);
  }

  update(dt: number): void {
    this.#playback?.update(dt);
  }
}

export default Tween;
