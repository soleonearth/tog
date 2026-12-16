import TextScene from "../textScene.js";

const texts = [
  "What do you desire?",
  "Money and wealth?",
  "Honor and pride?",
  "Authority and power?",
  "Revenge?",
  "Or",
  "Something that transcends all these?",
  "Whatever you desire ...",
  "... is here.",
];

function scene001OpeningNarration(onComplete?: () => void): TextScene {
  return new TextScene(texts, onComplete);
}

export default scene001OpeningNarration;
