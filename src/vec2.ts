class Vec2 {
  x: number;
  y: number;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  add(b: Vec2): Vec2 {
    return new Vec2(this.x + b.x, this.y + b.y);
  }

  sub(b: Vec2): Vec2 {
    return new Vec2(this.x - b.x, this.y - b.y);
  }

  scale(factor: number): Vec2 {
    return new Vec2(this.x * factor, this.y * factor);
  }

  mag(): number {
    return Math.hypot(this.x, this.y);
  }

  copy(): Vec2 {
    return new Vec2(this.x, this.y);
  }

  static lerp(a: Vec2, b: Vec2, t: number) {
    return new Vec2(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
  }
}

export default Vec2;
