import Loader from "./loader.js";
import type { AssetManifest, LoadedAssets } from "./asset.js";

export type AssetReader<Values> = {
  get<Key extends keyof Values>(name: Key): Values[Key];
};

class AssetStore<Manifest extends AssetManifest> implements AssetReader<LoadedAssets<Manifest>> {
  readonly #manifest: Manifest;
  #loaded?: LoadedAssets<Manifest>;

  constructor(manifest: Manifest) {
    this.#manifest = manifest;
  }

  async load(): Promise<void> {
    const loader = new Loader(this.#manifest);
    this.#loaded = await loader.load();
  }

  loadInBackground(
    onLoaded?: (assets: LoadedAssets<Manifest>) => void,
    onReady?: () => void,
  ): Loader<Manifest> {
    const loader = new Loader(this.#manifest, onReady);
    void loader.load((loaded) => {
      this.#loaded = loaded;
      onLoaded?.(loaded);
    });
    return loader;
  }

  get<Key extends keyof Manifest>(name: Key): LoadedAssets<Manifest>[Key] {
    if (!Object.hasOwn(this.#manifest, name)) {
      throw new Error(`Unknown asset "${String(name)}"`);
    }
    const loaded = this.#loaded;
    if (!loaded) throw new Error(`Asset "${String(name)}" is not ready`);
    return loaded[name];
  }
}

export default AssetStore;
