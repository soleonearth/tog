import type Vec2 from "./vec2";

/** Canvas drawing operations with game vectors for positions and sizes. */
class RenderingContext {
  readonly #canvasContext: CanvasRenderingContext2D;

  constructor(canvasContext: CanvasRenderingContext2D) {
    this.#canvasContext = canvasContext;
  }

  get fillStyle() {
    return this.#canvasContext.fillStyle;
  }
  set fillStyle(value: CanvasRenderingContext2D["fillStyle"]) {
    this.#canvasContext.fillStyle = value;
  }

  get strokeStyle() {
    return this.#canvasContext.strokeStyle;
  }
  set strokeStyle(value: CanvasRenderingContext2D["strokeStyle"]) {
    this.#canvasContext.strokeStyle = value;
  }

  get globalAlpha() {
    return this.#canvasContext.globalAlpha;
  }
  set globalAlpha(value: number) {
    this.#canvasContext.globalAlpha = value;
  }

  get imageSmoothingEnabled() {
    return this.#canvasContext.imageSmoothingEnabled;
  }
  set imageSmoothingEnabled(value: boolean) {
    this.#canvasContext.imageSmoothingEnabled = value;
  }

  get font() {
    return this.#canvasContext.font;
  }
  set font(value: string) {
    this.#canvasContext.font = value;
  }

  get textAlign() {
    return this.#canvasContext.textAlign;
  }
  set textAlign(value: CanvasTextAlign) {
    this.#canvasContext.textAlign = value;
  }

  get textBaseline() {
    return this.#canvasContext.textBaseline;
  }
  set textBaseline(value: CanvasTextBaseline) {
    this.#canvasContext.textBaseline = value;
  }

  get lineWidth() {
    return this.#canvasContext.lineWidth;
  }
  set lineWidth(value: number) {
    this.#canvasContext.lineWidth = value;
  }

  get lineCap() {
    return this.#canvasContext.lineCap;
  }
  set lineCap(value: CanvasLineCap) {
    this.#canvasContext.lineCap = value;
  }

  get lineJoin() {
    return this.#canvasContext.lineJoin;
  }
  set lineJoin(value: CanvasLineJoin) {
    this.#canvasContext.lineJoin = value;
  }

  save(): void {
    this.#canvasContext.save();
  }

  restore(): void {
    this.#canvasContext.restore();
  }

  resetTransform(): void {
    this.#canvasContext.resetTransform();
  }

  translate(offset: Vec2): void {
    this.#canvasContext.translate(offset.x, offset.y);
  }

  scale(factors: Vec2): void {
    this.#canvasContext.scale(factors.x, factors.y);
  }

  clearRect(position: Vec2, size: Vec2): void {
    this.#canvasContext.clearRect(position.x, position.y, size.x, size.y);
  }

  fillRect(position: Vec2, size: Vec2): void {
    this.#canvasContext.fillRect(position.x, position.y, size.x, size.y);
  }

  strokeRect(position: Vec2, size: Vec2): void {
    this.#canvasContext.strokeRect(position.x, position.y, size.x, size.y);
  }

  beginPath(): void {
    this.#canvasContext.beginPath();
  }

  closePath(): void {
    this.#canvasContext.closePath();
  }

  moveTo(position: Vec2): void {
    this.#canvasContext.moveTo(position.x, position.y);
  }

  lineTo(position: Vec2): void {
    this.#canvasContext.lineTo(position.x, position.y);
  }

  arc(
    center: Vec2,
    radius: number,
    startAngle: number,
    endAngle: number,
    counterclockwise = false,
  ): void {
    this.#canvasContext.arc(
      center.x,
      center.y,
      radius,
      startAngle,
      endAngle,
      counterclockwise,
    );
  }

  fill(): void {
    this.#canvasContext.fill();
  }

  stroke(): void {
    this.#canvasContext.stroke();
  }

  measureText(text: string): TextMetrics {
    return this.#canvasContext.measureText(text);
  }

  fillText(text: string, position: Vec2, maxWidth?: number): void {
    if (maxWidth === undefined) {
      this.#canvasContext.fillText(text, position.x, position.y);
    } else {
      this.#canvasContext.fillText(text, position.x, position.y, maxWidth);
    }
  }

  drawImage(
    image: CanvasImageSource,
    ...rect:
      | [position: Vec2]
      | [position: Vec2, size: Vec2]
      | [
          source: Vec2,
          sourceSize: Vec2,
          destination: Vec2,
          destinationSize: Vec2,
        ]
  ): void {
    if (rect.length === 4) {
      const [source, sourceSize, destination, destinationSize] = rect;
      this.#canvasContext.drawImage(
        image,
        source.x,
        source.y,
        sourceSize.x,
        sourceSize.y,
        destination.x,
        destination.y,
        destinationSize.x,
        destinationSize.y,
      );
      return;
    }

    const [position, size] = rect;
    if (size)
      this.#canvasContext.drawImage(
        image,
        position.x,
        position.y,
        size.x,
        size.y,
      );
    else this.#canvasContext.drawImage(image, position.x, position.y);
  }
}

export default RenderingContext;
