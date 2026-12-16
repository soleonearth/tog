import DialogScene from "../dialogScene.js";
import Vec2 from "../vec2.js";

/** @import AssetStore from "../assets/store.js"; */

/**
 * @param {AssetStore} assetStore
 * @param {() => void} [onComplete]
 * @returns {DialogScene}
 */
function scene004HeadonsIntro(assetStore, onComplete) {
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
        name: "[Unnamed Rabbit Like Person]",
        sprite: {
          image: /** @type {HTMLImageElement} */ (
            assetStore.get("playerSprite")
          ),
          start: new Vec2(40, 40),
          size: new Vec2(20, 20),
        },
      },
      {
        name: "Headon",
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
        text: "Where ...",
        isLeft: true,
      },
      {
        character: "Bam",
        text: "... am I?",
        isLeft: true,
      },
      {
        character: "[Unnamed Rabbit Like Person]",
        text: "It's been a while since there's been a visitor like you here.",
        isLeft: false,
      },
      {
        character: "Bam",
        text: "W-Who are you?",
        isLeft: true,
      },
      {
        character: "[Unnamed Rabbit Like Person]",
        text: "Whoa, Whoa. I Won't hurt you.",
        isLeft: false,
      },
      {
        character: "[Unnamed Rabbit Like Person]",
        text: "It's been a while since a visitor has opened the gate by himself.",
        isLeft: false,
      },
      {
        character: "[Unnamed Rabbit Like Person]",
        text: "Welcome to the tower, young man.",
        isLeft: false,
      },
      {
        character: "Bam",
        text: "[I-Is it a monster?]",
        isLeft: true,
      },
      {
        character: "Bam",
        text: "[Am I ... Inside the tower ... ?]",
        isLeft: true,
      },
      {
        character: "[Unnamed Rabbit Like Person]",
        text: "My name is headon. I'm the guardian of the first floor of the tower.",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "What's your name, young man?",
        isLeft: false,
      },
      {
        character: "Bam",
        text: "My name is ... Bam.",
        isLeft: true,
      },
      {
        character: "Headon",
        text: "So, Mr. Bam, How did you end up here?",
        isLeft: false,
      },
      {
        character: "Bam",
        text: "OH .. !!",
        isLeft: true,
      },
      {
        character: "Bam",
        text: "I ... \n I followed a girl here!",
        isLeft: true,
      },
      {
        character: "Bam",
        text: "Didn't a girl with blonde hair go past here?!",
        isLeft: true,
      },
      {
        character: "Headon",
        text: "OH!",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "A girl with blonde hair-",
        isLeft: false,
      },
      {
        character: "Bam",
        text: "So you saw her?!",
        isLeft: true,
      },
      {
        character: "Bam",
        text: "Do you know where she went?",
        isLeft: true,
      },
      {
        character: "Headon",
        text: "Well-",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "That is-",
        isLeft: false,
      },
      {
        character: "Bam",
        text: "Please tell me!!",
        isLeft: true,
      },
      {
        character: "Bam",
        text: "I need to find her... !!",
        isLeft: true,
      },
      {
        character: "Headon",
        text: "All answers are up there.",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "That's all I can tell you.",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "If you want to find the answer, and your girl,",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "Head up.",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "Whether you are looking for wealth, immortality, absolute power, magical abilities or mystries, just head up.",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "All the truth, glory, and happiness of the world\nare all up there.",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "The tower is such a place.",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "But remember that it is a hard and painful journey to embark on, young man.",
        isLeft: false,
      },
      {
        character: "Bam",
        text: "I would take any risk ...\n... Just to see her.",
        isLeft: true,
      },
      {
        character: "Headon",
        text: "Excellent. I like your resolve.",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "Then, let's do a test to see if you are qualified to go up the tower.",
        isLeft: false,
      },
      {
        character: "Bam",
        text: "A test ... ?\nWhat test?",
        isLeft: true,
      },
      {
        character: "Headon",
        text: "In this tower everytime you go up a floor, there is a test to see whether you are qualified to go to the next floor.",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "If you pass the test, you can proceed to the next floor.",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "Tests are decided by the administrators and rulers of each floor.",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "Of course, the difficulty varries depending on which floor you are on-",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "In other words, if Mr. Bam wants to go up to the next floor, you need to pass my test.",
        isLeft: false,
      },
      {
        character: "Headon",
        text: "Look.\nThis is the test of the first floor-",
        isLeft: false,
      },
    ],
    onComplete,
  );
}

export default scene004HeadonsIntro;
