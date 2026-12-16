import AssetStore from "./assets/store.js";
import FontAsset from "./assets/font.js";
import ImageAsset from "./assets/image.js";
import scene001OpeningNarration from "./scenes/001-opening-narration.js";
import scene002Rachel from "./scenes/002-rachel.js";
import Scene003IntoTheTower from "./scenes/003-into-the-tower.js";
import scene004HeadonsIntro from "./scenes/004-headons-intro.js";
import Scene005HeadonsFloor from "./scenes/005-headons-floor.js";

/** @returns {import("./sceneManager.js").SceneRegistry} */
function createScenes() {
  const assets = new AssetStore();
  assets.add("playerSprite", new ImageAsset("assets/sprites/player.png"));
  assets.add("font", new FontAsset("assets/fonts/m5x7.ttf"));

  return {
    loading: {
      create: (exit) => assets.loadInBackground(
        (loaded) => document.fonts.add(/** @type {FontFace} */ (loaded.font)),
        exit("ready"),
      ),
      exits: { ready: { to: "opening" } },
    },
    opening: {
      create: (exit) => scene001OpeningNarration(exit("finished")),
      exits: { finished: { to: "rachel" } },
    },
    rachel: {
      create: (exit) => scene002Rachel(assets, exit("finished")),
      exits: { finished: { to: "into-the-tower" } },
    },
    "into-the-tower": {
      create: (exit) => new Scene003IntoTheTower(assets, exit("enter-gate")),
      exits: { "enter-gate": { to: "headons-intro" } },
    },
    "headons-intro": {
      create: (exit) => scene004HeadonsIntro(assets, exit("finished")),
      exits: { finished: { to: "headons-floor" } },
    },
    "headons-floor": {
      create: () => new Scene005HeadonsFloor(assets),
    },
  };
}

export default createScenes;
