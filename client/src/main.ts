import Phaser from "phaser";
import { GAME_WIDTH, GAME_HEIGHT, GRAVITY_Y } from "./constants";
import { GameScene } from "./scenes/GameScene";

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: "#d9ecf2", // 밝은 하늘색 — 어두운 스틱맨이 잘 보이도록

  physics: {
    default: "arcade",
    arcade: {
      gravity: { x: 0, y: GRAVITY_Y },
    },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [GameScene],
});

// 개발 중 브라우저 콘솔(F12)에서 게임 내부 상태를 들여다볼 수 있게 노출
(window as unknown as { __game: Phaser.Game }).__game = game;
