import AssetStore from "./assets/store";
import FontAsset from "./assets/font";
import ImageAsset from "./assets/image";
import scene001OpeningNarration from "./scenes/001-opening-narration";
import scene002Rachel from "./scenes/002-rachel";
import Scene003IntoTheTower from "./scenes/003-into-the-tower";
import scene004HeadonsIntro from "./scenes/004-headons-intro";
import Scene005HeadonsFloor from "./scenes/005-headons-floor";
import type { SceneRegistry } from "./sceneManager";

export type GameSceneId =
  "opening" | "rachel" | "into-the-tower" | "headons-intro" | "headons-floor";

function createGame() {
  const manifest = {
    bamSprite: new ImageAsset("assets/sprites/bam.png"),
    rachelSprite: new ImageAsset("assets/sprites/rachel.png"),
    headonSprite: new ImageAsset("assets/sprites/headon.png"),
    font: new FontAsset("assets/fonts/m5x7.ttf"),
  };
  const assets = new AssetStore(manifest);

  const scenes = {
    opening: {
      assets: ["font"],
      create: (exit) => scene001OpeningNarration(exit("finished")),
      exits: { finished: { to: "rachel" } },
    },
    rachel: {
      assets: ["font", "bamSprite", "rachelSprite"],
      create: (exit) => scene002Rachel(assets, exit("finished")),
      exits: { finished: { to: "into-the-tower", spawn: "entry" } },
    },
    "into-the-tower": {
      assets: ["font", "bamSprite"],
      create: (exit, { spawn }) =>
        new Scene003IntoTheTower(assets, exit("enter-gate"), spawn),
      spawns: { entry: { x: 0, y: 0 } },
      exits: { "enter-gate": { to: "headons-intro" } },
    },
    "headons-intro": {
      assets: ["font", "bamSprite", "headonSprite"],
      create: (exit) => scene004HeadonsIntro(assets, exit("finished")),
      exits: { finished: { to: "headons-floor", spawn: "entry" } },
    },
    "headons-floor": {
      assets: ["bamSprite"],
      create: (_exit, { spawn }) => new Scene005HeadonsFloor(assets, spawn),
      spawns: { entry: { x: 0, y: 0 } },
    },
  } satisfies SceneRegistry<GameSceneId, keyof typeof manifest>;

  return { scenes, assets };
}

export default createGame;
