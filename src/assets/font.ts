import Asset, { download } from "./asset.js";
import type { AssetProgress } from "./asset.js";

class FontAsset extends Asset<FontFace> {
  readonly url: string;

  constructor(url: string) {
    super();
    this.url = url;
  }

  override async load(onProgress?: AssetProgress): Promise<FontFace> {
    const blob = await download(this.url, onProgress);
    const url = URL.createObjectURL(blob);

    let font: FontFace;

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
