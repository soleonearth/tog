import Loader from "./loader.js";

/** @import Asset from "./asset.js"; */

class AssetStore {
  /** @type {Record<string, unknown>} */
  loadedAssets = {};

  /** @type {Record<string, Asset<unknown>>} */
  assets = {};

  constructor() {}

  /**
   * @param {string} name
   * @param {Asset<unknown>} asset
   */
  add(name, asset) {
    this.assets[name] = asset;
  }

  async load() {
    const loader = new Loader(this.assets);
    this.loadedAssets = await loader.load();
  }

  /**
   * @param {(assets: Record<string, unknown>) => void} [cb]
   * @returns {Loader<unknown>}
   */
  loadInBackground(cb = () => {}) {
    const loader = new Loader(this.assets);
    loader.load().then((assets) => {
      this.loadedAssets = assets;
      cb(assets);
    });
    return loader;
  }

  /**
   * @param {string} name
   * @returns {unknown}
   */
  get(name) {
    return this.loadedAssets[name];
  }
}

export default AssetStore;
