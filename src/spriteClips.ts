import { defineClip } from "./animation";
import type { AnimationClip, ClipOptions } from "./animation";

export type SpriteFrame = Readonly<{ row: number; column: number }>;
export type SpriteClip = Readonly<{
  clip: AnimationClip<SpriteFrame | null>;
  rows: number;
  columns: number;
}>;
export type SpriteClipDefinition = ClipOptions & {
  row: number;
  frameSeconds: number;
} & (
    | { frameCount: number; startColumn?: number }
    | { frames: readonly (number | null)[] }
  );

/** Share named clips across sprites. Use null for an explicitly transparent frame. */
export function defineSpriteClips<Name extends string>(
  definitions: Record<Name, SpriteClipDefinition>,
): Readonly<Record<Name, SpriteClip>> {
  const names = Object.keys(definitions) as Name[];
  const entries = names.map<[Name, SpriteClip]>((name) => {
    const definition = definitions[name];
    const { row, frameSeconds, loop, markers } = definition;
    if (
      !Number.isInteger(row) ||
      row < 0 ||
      !Number.isFinite(frameSeconds) ||
      frameSeconds <= 0
    ) {
      throw new Error(`Invalid sprite clip "${name}"`);
    }

    const frames =
      "frames" in definition
        ? definition.frames
        : consecutiveColumns(
            name,
            definition.frameCount,
            definition.startColumn ?? 0,
          );
    if (frames.length === 0)
      throw new Error(`Sprite clip "${name}" has no frames`);

    let columns = 0;
    const cells = Array.from(frames, (column) => {
      if (column === null) return null;
      if (!Number.isInteger(column) || column < 0) {
        throw new Error(`Invalid frame in sprite clip "${name}"`);
      }
      columns = Math.max(columns, column + 1);
      return Object.freeze({ row, column });
    });

    const clip = defineClip(
      frameSeconds * cells.length,
      (time) => {
        const index = Math.floor(time / frameSeconds + 1e-9);
        return cells[Math.max(0, Math.min(cells.length - 1, index))];
      },
      { loop, markers },
    );

    return [
      name,
      Object.freeze({ clip, columns, rows: columns > 0 ? row + 1 : 0 }),
    ];
  });

  return Object.freeze(Object.fromEntries(entries)) as Readonly<
    Record<Name, SpriteClip>
  >;
}

function consecutiveColumns(
  name: string,
  count: number,
  start: number,
): number[] {
  if (
    !Number.isInteger(count) ||
    count <= 0 ||
    !Number.isInteger(start) ||
    start < 0
  ) {
    throw new Error(`Invalid frame range in sprite clip "${name}"`);
  }
  return Array.from({ length: count }, (_, index) => start + index);
}
