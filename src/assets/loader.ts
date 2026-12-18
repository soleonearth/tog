import Scene from "../scene";
import Vec2 from "../vec2";
import { AssetLoadError } from "./store";
import type RenderingContext from "../renderingContext";
import type { RenderViewport } from "../renderer";
import type { AssetLoadProgress, ReportAssetProgress } from "./store";

type StartLoad = (
  report: ReportAssetProgress,
  signal: AbortSignal,
) => Promise<void>;
type LoadStatus = "loading" | "complete" | "failed" | "cancelled";

const retryButtonY = 56;
const backButtonY = 108;
const buttonHeight = 40;

class LoadingScene extends Scene {
  override readonly layers: Scene["layers"] = [
    {
      id: "loading",
      space: "screen",
      draw: (viewport, ctx) => this.#draw(viewport, ctx),
    },
  ];

  readonly #progress = new Map<string, AssetLoadProgress>();
  readonly #heldRetryKeys = new Set<string>();
  #status: LoadStatus = "loading";
  #attempt?: AbortController;
  #viewport?: RenderViewport;
  #percentage = 0;
  #indeterminate = false;
  #time = 0;
  #errorText = "";

  constructor(
    private readonly startLoad: StartLoad,
    private readonly canGoBack: boolean,
  ) {
    super();
    void this.#start();
  }

  get ready(): boolean {
    return this.#status === "complete" && this.#percentage > 0.99;
  }

  get cancelled(): boolean {
    return this.#status === "cancelled";
  }

  async #start(): Promise<void> {
    this.#attempt?.abort();
    const attempt = new AbortController();
    this.#attempt = attempt;
    this.#status = "loading";
    this.#progress.clear();
    this.#percentage = 0;
    this.#indeterminate = false;
    this.#time = 0;

    try {
      await this.startLoad((progress) => {
        if (!attempt.signal.aborted)
          this.#progress.set(progress.name, progress);
      }, attempt.signal);
      if (!attempt.signal.aborted) this.#status = "complete";
    } catch (error) {
      if (attempt.signal.aborted) return;
      this.#status = "failed";
      this.#errorText =
        error instanceof AssetLoadError
          ? `Could not load ${error.asset}`
          : "Could not load scene assets";
    }
  }

  #goBack(): void {
    this.#attempt?.abort();
    this.#status = "cancelled";
  }

  override update(dt: number): void {
    if (this.#status !== "loading" && this.#status !== "complete") return;
    this.#time += dt;
    let loaded = 0;
    let total = 0;
    let unknown = false;
    for (const progress of this.#progress.values()) {
      if (progress.total > 0) {
        loaded += progress.loaded;
        total += progress.total;
      } else if (!progress.ready) {
        unknown = true;
      }
    }

    this.#indeterminate = this.#status === "loading" && unknown;
    if (this.#status === "complete" && this.#progress.size === 0) {
      this.#percentage = 1;
      return;
    }

    const target =
      this.#status === "complete"
        ? 1
        : total > 0
          ? Math.min(1, loaded / total)
          : this.#percentage;
    this.#percentage = Math.min(target, this.#percentage + 3 * dt);
  }

  override onClick(position: Vec2, left: boolean): void {
    if (!left || !this.#viewport) return;
    const x = position.x - this.#viewport.width / 2;
    const y = position.y - this.#viewport.height / 2;
    if (Math.abs(x) > this.#buttonWidth(this.#viewport.width) / 2) return;

    if (
      this.#status === "failed" &&
      Math.abs(y - retryButtonY) <= buttonHeight / 2
    ) {
      void this.#start();
    } else if (
      this.canGoBack &&
      Math.abs(y - backButtonY) <= buttonHeight / 2
    ) {
      this.#goBack();
    }
  }

  override keyUp(key: string): void {
    this.#heldRetryKeys.delete(key);
  }

  override keyDown(key: string): boolean {
    if (key === "Escape" && this.canGoBack) {
      this.#goBack();
      return true;
    }
    if (key !== "Enter" && key !== " ") return false;

    const held = this.#heldRetryKeys.has(key);
    this.#heldRetryKeys.add(key);
    if (!held && this.#status === "failed") void this.#start();
    return true;
  }

  #draw(viewport: RenderViewport, ctx: RenderingContext): void {
    this.#viewport = viewport;
    const { width, height } = viewport;
    ctx.fillStyle = "black";
    ctx.fillRect(new Vec2(-width / 2, -height / 2), new Vec2(width, height));

    if (this.#status === "failed") {
      ctx.fillStyle = "white";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "32px m5x7, monospace";
      ctx.fillText(this.#errorText, new Vec2(0, 0), Math.max(1, width - 32));
      this.#drawButton(ctx, width, retryButtonY, "Retry [Enter]");
    } else {
      const barWidth = Math.max(4, Math.min(600, width - 80));
      const barHeight = 40;
      const margin = 2;
      const innerWidth = barWidth - 2 * margin;
      let fillX = -barWidth / 2 + margin;
      let fillWidth = innerWidth * this.#percentage;
      if (this.#indeterminate) {
        fillWidth = innerWidth / 4;
        fillX += (innerWidth - fillWidth) * (this.#time % 1);
      }

      ctx.fillStyle = "white";
      ctx.fillRect(
        new Vec2(-barWidth / 2, -barHeight / 2),
        new Vec2(barWidth, barHeight),
      );
      ctx.fillStyle = "green";
      ctx.fillRect(
        new Vec2(fillX, -barHeight / 2 + margin),
        new Vec2(fillWidth, barHeight - 2 * margin),
      );
    }

    if (this.canGoBack) this.#drawButton(ctx, width, backButtonY, "Back [Esc]");
  }

  #buttonWidth(viewportWidth: number): number {
    return Math.max(4, Math.min(240, viewportWidth - 32));
  }

  #drawButton(
    ctx: RenderingContext,
    viewportWidth: number,
    y: number,
    text: string,
  ): void {
    const width = this.#buttonWidth(viewportWidth);
    ctx.fillStyle = "#333";
    ctx.fillRect(
      new Vec2(-width / 2, y - buttonHeight / 2),
      new Vec2(width, buttonHeight),
    );
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "24px m5x7, monospace";
    ctx.fillText(text, new Vec2(0, y), width);
  }
}

export default LoadingScene;
