import Camera from "./camera";
import LoadingScene from "./assets/loader";
import Tween from "./tween";
import Vec2 from "./vec2";
import type { SceneAssets } from "./assets/store";
import type Scene from "./scene";

export type SpawnPoint = Readonly<{ x: number; y: number }>;
export type SceneSpawn = Readonly<SpawnPoint & { name: string }>;
export type SceneEntry = Readonly<{ spawn?: SceneSpawn }>;
export type SceneRoute<Id extends string = string> = Readonly<{
  to: Id;
  spawn?: string;
  fadeSeconds?: number;
}>;

/** A condition reads game progress when an exit is requested. */
export type SceneBranch<Id extends string = string> = SceneRoute<Id> & {
  when: () => boolean;
};
export type SceneExit<Id extends string = string> =
  | SceneRoute<Id>
  | {
      branches: readonly SceneBranch<Id>[];
      fallback: SceneRoute<Id>;
    };
export type BindExit = (name: string) => () => void;
export type SceneDefinition<
  Id extends string = string,
  AssetKey extends string = string,
> = {
  create: (bindExit: BindExit, entry: SceneEntry) => Scene;
  assets?: readonly AssetKey[];
  exits?: Readonly<Record<string, SceneExit<Id>>>;
  spawns?: Readonly<Record<string, SpawnPoint>>;
  defaultSpawn?: string;
};
export type SceneRegistry<
  Id extends string = string,
  AssetKey extends string = string,
> = Readonly<Record<Id, SceneDefinition<NoInfer<Id>, AssetKey>>>;

type ActiveScene<Id extends string> = Readonly<{
  id: Id;
  scene: Scene;
  camera: Camera;
  visit: symbol;
  spawn?: SceneSpawn;
}>;

enum TransitionPhase {
  Covering = "covering",
  Revealing = "revealing",
}

type SceneTransition<Id extends string> = {
  route: SceneRoute<Id>;
  destination?: ActiveScene<Id>;
  loading?: LoadingScene;
  halfDuration: number;
  opacity: Tween;
  phase: TransitionPhase;
};

class SceneManager<
  SceneId extends string = string,
  AssetKey extends string = string,
