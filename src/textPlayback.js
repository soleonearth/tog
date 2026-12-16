import { keyframeClip, lerp } from "./animation.js";

/** @import { AnimationClip } from "./animation.js"; */

/** @typedef {{ opacity?: number; x?: number; y?: number }} TextPose */
/** @typedef {TextPose & { duration: number }} TextEffect */
/**
 * @typedef {{
 *   text: string;
 *   start?: number;
 *   charDelay?: number;
 *   enter?: TextEffect;
 *   idle?: TextEffect;
 * }} TextSpan
 */
/** @typedef {string | { id?: string; spans: TextSpan[]; instant?: boolean }} TextPage */

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const timeEpsilon = 1e-9;

/**
 * @param {TextEffect | undefined} effect
 * @param {string} label
 * @param {boolean} loop
 * @returns {{ opacity: number; x: number; y: number; curve: AnimationClip<number> } | undefined}
 */
function makeEffect(effect, label, loop) {
  if (!effect) return;

  const { duration, opacity = 1, x = 0, y = 0 } = effect;
  if (
    !Number.isFinite(duration) || duration <= 0 ||
    !Number.isFinite(opacity) || opacity < 0 || opacity > 1 ||
    !Number.isFinite(x) || !Number.isFinite(y)
  ) {
    throw new Error(`${label} has an invalid ${loop ? "idle" : "enter"} effect`);
  }

  const frames = loop
    ? [
        { time: 0, value: 0 },
        { time: duration / 2, value: 1 },
        { time: duration, value: 0 },
      ]
    : [{ time: 0, value: 1 }, { time: duration, value: 0 }];

  return { opacity, x, y, curve: keyframeClip(frames, lerp) };
}

/**
 * @typedef {{
 *   offset: number;
 *   length: number;
 *   boundaries: number[];
 *   start: number;
 *   charDelay: number;
 *   end: number;
 *   enter: ReturnType<typeof makeEffect>;
 *   idle: ReturnType<typeof makeEffect>;
 * }} PreparedSpan
 */
/** @typedef {{ text: string; spans: PreparedSpan[]; duration: number; instant: boolean; plain: boolean }} PreparedPage */

/**
 * @param {TextPage} page
 * @param {number} defaultDelay
 * @param {number} pageIndex
 * @returns {PreparedPage}
 */
function compilePage(page, defaultDelay, pageIndex) {
  const definition = typeof page === "string" ? { spans: [{ text: page }] } : page;
  let text = "";
  let previousEnd = 0;
  let duration = 0;

  const spans = definition.spans.map((span, spanIndex) => {
    const { start = previousEnd, charDelay = defaultDelay } = span;
    const label = `Text page ${definition.id ?? pageIndex + 1}, span ${spanIndex + 1}`;
    if (!Number.isFinite(start) || start < 0 || !Number.isFinite(charDelay) || charDelay < 0) {
      throw new Error(`${label} has invalid reveal timing`);
    }

    const boundaries = [0];
    for (const { index, segment } of segmenter.segment(span.text)) {
      boundaries.push(index + segment.length);
    }

    const enter = makeEffect(span.enter, label, false);
    const idle = makeEffect(span.idle, label, true);
    const end = start + Math.max(
      charDelay * (boundaries.length - 1),
      enter?.curve.duration ?? 0,
    );
    const offset = text.length;
    text += span.text;
    previousEnd = end;
    duration = Math.max(duration, end);

    return { offset, length: span.text.length, boundaries, start, charDelay, end, enter, idle };
  });

  return { text, spans, duration, instant: definition.instant ?? false, plain: typeof page === "string" };
}

class TextPlayback {
  /** @type {PreparedPage[]} */
  #pages;
  #index = 0;
  #time = 0;
  #skipped = false;
  /** @type {(() => void) | undefined} */
  #onComplete;

  /**
   * @param {TextPage[]} pages
   * @param {number} defaultDelay
   * @param {() => void} [onComplete]
   */
  constructor(pages, defaultDelay, onComplete) {
    this.#pages = pages.map((page, index) => compilePage(page, defaultDelay, index));
    this.#onComplete = onComplete;
  }

  get index() {
    return this.#index;
  }

  /** @returns {PreparedPage | undefined} */
  get page() {
    return this.#pages[this.#index];
  }

  get finished() {
    return this.#index >= this.#pages.length;
  }

  get ready() {
    const page = this.page;
    return !page || page.instant || this.#skipped || this.#time + timeEpsilon >= page.duration;
  }

  /** @param {number} dt */
  update(dt) {
    if (this.finished) this.#complete();
    else if (Number.isFinite(dt) && dt > 0) this.#time += dt;
  }

  advance() {
    if (this.finished) return;
    if (!this.ready) {
      this.#skipped = true;
      return;
    }

    this.#index++;
    this.#time = 0;
    this.#skipped = false;
    if (this.finished) this.#complete();
  }

  #complete() {
    const onComplete = this.#onComplete;
    this.#onComplete = undefined;
    onComplete?.();
  }

  /**
   * @param {PreparedSpan} span
   * @returns {{ length: number; opacity: number; x: number; y: number }}
   */
  sample(span) {
    const settled = this.#skipped || this.page?.instant;
    if (settled) return { length: span.length, opacity: 1, x: 0, y: 0 };

    if (this.#time + timeEpsilon < span.start) return { length: 0, opacity: 1, x: 0, y: 0 };
    const elapsed = Math.max(0, this.#time - span.start);

    const count = span.boundaries.length - 1;
    // Allow rounding at frame boundaries when accumulating fractional seconds.
    const revealed = span.charDelay === 0
      ? count
      : Math.min(count, Math.floor(elapsed / span.charDelay + timeEpsilon));
    const length = span.boundaries[revealed];

    const idleTime = this.#time - span.end;
    const effect = idleTime >= 0 ? span.idle : span.enter;
    const time = idleTime >= 0 && effect ? idleTime % effect.curve.duration : elapsed;
    const amount = effect?.curve.sample(time) ?? 0;

    return {
      length,
      opacity: lerp(1, effect?.opacity ?? 1, amount),
      x: (effect?.x ?? 0) * amount,
      y: (effect?.y ?? 0) * amount,
    };
  }
}

export default TextPlayback;
