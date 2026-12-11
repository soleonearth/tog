import Vec2 from "./vec2.js";

class Camera {
  /** @type {Vec2} */
  position;
  /** @type {Vec2} */
  velocity;

  acceleration = 0.08;
  friction = 0.85;
  maxSpeed = 20;

  constructor() {
    this.position = new Vec2(0, 0);
    this.velocity = new Vec2(0, 0);
  }

  /**
   * @param {Vec2} target
   * @param {number} dt
   */
  updateTarget(target, dt) {
    const diff = target.sub(this.position);

    this.velocity = this.velocity.add(diff.scale(this.acceleration * dt));

    const speed = this.velocity.mag();

    if (speed > this.maxSpeed) {
      this.velocity = this.velocity.scale(this.maxSpeed / speed);
    }

    this.position = this.position.add(this.velocity.scale(dt));
  }
}

export default Camera;
