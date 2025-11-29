import { Scene, Math as PhaserMath } from "phaser";
import { EventBus } from "../EventBus";

export class Game extends Scene {
    background;
    birdFrames = ["bird_1", "bird_2", "bird_3"];
    birdFrame = 1;
    bird;
    birdDirection = 1;
    base;
    gameStarted = false;
    gameOver = false;
    scoreText = 0;

    scoreSound;
    hitSound;
    wingSound;
    dieSound;

    constructor() {
        super("Game");
    }

    preload() {
        this.load.setPath("assets");

        this.load.image("background", "background_night.png");
        this.load.image("bird_1", "bird_down.png");
        this.load.image("bird_2", "bird.png");
        this.load.image("bird_3", "bird_up.png");
        this.load.image("ground", "ground.png");
        this.load.image("pipe", "pipe_red_bottom.png");
        this.load.image("start_game", "start_game.png");
        this.load.image("game_over", "game_over.png");
        this.load.image("resume", "button_resume.png");
        this.load.image("score", "score.png");

        this.load.audio("score", "point.wav");
        this.load.audio("hit", "hit.wav");
        this.load.audio("wing", "wing.wav");
        this.load.audio("die", "die.wav");
    }

    create() {
        this.scoreSound = this.sound.add("score");
        this.hitSound = this.sound.add("hit");
        this.wingSound = this.sound.add("wing");
        this.dieSound = this.sound.add("die");

        // background = this.add.image(400, 300, "background").setOrigin(0.5);
        this.background = this.add
            .tileSprite(
                0,
                0,
                this.game.config.width,
                this.game.config.height,
                "background"
            )
            .setScale(2);

        const startImg = this.add.image(
            this.game.config.width / 2,
            this.game.config.height / 2,
            "start_game"
        );
        startImg.setOrigin(0.5);
        startImg.setInteractive();
        startImg.on("pointerdown", (pointer) => {
            startImg.destroy();

            this.gameStarted = true;
            this.bird.setVisible(true);

            this.scoreText = this.add.text(
                this.game.config.width / 2,
                50,
                "0",
                { fontSize: "32px", fill: "#fff", fontWeight: "bold" }
            );
            this.scoreText.setOrigin(0.5).setDepth(2);

            this.time.addEvent({
                delay: 2000,
                callback: () => {
                    if (this.gameOver) {
                        return;
                    }
                    this.createPipe();
                },
                loop: true,
            });
        });

        this.bird = this.physics.add.sprite(
            this.game.config.width / 2,
            this.game.config.height / 2,
            "bird_2"
        );
        this.bird.setVisible(false);
        // this.input.on("pointerdown", (pointer) => {
        //     this.bird.y -= 50;
        //     this.birdDirection = -1;
        // });

        let baseImage = this.textures.get("ground");
        let baseHeight = baseImage.getSourceImage().height;
        this.base = this.add.tileSprite(
            this.game.config.width / 2,
            this.game.config.height - baseHeight / 2,
            this.game.config.width,
            baseHeight,
            "ground"
        );
        this.physics.add.existing(this.base, true);
        this.base.setDepth(1);

        // const createPipe = () => {
        //     let pipeHeight = PhaserMath.Between(100, 400);
        //     let pipe = this.add.sprite(
        //         this.game.config.width,
        //         this.game.config.height - this.base.height,
        //         "pipe"
        //     );
        //     pipe.displayHeight = pipeHeight;
        //     pipe.setOrigin(0.5, 1);

        //     this.physics.add.existing(pipe);
        //     pipe.body.setVelocityX(-200);

        //     pipe.body.onWorldBounds = true;
        //     pipe.body.world.on("worldbounds", function (body) {
        //         if (body.gameObject === pipe) {
        //             pipe.destroy();
        //         }
        //     });
        // };

        // this.time.addEvent({
        //     delay: 2000,
        //     callback: createPipe,
        //     loop: true,
        // });

        this.physics.add.collider(
            this.bird,
            this.base,
            this.handleCollision,
            null,
            this
        );
        EventBus.emit("current-scene-ready", this);
    }

