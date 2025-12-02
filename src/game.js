import Player from './player.js';
import GravitySystem from './gravitySystem.js';
import LevelEditor from './levelEditor.js';
import Spike from './spikes.js';
import Enemy from './enemy.js';
import WindZone from './wind.js';

class MainMenu extends Phaser.Scene {
    constructor() {
        super({ key: 'MainMenu' });
    }

    create() {
        const { width, height } = this.scale;

        this.add.text(width / 2, height / 3, 'ROTATING GRAVITY', {
            fontSize: '64px',
            fill: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        const startBtn = this.add.text(width / 2, height / 2, 'START GAME', {
            fontSize: '32px',
            fill: '#00ff00',
            backgroundColor: '#333',
            padding: { x: 20, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        const editorBtn = this.add.text(width / 2, height / 2 + 80, 'LEVEL EDITOR', {
            fontSize: '32px',
            fill: '#00ffff',
            backgroundColor: '#333',
            padding: { x: 20, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        startBtn.on('pointerdown', () => this.scene.start('GameScene'));
        editorBtn.on('pointerdown', () => this.scene.start('LevelEditor'));
    }
}

class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    init(data) {
        this.levelData = data.levelData || null;
    }

    preload() {
        // Create simple placeholder graphics
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });

        // Player
        graphics.fillStyle(0x00ff00);
        graphics.fillRect(0, 0, 32, 32);
        graphics.generateTexture('player', 32, 32);

        // Platform
        graphics.clear();
        graphics.fillStyle(0x888888);
        graphics.fillRect(0, 0, 32, 32);
        graphics.generateTexture('platform', 32, 32);

        // Spike
        graphics.clear();
        graphics.fillStyle(0xff0000);
        graphics.beginPath();
        graphics.moveTo(0, 32);
        graphics.lineTo(16, 0);
        graphics.lineTo(32, 32);
        graphics.closePath();
        graphics.fillPath();
        graphics.generateTexture('spike', 32, 32);

        // Enemy
        graphics.clear();
        graphics.fillStyle(0xff00ff);
        graphics.fillCircle(16, 16, 16);
        graphics.generateTexture('enemy', 32, 32);
    }

    create() {
        this.gravitySystem = new GravitySystem(this);

        // Groups
        this.platforms = this.physics.add.staticGroup();
        this.spikes = this.physics.add.staticGroup();
        this.enemies = this.physics.add.group({ runChildUpdate: true });
        this.windZones = this.physics.add.group();

        if (this.levelData) {
            this.loadLevel(this.levelData);
        } else {
            this.createDefaultLevel();
        }

        // Collisions
        this.physics.add.collider(this.player, this.platforms);
        this.physics.add.collider(this.enemies, this.platforms);

        this.physics.add.overlap(this.player, this.spikes, this.handlePlayerDeath, null, this);
        this.physics.add.overlap(this.player, this.enemies, this.handlePlayerDeath, null, this);
        this.physics.add.overlap(this.player, this.windZones, (player, zone) => zone.applyForce(player), null, this);

        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

        // Input
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D
        });

        this.input.keyboard.on('keydown-SPACE', () => {
            this.player.jump();
        });

        // Back to Menu
        this.input.keyboard.on('keydown-ESC', () => {
            this.scene.start('MainMenu');
        });

        this.createOnScreenControls();
    }

    createOnScreenControls() {
        const { width, height } = this.scale;
        const btnSize = 60;
        const padding = 20;

        // Left
        this.btnLeft = this.add.rectangle(padding + btnSize / 2, height - padding - btnSize / 2, btnSize, btnSize, 0x888888, 0.5)
            .setInteractive()
            .setScrollFactor(0);
        this.add.text(this.btnLeft.x, this.btnLeft.y, '<', { fontSize: '32px' }).setOrigin(0.5).setScrollFactor(0);

        // Right
        this.btnRight = this.add.rectangle(padding + btnSize * 2, height - padding - btnSize / 2, btnSize, btnSize, 0x888888, 0.5)
            .setInteractive()
            .setScrollFactor(0);
        this.add.text(this.btnRight.x, this.btnRight.y, '>', { fontSize: '32px' }).setOrigin(0.5).setScrollFactor(0);

        // Jump
        this.btnJump = this.add.rectangle(width - padding - btnSize / 2, height - padding - btnSize / 2, btnSize, btnSize, 0x888888, 0.5)
            .setInteractive()
            .setScrollFactor(0);
        this.add.text(this.btnJump.x, this.btnJump.y, '^', { fontSize: '32px' }).setOrigin(0.5).setScrollFactor(0);

        // Input tracking
        this.touchState = { left: false, right: false, jump: false };

        this.btnLeft.on('pointerdown', () => this.touchState.left = true);
        this.btnLeft.on('pointerup', () => this.touchState.left = false);
        this.btnLeft.on('pointerout', () => this.touchState.left = false);

        this.btnRight.on('pointerdown', () => this.touchState.right = true);
        this.btnRight.on('pointerup', () => this.touchState.right = false);
        this.btnRight.on('pointerout', () => this.touchState.right = false);

        this.btnJump.on('pointerdown', () => {
            this.touchState.jump = true;
            this.player.jump();
        });
        this.btnJump.on('pointerup', () => this.touchState.jump = false);
        this.btnJump.on('pointerout', () => this.touchState.jump = false);
    }

    update(time, delta) {
        // Combine keyboard and touch input
        const cursors = {
            left: { isDown: this.cursors.left.isDown || this.touchState.left },
            right: { isDown: this.cursors.right.isDown || this.touchState.right },
            up: this.cursors.up,
            down: this.cursors.down
        };

        this.player.update(cursors, this.wasd);
        this.gravitySystem.update();
    }

    handlePlayerDeath(player, hazard) {
        this.scene.restart();
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'game-container',
    backgroundColor: '#1a1a1a',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 300 },
            debug: true
        }
    },
    scene: [MainMenu, GameScene, LevelEditor]
};

const game = new Phaser.Game(config);
