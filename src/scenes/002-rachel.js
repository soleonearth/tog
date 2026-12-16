import DialogScene from "../dialogScene.js";
import Vec2 from "../vec2.js";

/** @import AssetStore from "../assets/store.js"; */

/**
 * @param {AssetStore} assetStore
 * @param {() => void} [onComplete]
 * @returns {DialogScene}
 */
function scene002Rachel(assetStore, onComplete) {
  return new DialogScene(
    [
      {
        name: "Bam",
        sprite: {
          image: /** @type {HTMLImageElement} */ (
            assetStore.get("playerSprite")
          ),
          start: new Vec2(40, 40),
          size: new Vec2(20, 20),
        },
      },
      {
        name: "Rachel",
        sprite: {
          image: /** @type {HTMLImageElement} */ (
            assetStore.get("playerSprite")
          ),
          start: new Vec2(40, 40),
          size: new Vec2(20, 20),
        },
      },
    ],
    [
      {
        character: "Bam",
        text: "*chasing Rachel*\nHuff Huff-",
        isLeft: true,
      },
      {
        character: "Bam",
        text: "Where-\nWHERE ARE YOU GOING!",
        isLeft: true,
      },
      {
        character: "Rachel",
        text: "...",
        isLeft: false,
      },
      {
        character: "Rachel",
        text: "I'm going up the tower.",
        isLeft: false,
      },
      {
        character: "Rachel",
        text: "Remember what I told you, Bam?",
        isLeft: false,
      },
      {
        character: "Rachel",
        text: "I can get to the outer world if I get to the top of the tower ...",
        isLeft: false,
      },
      {
        character: "Rachel",
        text: "I will see blue sky during the day, and starlight at night ...",
        isLeft: false,
      },
      {
        character: "Rachel",
        text: "So ...",
        isLeft: false,
      },
      {
        character: "Rachel",
        text: "... I'm going up the tower.",
        isLeft: false,
      },
      {
        character: "Rachel",
        text: "I'm sick of living in this ...",
        isLeft: false,
      },
      {
        character: "Rachel",
        text: "... dark world.",
        isLeft: false,
      },
      {
        character: "Rachel",
        text: "I'm sorry, Bam ...",
        isLeft: false,
      },
      {
        character: "Rachel",
        text: "I'm sorry ...",
        isLeft: false,
      },
      {
        character: "Rachel",
        text: "Forget about me.",
        isLeft: false,
      },
      {
        character: "Rachel",
        text: "Let me be born again.",
        isLeft: false,
      },
      {
        character: "Bam",
        text: "NO... NO!\nRACHEL...!",
        isLeft: true,
      },
      {
        character: "Bam",
        text: "NO!\nDON'T GO RACHEL!",
        isLeft: true,
      },
      {
        character: "Bam",
        text: "Please don't do this!!",
        isLeft: true,
      },
      {
        character: "Bam",
        text: "No!\nDon't go Rachel!",
        isLeft: true,
      },
      {
        character: "Bam",
        text: "If you go... !",
        isLeft: true,
      },
      {
        character: "Bam",
        text: "I'LL FOLLOW YOU UNTIL I DIE!",
        isLeft: true,
      },
    ],
    onComplete,
  );
}

export default scene002Rachel;
