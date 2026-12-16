import { defineClip } from "./animation.js";

/** @import { AnimationClip, ClipOptions } from "./animation.js"; */

/** @typedef {Readonly<{ row: number; column: number }>} SpriteFrame */
/** @typedef {Readonly<{ clip: AnimationClip<SpriteFrame | null>; rows: number; columns: number }>} SpriteClip */
/**
 * @typedef {ClipOptions & { row: number; frameSeconds: number } & (
 *   { frameCount: number; startColumn?: number } | { frames: readonly (number | null)[] }
 * )} SpriteClipDefinition
 */

/**
 * Define a named collection once and share it across sprites. Explicit frame lists
 * allow repeated, reordered, or transparent (null) cells within the row.
 * @template {string} Name
 * @param {Record<Name, SpriteClipDefinition>} definitions
 * @returns {Readonly<Record<Name, SpriteClip>>}
 */
export function defineSpriteClips(definitions) {
  const names = /** @type {Name[]} */ (Object.keys(definitions));
  /** @type {[Name, SpriteClip][]} */
  const entries = names.map((name) => {
    const definition = definitions[name];
    const { row, frameSeconds, loop, markers } = definition;
    if (!Number.isInteger(row) || row < 0 || !Number.isFinite(frameSeconds) || frameSeconds <= 0) {
      throw new Error(`Invalid sprite clip "${name}"`);
    }

    const frames = "frames" in definition
      ? definition.frames
      : consecutiveColumns(name, definition.frameCount, definition.startColumn ?? 0);
    if (frames.length === 0) throw new Error(`Sprite clip "${name}" has no frames`);

    let columns = 0;
    const cells = Array.from(frames, (column) => {
      if (column === null) return null;
      if (!Number.isInteger(column) || column < 0) {
        throw new Error(`Invalid frame in sprite clip "${name}"`);
      }
      columns = Math.max(columns, column + 1);
      return Object.freeze({ row, column });
    });

    const clip = defineClip(frameSeconds * cells.length, (time) => {
      const index = Math.floor(time / frameSeconds + 1e-9);
      return cells[Math.max(0, Math.min(cells.length - 1, index))];
    }, { loop, markers });

    return [name, Object.freeze({ clip, columns, rows: columns > 0 ? row + 1 : 0 })];
  });

  return /** @type {Readonly<Record<Name, SpriteClip>>} */ (Object.freeze(Object.fromEntries(entries)));
}

/**
 * @param {string} name
 * @param {number} count
 * @param {number} start
 * @returns {number[]}
 */
function consecutiveColumns(name, count, start) {
  if (!Number.isInteger(count) || count <= 0 || !Number.isInteger(start) || start < 0) {
    throw new Error(`Invalid frame range in sprite clip "${name}"`);
  }
  return Array.from({ length: count }, (_, index) => start + index);
}
