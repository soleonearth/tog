import Asset, { download } from "./asset.js";

/** @augments {Asset<FontFace>} */
class FontAsset extends Asset {
  /** @type {string} */
  url;

  /** @param {string} url */
  constructor(url) {
    super();
    this.url = url;
  }

  /**
   * @param {import("./asset.js").onProgressCallback} onProgress
   * @returns {Promise<FontFace>}
   */
  async load(onProgress = () => {}) {
    const blob = await download(this.url, onProgress);
    const url = URL.createObjectURL(blob);

    /** @type {FontFace} */
    let font;

    try {
      font = new FontFace("m5x7", `url(${url})`);
      await font.load();
    } finally {
      URL.revokeObjectURL(url);
    }

    return font;
  }
}

export default FontAsset;
