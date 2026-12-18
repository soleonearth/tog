import { keyframeClip, lerp } from "./animation";
import type { AnimationClip } from "./animation";

type TextPose = { opacity?: number; x?: number; y?: number };
type TextEffect = TextPose & { duration: number };
type TextSpan = {
  text: string;
  start?: number;
  charDelay?: number;
  enter?: TextEffect;
  idle?: TextEffect;
};
export type TextPage =
  string | { id?: string; spans: readonly TextSpan[]; instant?: boolean };

type PreparedEffect = {
  opacity: number;
  x: number;
  y: number;
  curve: AnimationClip<number>;
};
type PreparedSpan = {
  offset: number;
  length: number;
  boundaries: number[];
  start: number;
  charDelay: number;
  end: number;
  enter?: PreparedEffect;
  idle?: PreparedEffect;
};
export type PreparedPage = {
  text: string;
  spans: PreparedSpan[];
  duration: number;
  instant: boolean;
  plain: boolean;
};
type TextSample = { length: number; opacity: number; x: number; y: number };

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const timeEpsilon = 1e-9;

function makeEffect(
  effect: TextEffect | undefined,
  label: string,
  loop: boolean,
): PreparedEffect | undefined {
  if (!effect) return;

  const { duration, opacity = 1, x = 0, y = 0 } = effect;
  if (
    !Number.isFinite(duration) ||
    duration <= 0 ||
    !Number.isFinite(opacity) ||
    opacity < 0 ||
    opacity > 1 ||
    !Number.isFinite(x) ||
    !Number.isFinite(y)
  ) {
    throw new Error(
      `${label} has an invalid ${loop ? "idle" : "enter"} effect`,
    );
  }

  const frames = loop
    ? [
        { time: 0, value: 0 },
        { time: duration / 2, value: 1 },
        { time: duration, value: 0 },
      ]
    : [
        { time: 0, value: 1 },
        { time: duration, value: 0 },
      ];

  return { opacity, x, y, curve: keyframeClip(frames, lerp) };
}

function compilePage(
  page: TextPage,
  defaultDelay: number,
  pageIndex: number,
): PreparedPage {
  const definition =
    typeof page === "string" ? { spans: [{ text: page }] } : page;
  let text = "";
  let previousEnd = 0;
  let duration = 0;

  const spans = definition.spans.map((span, spanIndex) => {
    const { start = previousEnd, charDelay = defaultDelay } = span;
    const label = `Text page ${definition.id ?? pageIndex + 1}, span ${spanIndex + 1}`;
    if (
      !Number.isFinite(start) ||
      start < 0 ||
      !Number.isFinite(charDelay) ||
      charDelay < 0
    ) {
      throw new Error(`${label} has invalid reveal timing`);
    }

    const boundaries = [0];
    for (const { index, segment } of segmenter.segment(span.text)) {
      boundaries.push(index + segment.length);
    }

    const enter = makeEffect(span.enter, label, false);
    const idle = makeEffect(span.idle, label, true);
    const end =
      start +
      Math.max(charDelay * (boundaries.length - 1), enter?.curve.duration ?? 0);
    const offset = text.length;
    text += span.text;
    previousEnd = end;
    duration = Math.max(duration, end);

    return {
      offset,
      length: span.text.length,
      boundaries,
      start,
      charDelay,
      end,
      enter,
      idle,
    };
  });

  return {
    text,
    spans,
    duration,
    instant: definition.instant ?? false,
    plain: typeof page === "string",
  };
}

class TextPlayback {
  readonly #pages: PreparedPage[];
  #index = 0;
  #time = 0;
  #skipped = false;
  readonly #onComplete?: () => void;
  #completionNotified = false;

  constructor(
    pages: readonly TextPage[],
    defaultDelay: number,
    onComplete?: () => void,
  ) {
    this.#pages = pages.map((page, index) =>
      compilePage(page, defaultDelay, index),
    );
    this.#onComplete = onComplete;
  }

  get index() {
    return this.#index;
  }

  get page(): PreparedPage | undefined {
    return this.#pages[this.#index];
  }

  get finished() {
    return this.#index >= this.#pages.length;
  }

  get ready() {
    const page = this.page;
    return (
      !page ||
      page.instant ||
      this.#skipped ||
      this.#time + timeEpsilon >= page.duration
    );
  }

  update(dt: number): void {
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

  restoreCompletedPage(): void {
    if (!this.finished || this.#pages.length === 0) return;

    this.#index = this.#pages.length - 1;
    this.#skipped = true;
    this.#completionNotified = false;
  }

  #complete() {
    if (this.#completionNotified) return;
    this.#completionNotified = true;
    this.#onComplete?.();
  }

  sample(span: PreparedSpan): TextSample {
    const settled = this.#skipped || this.page?.instant;
    if (settled) return { length: span.length, opacity: 1, x: 0, y: 0 };

    if (this.#time + timeEpsilon < span.start)
      return { length: 0, opacity: 1, x: 0, y: 0 };
    const elapsed = Math.max(0, this.#time - span.start);

    const count = span.boundaries.length - 1;
    // Allow rounding at frame boundaries when accumulating fractional seconds.
    const revealed =
      span.charDelay === 0
        ? count
        : Math.min(count, Math.floor(elapsed / span.charDelay + timeEpsilon));
    const length = span.boundaries[revealed];

    const idleTime = this.#time - span.end;
    const effect = idleTime >= 0 ? span.idle : span.enter;
    const time =
      idleTime >= 0 && effect ? idleTime % effect.curve.duration : elapsed;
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
