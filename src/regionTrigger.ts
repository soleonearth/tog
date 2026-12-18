import type Vec2 from "./vec2";

type RegionHandlers = {
  onEnter?: () => void;
  onLeave?: () => void;
};

class RegionTrigger {
  readonly contains: (position: Vec2) => boolean;
  #inside = false;
  readonly #onEnter?: () => void;
  readonly #onLeave?: () => void;

  constructor(
    contains: (position: Vec2) => boolean,
    { onEnter, onLeave }: RegionHandlers = {},
  ) {
    this.contains = contains;
    this.#onEnter = onEnter;
    this.#onLeave = onLeave;
  }

  update(position: Vec2): void {
    const inside = this.contains(position);
    if (inside === this.#inside) return;

    this.#inside = inside;
    if (inside) this.#onEnter?.();
    else this.#onLeave?.();
  }
}

export default RegionTrigger;
