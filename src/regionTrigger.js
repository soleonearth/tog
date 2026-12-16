/** @import Vec2 from "./vec2.js"; */

class RegionTrigger {
  #inside = false;
  #onEnter;
  #onLeave;

  /**
   * @param {(position: Vec2) => boolean} contains
   * @param {{ onEnter?: () => void; onLeave?: () => void }} [handlers]
   */
  constructor(contains, { onEnter, onLeave } = {}) {
    this.contains = contains;
    this.#onEnter = onEnter;
    this.#onLeave = onLeave;
  }

  /** @param {Vec2} position */
  update(position) {
    const inside = this.contains(position);
    if (inside === this.#inside) return;

    this.#inside = inside;
    if (inside) this.#onEnter?.();
    else this.#onLeave?.();
  }
}

export default RegionTrigger;