    update() {
        if (!this.gameStarted || this.gameOver) {
            return;
        }

        this.background.tilePositionX += 0.5;

        // this.bird.y += this.birdDirection * 1;
        // if (this.bird.y >= 350 || this.bird.y <= 250) {
        //     this.birdDirection *= -1;
        // }
        // Gravity effect to the bird fall
        // this.bird.y += 2;
        // if (
        //     this.bird.y + this.bird.height / 2 >
        //     this.game.config.height - this.base.height
        // ) {
        //     this.bird.y =
        //         this.game.config.height -
        //         this.base.height -
        //         this.bird.height / 2;
        // }

        if (this.bird.active) {
            this.bird.setVelocityY(this.bird.body.velocity.y + 10);
            const baseTop = this.game.config.height - this.base.height;
            if (this.bird.y > baseTop) {
                this.bird.y = baseTop;
                this.bird.body.setVelocityY(0);
            }

            const spaceKey = this.input.keyboard.addKey(
                Phaser.Input.Keyboard.KeyCodes.SPACE
            );
            if (spaceKey.isDown || this.input.activePointer.isDown) {
                this.wingSound.play();
                this.bird.setVelocityY(-200);
                this.birdDirection = -1;
            }

            this.birdFrame += 0.1;
            if (this.birdFrame >= this.birdFrames.length) {
                this.birdFrame = 0;
            }
            this.bird.setTexture(this.birdFrames[Math.floor(this.birdFrame)]);
        }

        this.physics.world.colliders.getActive().forEach((collider) => {
            if (
                collider.object1 === this.bird &&
                collider.object2.texture.key === "pipe"
            ) {
                const pipe = collider.object2;
                if (
                    pipe.x + pipe.width / 2 <
                        this.bird.x - this.bird.width / 2 &&
                    !pipe.scored
                ) {
                    pipe.scored = true;

                    const pipePair = this.physics.world.colliders
                        .getActive()
                        .find((collider) => {
                            return (
                                collider.object2 !== pipe &&
                                collider.object2.texture.key === "pipe" &&
                                Math.abs(collider.object2.x - pipe.x) < 10
                            );
                        });

                    if (pipePair && !pipePair.object2.scored) {
                        this.scoreSound.play();
                        pipePair.object2.scored = true;
                        this.scoreText.setText(
                            parseInt(this.scoreText.text) + 1
                        );
                    }
                }
            }
        });
    }

    createPipe() {
        let pipeHeight = PhaserMath.Between(100, 250);
        const gap = 150;

        const buttomPipe = this.physics.add.sprite(
            this.game.config.width,
            this.game.config.height - this.base.height,
            "pipe"
        );
        buttomPipe.displayHeight = pipeHeight;
        buttomPipe.setOrigin(0.5, 1).setVelocityX(-200);

        const topPipe = this.physics.add.sprite(
            this.game.config.width,
            0,
            "pipe"
        );
        topPipe.displayHeight =
            this.game.config.height - this.base.height - pipeHeight - gap;
        topPipe.setOrigin(0.5, 0).setVelocityX(-200).setFlipY(true);

        const destroyPipe = (pipe) => {
            if (pipe.getBounds().right < 0) {
                pipe.destroy();
            }
        };

        buttomPipe.body.onWorldBounds = true;
        topPipe.body.onWorldBounds = true;
        this.physics.world.on("worldbounds", function (body) {
            if (body.gameObject === buttomPipe) {
                destroyPipe(buttomPipe);
            }
            if (body.gameObject === topPipe) {
                destroyPipe(topPipe);
            }
        });

        this.physics.add.collider(
            this.bird,
            buttomPipe,
            this.handleCollision,
            null,
            this
        );
        this.physics.add.collider(
            this.bird,
            topPipe,
            this.handleCollision,
            null,
            this
        );
    }

    handleCollision(bird, pipe) {
        this.hitSound.play();
        this.dieSound.play();

        this.gameOver = true;
        // this.bird.setVisible(false);
        bird.setTint(0xff0000);

        this.physics.pause();

        const gameOverImg = this.add.image(
            this.game.config.width / 2,
            this.game.config.height / 2,
            "game_over"
        );
        gameOverImg.setOrigin(0.5).setScale(2);

        const resumeBtn = this.add.image(
            this.game.config.width / 2,
            this.game.config.height / 2 + 100,
            "resume"
        );
        resumeBtn.setOrigin(0.5, 1).setScale(3);
        resumeBtn.setInteractive();
        resumeBtn.on("pointerdown", () => {
            resumeBtn.destroy();
            gameOverImg.destroy();
            this.resumeGame();
        });

        this.scoreText.setVisible(false);

        this.container = this.add.container();
        // this.container.setDisplaySize(224, 149);
        // score 224*149
        // game over 96*21
        // resume 13*14

        const scoreImg = this.add.image(
            this.game.config.width / 2,
            this.game.config.height / 2 - 100,
            "score"
        );
        scoreImg.setOrigin(0.5);

        const scoreTextNew = this.add
            .text(0, 0, this.scoreText.text, {
                fontSize: "40px",
                fill: "#fff",
                fontWeight: "bold",
            })
            .setOrigin(0.5);

        // 设置container的位置为中心点
        this.container.setPosition(
            this.game.config.width / 2,
            this.game.config.height / 2 - 100
        );

        // 将记分板图片和分数文本添加到container中
        // 记分板图片相对于container的位置为(0, 0)，即居中
        scoreImg.setPosition(0, 0);

        // 分数文本也位于container的中心(0, 0)
        scoreTextNew.setPosition(0, 10);

        this.container.add([scoreImg, scoreTextNew]);

        EventBus.emit("game-over");
    }

    resumeGame() {
        this.gameOver = false;
        this.gameStarted = false;
        this.bird.clearTint();
        this.bird.setActive(false).setVisible(false);
        this.scene.restart();
    }
}
