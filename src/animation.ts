export type Keyframe<T> = Readonly<{ time: number; value: T }>;
export type Interpolator<T> = (a: T, b: T, t: number) => T;
export type AnimationMarker = Readonly<{ time: number; name: string }>;
export type ClipOptions = {
  loop?: boolean;
  markers?: readonly AnimationMarker[];
};
export type AnimationClip<T> = Readonly<{
  duration: number;
  loop: boolean;
  markers: readonly AnimationMarker[];
  sample: (time: number) => T;
}>;
export type PlaybackHooks = {
  onMarker?: (name: string) => void;
  onComplete?: () => void;
};
export type PlaybackOptions = PlaybackHooks & { loop?: boolean };

export function defineClip<T>(
  duration: number,
  sample: (time: number) => T,
  { loop = false, markers = [] }: ClipOptions = {},
): AnimationClip<T> {
  if (!Number.isFinite(duration) || duration < 0 || (loop && duration === 0)) {
    throw new Error("Invalid animation duration");
  }

  const sorted = markers.map(({ name, time }) => {
    if (!name || !Number.isFinite(time) || time < 0 || time > duration) {
      throw new Error(`Invalid animation marker "${name}"`);
    }
    return Object.freeze({ name, time });
  });
  sorted.sort((a, b) => a.time - b.time);

  return Object.freeze({
    duration,
    loop,
    markers: Object.freeze(sorted),
    sample,
  });
}

export function keyframeClip<T>(
  keyframes: readonly Keyframe<T>[],
  interpolate: Interpolator<T>,
  options?: ClipOptions,
): AnimationClip<T> {
  if (keyframes.length === 0) {
    throw new Error("Animation requires at least one keyframe");
  }

  const frames = keyframes
    .map((frame) => ({ ...frame }))
    .sort((a, b) => a.time - b.time);
  for (let index = 0; index < frames.length; index++) {
    const { time } = frames[index];
    if (
      !Number.isFinite(time) ||
      time < 0 ||
      (index > 0 && frames[index - 1].time === time)
    ) {
      throw new Error("Invalid keyframe timestamp");
    }
  }

  const last = frames[frames.length - 1];
  return defineClip(
    last.time,
    (time) => {
      if (time <= frames[0].time) return frames[0].value;

      for (let index = 1; index < frames.length; index++) {
        const end = frames[index];
        if (time === end.time) return end.value;
        if (time < end.time) {
          const start = frames[index - 1];
          return interpolate(
            start.value,
            end.value,
            (time - start.time) / (end.time - start.time),
          );
        }
      }
      return last.value;
    },
    options,
  );
}

export class AnimationPlayback<T> {
  readonly #clip: AnimationClip<T>;
  readonly #onMarker: PlaybackHooks["onMarker"];
  readonly #onComplete: PlaybackHooks["onComplete"];
  readonly #loop: boolean;
  #time = 0;
  #started = false;
  #finished = false;
  #cancelled = false;

  paused = false;

  constructor(
    clip: AnimationClip<T>,
    { loop = clip.loop, onMarker, onComplete }: PlaybackOptions = {},
  ) {
    if (loop && clip.duration === 0)
      throw new Error("A looping clip needs a positive duration");
    this.#clip = clip;
    this.#loop = loop;
    this.#onMarker = onMarker;
    this.#onComplete = onComplete;
  }

  get finished() {
    return this.#finished;
  }

  get value() {
    return this.#clip.sample(this.#time);
  }

  /**
   * The first update emits time-zero markers, even when dt is zero.
   */
  update(dt: number): number {
    if (!Number.isFinite(dt) || dt < 0)
      throw new Error("Invalid animation delta");
    if (this.paused || this.#cancelled) return 0;
    if (this.#finished) return dt;

    if (!this.#started) {
      this.#started = true;
      this.#emitMarkers(-1, 0);
      if (this.#cancelled) return 0;
    }

    if (this.#loop) {
      this.#advanceLoop(dt);
      return 0;
    }

    const previous = this.#time;
    const remaining = this.#clip.duration - previous;
    this.#time = Math.min(this.#clip.duration, previous + dt);
    this.#emitMarkers(previous, this.#time);

    if (this.#cancelled || this.#time < this.#clip.duration) return 0;
    this.#finished = true;
    this.#onComplete?.();
    return Math.max(0, dt - remaining);
  }

  /**
   * Seek silently. A loop treats its endpoint as the start of the next cycle.
   */
  seek(time: number): void {
    if (!Number.isFinite(time)) throw new Error("Invalid animation time");
    const duration = this.#clip.duration;
    const clamped = Math.max(0, Math.min(time, duration));
    this.#time = this.#loop ? clamped % duration : clamped;
    this.#started = true;
    this.#finished = !this.#loop && this.#time === duration;
  }

  cancel() {
    this.#cancelled = true;
  }

  #advanceLoop(dt: number): void {
    const { duration, markers } = this.#clip;
    if (!this.#onMarker || markers.length === 0) {
      this.#time = (this.#time + dt) % duration;
      return;
    }

    while (dt >= duration - this.#time) {
      const previous = this.#time;
      dt -= duration - previous;
      this.#time = 0;
      this.#emitMarkers(previous, duration);
      this.#emitMarkers(-1, 0);
      if (this.#cancelled) return;
    }

    const previous = this.#time;
    this.#time += dt;
    this.#emitMarkers(previous, this.#time);
  }

  #emitMarkers(from: number, to: number): void {
    if (!this.#onMarker) return;
    for (const { time, name } of this.#clip.markers) {
      if (this.#cancelled || time > to) break;
      if (time > from) this.#onMarker(name);
    }
  }
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
