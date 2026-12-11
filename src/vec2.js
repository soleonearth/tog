class Vec2 {
  /** @type {number} */
  x;
  /** @type {number} */
  y;

  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x, y) {
    this.x = x;
    this.y = y;
  }

  /**
   * @param {Vec2} b
   * @returns {Vec2}
   */
  add(b) {
    return new Vec2(this.x + b.x, this.y + b.y);
  }

  /**
   * @param {Vec2} b
   * @returns {Vec2}
   */
  sub(b) {
    return new Vec2(this.x - b.x, this.y - b.y);
  }

  /**
   * @param {number} factor
   * @returns {Vec2}
   */
  scale(factor) {
    return new Vec2(this.x * factor, this.y * factor);
  }

  /**
   * @returns {number}
   */
  mag() {
    return Math.hypot(this.x, this.y);
  }

  /**
   * @returns {Vec2}
   */
  copy() {
    return new Vec2(this.x, this.y);
  }
}

export default Vec2;
