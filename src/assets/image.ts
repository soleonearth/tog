import Asset, { download } from "./asset.js";
import type { AssetProgress } from "./asset.js";

class ImageAsset extends Asset<HTMLImageElement> {
  readonly url: string;

  constructor(url: string) {
    super();
    this.url = url;
  }

  override async load(onProgress?: AssetProgress): Promise<HTMLImageElement> {
    const blob = await download(this.url, onProgress);
    const url = URL.createObjectURL(blob);

    let image: HTMLImageElement;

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
