/**
 * @template T
 * @typedef {{ time: number, value: T }} AnimationKeyframe
 */

/**
 * @template T
 * @callback Interpolator
 * @param {T} a starting value
 * @param {T} b ending value
 * @param {number} t progress (0..1)
 * @returns {T} interpolated value
 */

/** @template T */
class KeyframedAnimation {
  /** @type {AnimationKeyframe<T>[]} */
  #keyframes;

  /** @type {Interpolator<T>} */
  #interpolate;

  /** @type {number} */
  #elapsedTime = 0;

  /** @type {number} */
  #duration;

  loop;

  paused = false;

  speed = 1;

  /**
   * @param {AnimationKeyframe<T>[]} keyframes
   * @param {Interpolator<T>} interpolate
   * @param {boolean} [loop]
   */
  constructor(keyframes, interpolate, loop = false) {
    if (keyframes.length === 0) {
      throw new Error("Animation requires at least one keyframe");
    }

    this.#keyframes = keyframes
      .map((frame) => ({ ...frame }))
      .sort((a, b) => a.time - b.time);

    for (let i = 0; i < this.#keyframes.length; i++) {
      const time = this.#keyframes[i].time;

      if (
        !Number.isFinite(time) ||
        time < 0 ||
        (i > 0 && time === this.#keyframes[i - 1].time)
      ) {
        throw new Error("Invalid keyframe timestamp");
      }
    }

    this.#interpolate = interpolate;
    this.#duration = this.#keyframes[this.#keyframes.length - 1].time;
    this.loop = loop;
  }

  /** @returns {number} */
  get duration() {
    return this.#duration;
  }

  /** @returns {number} */
  get elapsedTime() {
    return this.#elapsedTime;
  }

  /** @returns {number} */
  get progress() {
    return this.duration === 0 ? 1 : this.elapsedTime / this.duration;
  }

  /** @returns {boolean} */
  get finished() {
    return !this.loop && this.elapsedTime >= this.duration;
  }

  /** @param {number} dt */
  update(dt) {
    if (this.paused || this.finished) return;

    const time = this.elapsedTime + dt * this.speed;

    if (this.loop && this.duration > 0) {
      this.#elapsedTime = time % this.duration;
    } else {
      this.#elapsedTime = Math.min(time, this.duration);
    }
  }

  /**
   * @param {number} time
   * @returns {T}
   */
  sample(time) {
    const frames = this.#keyframes;

    if (time <= frames[0].time) {
      return frames[0].value;
    }

    for (let i = 1; i < frames.length; i++) {
      const a = frames[i - 1];
      const b = frames[i];

      if (time === b.time) {
        return b.value;
      }

      if (time < b.time) {
        const t = (time - a.time) / (b.time - a.time);

        return this.#interpolate(a.value, b.value, t);
      }
    }

    return frames[frames.length - 1].value;
  }

  /** @returns {T} */
  getValue() {
    return this.sample(this.elapsedTime);
  }

  /** @param {number} time */
  seek(time) {
    this.#elapsedTime = Math.max(0, Math.min(time, this.duration));
  }

  reset() {
    this.#elapsedTime = 0;
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
  }

  restart() {
    this.reset();
    this.resume();
  }
}

/**
 * @param {number} a
 * @param {number} b
 * @param {number} t
 * @returns {number}
 */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export default KeyframedAnimation;
