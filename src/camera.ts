import Vec2 from "./vec2.js";

class Camera {
  position = new Vec2(0, 0);

  followSpeed = 2;

  updateTarget(target: Vec2, dt: number): void {
    const alpha = 1 - Math.exp(-this.followSpeed * dt);
    const diff = target.sub(this.position);

    if (diff.mag() < 0.01) {
      this.position = new Vec2(target.x, target.y);
      return;
    }

    this.position = this.position.add(diff.scale(alpha));
  }
}

export default Camera;