> {
  readonly #registry: SceneRegistry<SceneId, AssetKey>;
  readonly #assets?: SceneAssets<AssetKey>;
  readonly #loadingCamera = new Camera();
  #active: ActiveScene<SceneId> | null = null;
  #pending: SceneRoute<SceneId> | null = null;
  #transition: SceneTransition<SceneId> | null = null;

  constructor(
    registry: SceneRegistry<SceneId, AssetKey>,
    startId: NoInfer<SceneId>,
    startSpawn?: string,
    assets?: SceneAssets<AssetKey>,
  ) {
    if (!Object.hasOwn(registry, startId)) {
      throw new Error(`Unknown starting scene "${startId}"`);
    }
    for (const id of Object.keys(registry) as SceneId[]) {
      const definition = registry[id];
      for (const name of definition.assets ?? []) {
        if (!assets?.has(name))
          throw new Error(`Scene "${id}" requires unknown asset "${name}"`);
      }
      for (const [name, { x, y }] of Object.entries(definition.spawns ?? {})) {
        if (!name.trim() || !Number.isFinite(x) || !Number.isFinite(y)) {
          throw new Error(`Scene "${id}" has an invalid spawn "${name}"`);
        }
      }
      if (definition.defaultSpawn !== undefined) {
        resolveSpawn(
          definition,
          definition.defaultSpawn,
          `Scene "${id}" default`,
          id,
        );
      }

      for (const [name, exit] of Object.entries(definition.exits ?? {})) {
        const label = `Scene "${id}" exit "${name}"`;
        if ("branches" in exit) {
          exit.branches.forEach((branch, index) => {
            const branchLabel = `${label} branch ${index + 1}`;
            if (typeof branch.when !== "function")
              throw new Error(`${branchLabel} needs a condition`);
            validateRoute(registry, branch, branchLabel);
          });
          validateRoute(registry, exit.fallback, `${label} fallback`);
        } else {
          validateRoute(registry, exit, label);
        }
      }
    }

    this.#registry = registry;
    this.#assets = assets;
    resolveSpawn(registry[startId], startSpawn, "Scene entry", startId);
    this.#beginTransition({ to: startId, spawn: startSpawn });
  }

  get active() {
    return this.#active;
  }

  get inputScene() {
    return (
      this.#visibleLoading ??
      (this.#pending || this.#transition ? null : (this.#active?.scene ?? null))
    );
  }

  get renderView() {
    const loading = this.#visibleLoading;
    return {
      layers: loading?.layers ?? this.#active?.scene.layers ?? [],
      camera: this.#active?.camera ?? this.#loadingCamera,
      fadeOpacity: this.fadeOpacity,
    };
  }

  get fadeOpacity() {
    return this.#visibleLoading ? 0 : (this.#transition?.opacity.value ?? 0);
  }

  get #visibleLoading(): LoadingScene | undefined {
    const transition = this.#transition;
    return transition?.opacity.finished ? transition.loading : undefined;
  }

  update(dt: number): void {
    if (this.#transition) {
      this.#updateTransition(dt, this.#transition);
      return;
    }

    const active = this.#active;
    if (active) active.scene.update(dt, active.camera);
    const route = this.#pending;
    if (!route) return;

    this.#pending = null;
    this.#beginTransition(route);
  }

  #beginTransition(route: SceneRoute<SceneId>): void {
    const halfDuration = this.#active ? (route.fadeSeconds ?? 0) / 2 : 0;
    const names = this.#registry[route.to].assets ?? [];
    const assets = this.#assets;
    const loading =
      assets && !assets.isReady(names)
        ? new LoadingScene(
            (report, signal) => assets.load(names, report, signal),
            this.#active !== null,
          )
        : undefined;
    const destination = loading
      ? undefined
      : this.#create(route.to, route.spawn);
    if (destination && halfDuration === 0) {
      this.#activate(destination);
      return;
    }

    const opacity = new Tween(0);
    if (halfDuration > 0) opacity.tweenTo(1, halfDuration);
    this.#transition = {
      route,
      destination,
      loading,
      halfDuration,
      opacity,
      phase: TransitionPhase.Covering,
    };
  }

  #updateTransition(dt: number, transition: SceneTransition<SceneId>): void {
    transition.opacity.update(dt);
    transition.loading?.update(dt);
    if (!transition.opacity.finished) return;

    if (transition.phase === TransitionPhase.Revealing) {
      this.#transition = null;
      return;
    }

    const { loading, route } = transition;
    if (loading?.cancelled) {
      this.#reveal(transition);
      this.#active?.scene.onTransitionCancelled();
      return;
    }
    if (loading && !loading.ready) return;

    const destination =
      transition.destination ?? this.#create(route.to, route.spawn);
    this.#reveal(transition);
    this.#activate(destination);
  }

  #reveal(transition: SceneTransition<SceneId>): void {
    transition.loading = undefined;
    if (transition.halfDuration === 0) {
      this.#transition = null;
      return;
    }
    transition.phase = TransitionPhase.Revealing;
    transition.opacity.tweenTo(0, transition.halfDuration);
  }

  #create(id: SceneId, requestedSpawn?: string): ActiveScene<SceneId> {
    const definition = this.#registry[id];
    const visit = Symbol(id);
    const spawn = resolveSpawn(definition, requestedSpawn, "Scene entry", id);
    const camera = new Camera();
    if (spawn) camera.position = new Vec2(spawn.x, spawn.y);

    const scene = definition.create(
      (name) => {
        const exits = definition.exits;
        if (!exits || !Object.hasOwn(exits, name)) {
          throw new Error(`Scene "${id}" has no exit "${name}"`);
        }
        const exit = exits[name];

        return () => {
          // A callback belongs to one visit, including when its work finishes asynchronously.
          if (this.#active?.visit !== visit || this.#pending) return;
          if (this.#transition?.phase === TransitionPhase.Covering) return;
          // Evaluate the first matching branch once, when this visit requests the exit.
          this.#pending =
            "branches" in exit
              ? (exit.branches.find((branch) => branch.when()) ?? exit.fallback)
              : exit;
        };
      },
      { spawn },
    );
    return { id, scene, camera, visit, spawn };
  }

  #activate(destination: ActiveScene<SceneId>): void {
    const outgoing = this.#active;
    this.#active = destination;
    outgoing?.scene.onExit();
    destination.scene.onEnter();
  }
}

function validateRoute<Id extends string>(
  registry: SceneRegistry<Id>,
  route: SceneRoute<Id> | undefined,
  label: string,
): void {
  if (!route) throw new Error(`${label} needs a destination`);
  if (!Object.hasOwn(registry, route.to)) {
    throw new Error(`${label} targets unknown scene "${route.to}"`);
  }
  resolveSpawn(registry[route.to], route.spawn, label, route.to);
  const duration = route.fadeSeconds ?? 0;
  if (!Number.isFinite(duration) || duration < 0) {
    throw new Error(`${label} has an invalid fade duration`);
  }
}

function resolveSpawn<Id extends string>(
  definition: SceneDefinition<Id>,
  requested: string | undefined,
  label: string,
  id: Id,
): SceneSpawn | undefined {
  const name = requested ?? definition.defaultSpawn;
  const spawns = definition.spawns;
  if (name === undefined) {
    if (spawns && Object.keys(spawns).length > 0) {
      throw new Error(`${label} needs a spawn for scene "${id}"`);
    }
    return;
  }
  if (!spawns || !Object.hasOwn(spawns, name)) {
    throw new Error(
      `${label} targets unknown spawn "${name}" in scene "${id}"`,
    );
  }

  const { x, y } = spawns[name];
  return Object.freeze({ name, x, y });
}

export default SceneManager;
