import Asset, { download } from "./asset.js";

/** @augments {Asset<HTMLImageElement>} */
class ImageAsset extends Asset {
  /** @type {string} */
  url;

  /** @param {string} url */
  constructor(url) {
    super();
    this.url = url;
  }

  /**
   * @param {import("./asset.js").onProgressCallback} onProgress
   * @returns {Promise<HTMLImageElement>}
   */
  async load(onProgress = () => {}) {
    const blob = await download(this.url, onProgress);
    const url = URL.createObjectURL(blob);

    /** @type {HTMLImageElement} */
    let image;

    try {
      image = new Image();
      image.src = url;

      await image.decode();
    } finally {
      URL.revokeObjectURL(url);
    }

    return image;
  }
}

export default ImageAsset;
