import Asset, { download } from "./asset";
import type { AssetProgress } from "./asset";

class FontAsset extends Asset<FontFace> {
  readonly url: string;

  constructor(
    url: string,
    readonly family = "m5x7",
  ) {
    super();
    this.url = url;
  }

  override async load(onProgress?: AssetProgress): Promise<FontFace> {
    const blob = await download(this.url, onProgress);
    const url = URL.createObjectURL(blob);

    let font: FontFace;

    try {
      font = new FontFace(this.family, `url(${url})`);
      await font.load();
      document.fonts.add(font);
    } finally {
      URL.revokeObjectURL(url);
    }

    return font;
  }
}

export default FontAsset;
