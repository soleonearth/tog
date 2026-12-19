import type { AssetManifest, LoadedAssets } from "./asset";

export interface AssetReader<Values> {
  get<Key extends Extract<keyof Values, string>>(name: Key): Values[Key];
}

export type AssetLoadProgress = Readonly<{
  name: string;
  loaded: number;
  total: number;
  ready: boolean;
}>;

export type ReportAssetProgress = (progress: AssetLoadProgress) => void;

export interface SceneAssets<Key extends string> {
  has(name: string): boolean;
  isReady(names: readonly Key[]): boolean;
  load(
    names: readonly Key[],
    report?: ReportAssetProgress,
    signal?: AbortSignal,
  ): Promise<void>;
}

export class AssetLoadError extends Error {
  constructor(
    readonly asset: string,
    cause: unknown,
  ) {
    super(`Could not load asset "${asset}"`, { cause });
  }
}

type PendingAsset = {
  promise: Promise<void>;
  progress?: AssetLoadProgress;
  readonly listeners: Set<ReportAssetProgress>;
};

type AssetKey<Manifest> = Extract<keyof Manifest, string>;

class AssetStore<Manifest extends AssetManifest>
  implements
    AssetReader<LoadedAssets<Manifest>>,
    SceneAssets<AssetKey<Manifest>>
{
  readonly #manifest: Manifest;
  readonly #loaded = new Map<AssetKey<Manifest>, unknown>();
  readonly #pending = new Map<AssetKey<Manifest>, PendingAsset>();

  constructor(manifest: Manifest) {
    this.#manifest = manifest;
  }

  has(name: string): boolean {
    return Object.hasOwn(this.#manifest, name);
  }

  isReady(names: readonly AssetKey<Manifest>[]): boolean {
    return names.every((name) => this.#loaded.has(name));
  }

  get<Key extends AssetKey<Manifest>>(name: Key): LoadedAssets<Manifest>[Key] {
    if (!this.has(name)) throw new Error(`Unknown asset "${name}"`);
    if (!this.#loaded.has(name))
      throw new Error(`Asset "${name}" is not ready`);
    // The value stored under each key came from that manifest entry's load method.
    return this.#loaded.get(name) as LoadedAssets<Manifest>[Key];
  }

  async load(
    names: readonly AssetKey<Manifest>[],
    report?: ReportAssetProgress,
    signal?: AbortSignal,
  ): Promise<void> {
    if (signal?.aborted) return;

    const requested = [...new Set(names)];
    for (const name of requested) {
      if (!this.has(name)) throw new Error(`Unknown asset "${name}"`);
    }

    const notify: ReportAssetProgress | undefined =
      report &&
      ((progress) => {
        if (!signal?.aborted) report(progress);
      });
    const subscriptions: PendingAsset[] = [];
    const detach = () => {
      if (!notify) return;
      for (const entry of subscriptions) entry.listeners.delete(notify);
      subscriptions.length = 0;
    };

    signal?.addEventListener("abort", detach, { once: true });
    try {
      const jobs = requested.map((name) => {
        if (this.#loaded.has(name)) {
          notify?.({ name, loaded: 0, total: 0, ready: true });
          return;
        }

        const entry = this.#pending.get(name) ?? this.#start(name);
        if (notify) {
          subscriptions.push(entry);
          entry.listeners.add(notify);
          if (entry.progress) notify(entry.progress);
        }
        return entry.promise;
      });
      await Promise.all(jobs);
    } finally {
      detach();
      signal?.removeEventListener("abort", detach);
    }
  }

  #start(name: AssetKey<Manifest>): PendingAsset {
    const entry: PendingAsset = {
      listeners: new Set(),
      promise: Promise.resolve().then(async () => {
        try {
          const loaded = await this.#manifest[name].load((loaded, total) => {
            this.#report(entry, { name, loaded, total, ready: false });
          });
          this.#loaded.set(name, loaded);
        } catch (cause) {
          throw new AssetLoadError(name, cause);
        } finally {
          this.#pending.delete(name);
        }

        const { loaded = 0, total = 0 } = entry.progress ?? {};
        this.#report(entry, {
          name,
          loaded: total > 0 ? total : loaded,
          total,
          ready: true,
        });
      }),
    };
    this.#pending.set(name, entry);
    return entry;
  }

  #report(entry: PendingAsset, progress: AssetLoadProgress): void {
    entry.progress = progress;
    for (const listener of entry.listeners) listener(progress);
  }
}

export default AssetStore;
