import AssetStore from "./assets/store.js";
import FontAsset from "./assets/font.js";
import ImageAsset from "./assets/image.js";
import scene001OpeningNarration from "./scenes/001-opening-narration.js";
import scene002Rachel from "./scenes/002-rachel.js";
import Scene003IntoTheTower from "./scenes/003-into-the-tower.js";
import scene004HeadonsIntro from "./scenes/004-headons-intro.js";
import Scene005HeadonsFloor from "./scenes/005-headons-floor.js";
import type { SceneRegistry } from "./sceneManager.js";

export type GameSceneId =
  | "opening"
  | "rachel"
  | "into-the-tower"
  | "headons-intro"
  | "headons-floor";

function createGame() {
  const manifest = {
    playerSprite: new ImageAsset("assets/sprites/player.png"),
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
      assets: ["font", "playerSprite"],
      create: (exit) => scene002Rachel(assets, exit("finished")),
      exits: { finished: { to: "into-the-tower", spawn: "entry" } },
    },
    "into-the-tower": {
      assets: ["font", "playerSprite"],
      create: (exit, { spawn }) => new Scene003IntoTheTower(assets, exit("enter-gate"), spawn),
      spawns: { entry: { x: 0, y: 0 } },
      exits: { "enter-gate": { to: "headons-intro" } },
    },
    "headons-intro": {
      assets: ["font", "playerSprite"],
      create: (exit) => scene004HeadonsIntro(assets, exit("finished")),
      exits: { finished: { to: "headons-floor", spawn: "entry" } },
    },
    "headons-floor": {
      assets: ["playerSprite"],
      create: (_exit, { spawn }) => new Scene005HeadonsFloor(assets, spawn),
      spawns: { entry: { x: 0, y: 0 } },
    },
  } satisfies SceneRegistry<GameSceneId, keyof typeof manifest>;

  return { scenes, assets };
}

export default createGame;
