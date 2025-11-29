import { Game as MainGame } from "./scenes/Game";
import { AUTO, Game } from "phaser";

// Find out more information about the Game Config at:
// https://docs.phaser.io/api-documentation/typedef/types-core#gameconfig
const config = {
    type: AUTO,
    width: 288,
    height: 512,
    parent: "game-container",
    backgroundColor: "#028af8",
    scene: [MainGame],
    physics: {
        default: "arcade",
        arcade: {
            gravity: { y: 0 },
            debug: false,
        },
    },
};

const StartGame = (parent) => {
    return new Game({ ...config, parent });
};

export default StartGame;
