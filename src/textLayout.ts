import type TextPlayback from "./textPlayback.js";
import type { PreparedPage } from "./textPlayback.js";

type TextRun = { index: number; text: string; offset: number; x: number };
type TextLayout = { font: string; width: number; lines: { runs: TextRun[]; width: number }[] };
type TextDrawOptions = { x: number; y: number; width: number; lineHeight: number; center?: boolean };

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines = [];
  let offset = 0;

  for (const paragraph of text.split("\n")) {
    let start = 0;
    let end = 0;

    for (const word of paragraph.matchAll(/\S+/gu)) {
      const nextEnd = word.index + word[0].length;
      if (end > start && ctx.measureText(paragraph.slice(start, nextEnd)).width > maxWidth) {
        lines.push({ text: paragraph.slice(start, end), offset: offset + start });
        start = word.index;
      } else if (end === 0) {
        start = word.index;
      }
      end = nextEnd;
    }

    lines.push({ text: paragraph.slice(start, end), offset: offset + start });
    offset += paragraph.length + 1;
    lines.push({ text: "", offset });
  }

  return lines;
}

export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines = [];

  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    lines.push(line, "");
  }

  return lines;
}

function layoutPage(ctx: CanvasRenderingContext2D, page: PreparedPage, maxWidth: number): TextLayout["lines"] {
  return wrapLines(ctx, page.text, maxWidth).map((line) => {
    const end = line.offset + line.text.length;
    const runs = page.spans.flatMap((span, index) => {
      const from = Math.max(line.offset, span.offset);
      const to = Math.min(end, span.offset + span.length);
      if (from >= to) return [];

      const start = from - line.offset;
      return [{
        index,
        text: line.text.slice(start, to - line.offset),
        offset: from - span.offset,
        x: ctx.measureText(line.text.slice(0, start)).width,
      }];
    });

    return { runs, width: ctx.measureText(line.text).width };
  });
}

const layouts = new WeakMap<PreparedPage, TextLayout>();

export function drawTextPage(
  ctx: CanvasRenderingContext2D,
  playback: TextPlayback,
  { x, y, width, lineHeight, center = false }: TextDrawOptions,
): void {
  const page = playback.page;
  if (!page) return;

  if (page.plain) {
    const { length } = playback.sample(page.spans[0]);
    const lines = wrapText(ctx, page.text.slice(0, length), width);
    const startY = center ? y - (lines.length - 1) * lineHeight / 2 : y;

    ctx.save();
    ctx.textAlign = center ? "center" : "left";
    lines.forEach((line, index) => ctx.fillText(line, x, startY + index * lineHeight));
    ctx.restore();
    return;
  }

  let layout = layouts.get(page);
  if (!layout || layout.width !== width || layout.font !== ctx.font) {
    layout = { font: ctx.font, width, lines: layoutPage(ctx, page, width) };
    layouts.set(page, layout);
  }

  const samples = page.spans.map((span) => playback.sample(span));
  const startY = center ? y - (layout.lines.length - 1) * lineHeight / 2 : y;
  const alpha = ctx.globalAlpha;

  ctx.save();
  ctx.textAlign = "left";
  layout.lines.forEach((line, index) => {
    const startX = center ? x - line.width / 2 : x;
    const lineY = startY + index * lineHeight;
    for (const run of line.runs) {
      const state = samples[run.index];
      const length = state.length - run.offset;
      if (length <= 0 || state.opacity === 0) continue;

      ctx.globalAlpha = alpha * state.opacity;
      ctx.fillText(run.text.slice(0, length), startX + run.x + state.x, lineY + state.y);
    }
  });
  ctx.restore();
}
