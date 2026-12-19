import { AssetReader } from "./store";

export type BamSpriteAssets = AssetReader<{
  bamSprite: HTMLImageElement;
}>;

export type RachelSpriteAssets = AssetReader<{
  rachelSprite: HTMLImageElement;
}>;

export type HeadonSpriteAssets = AssetReader<{
  headonSprite: HTMLImageElement;
}>;

export type MergeAssets<
  Items extends readonly AssetReader<object>[],
  Acc extends object = object,
> = Items extends readonly [
  AssetReader<infer T>,
  ...infer Rest extends readonly AssetReader<object>[],
]
  ? MergeAssets<Rest, Acc & T>
  : AssetReader<Acc>;
