// Gravity System
class GravitySystem {
    constructor(scene) {
        this.scene = scene;
        this.direction = 0; // 0: Down, 1: Right, 2: Up, 3: Left
        this.gravityStrength = 600;
        this.isRotating = false;
        this.updatePhysicsGravity();
    }

    update() {
    }

    rotateGravity() {
        // Rotate 90 degrees Counter-Clockwise (simulating field rotation)
        // Gravity Vector: Down (0) -> Right (1) -> Up (2) -> Left (3) -> Down (0)
        this.direction = (this.direction + 1) % 4;

        this.updatePhysicsGravity();
        // Camera rotation removed as per request
        this.scene.player.setGravityDirection(this.direction);
    }

    updatePhysicsGravity() {
        let gx = 0;
        let gy = 0;

        switch (this.direction) {
            case 0: gy = this.gravityStrength; break; // Down
            case 1: gx = this.gravityStrength; break; // Right
            case 2: gy = -this.gravityStrength; break; // Up
            case 3: gx = -this.gravityStrength; break; // Left
        }

        this.scene.physics.world.gravity.x = gx;
        this.scene.physics.world.gravity.y = gy;
    }
}

// Player
class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'player');
        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setCollideWorldBounds(true);
        this.setBounce(0.1);
        this.setMaxVelocity(600, 600);

        this.jumpCount = 0;
        this.maxJumps = 2;
        this.isJumping = false;
        this.isJumpingTransition = false;

        this.gravityDirection = 0; // 0: Down, 1: Right, 2: Up, 3: Left

        // Jump Buffering & Coyote Time
        this.jumpBufferTimer = 0;
        this.coyoteTimer = 0;
        this.bufferDuration = 150; // ms
        this.coyoteDuration = 100; // ms
    }

    update(cursors, wasd, delta) {
        const speed = 200;

        // Gravity Down (0) or Up (2) -> Use A/D for Left/Right movement (X axis)
        if (this.gravityDirection === 0 || this.gravityDirection === 2) {
            if (wasd.left.isDown) {
                this.setVelocityX(-speed);
            } else if (wasd.right.isDown) {
                this.setVelocityX(speed);
            } else if (!this.isJumpingTransition) {
                // Only stop if not in a jump transition (to preserve jump momentum)
                this.setVelocityX(0);
            }
        }
        // Gravity Right (1) or Left (3) -> Use W/S for Up/Down movement (Y axis)
        else if (this.gravityDirection === 1 || this.gravityDirection === 3) {
            if (wasd.up.isDown) {
                this.setVelocityY(-speed);
            } else if (wasd.down.isDown) {
                this.setVelocityY(speed);
            } else if (!this.isJumpingTransition) {
                // Only stop if not in a jump transition
                this.setVelocityY(0);
            }
        }

        // Coyote Time Logic
        if (this.isOnFloor()) {
            this.coyoteTimer = this.coyoteDuration;
            this.jumpCount = 0;
            this.isJumping = false;
        } else {
            this.coyoteTimer -= delta;
        }

        // Jump Buffer Logic
        if (this.jumpBufferTimer > 0) {
            this.jumpBufferTimer -= delta;
        }

        // Execute Jump if conditions met
        if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
            this.executeJump();
        }
    }

    jumpRequest() {
        this.jumpBufferTimer = this.bufferDuration;
    }

    executeJump() {
        // Consume timers
        this.jumpBufferTimer = 0;
        this.coyoteTimer = 0;

        // Move 2 squares (64px) in 0.5s -> 128 px/s
        const jumpSpeed = 128;
        const jumpDuration = 500; // ms

        let jumpVelX = 0;
        let jumpVelY = 0;

        // Determine jump direction based on CURRENT gravity (before rotation)
        if (this.gravityDirection === 0) jumpVelY = -jumpSpeed;      // Gravity Down -> Jump Up
        else if (this.gravityDirection === 1) jumpVelX = -jumpSpeed; // Gravity Right -> Jump Left
        else if (this.gravityDirection === 2) jumpVelY = jumpSpeed;  // Gravity Up -> Jump Down
        else if (this.gravityDirection === 3) jumpVelX = jumpSpeed;  // Gravity Left -> Jump Right

        // Rotate Gravity immediately
        this.scene.gravitySystem.rotateGravity();

        // Apply velocity
        if (jumpVelX !== 0) this.setVelocityX(jumpVelX);
        if (jumpVelY !== 0) this.setVelocityY(jumpVelY);

        this.jumpCount++;
        this.isJumping = true;
        this.isJumpingTransition = true;

        // Cancel previous timer if exists
        if (this.jumpTimer) {
            this.jumpTimer.remove(false);
        }

        // Stop the specific jump movement after 0.5s
        this.jumpTimer = this.scene.time.delayedCall(jumpDuration, () => {
            this.isJumpingTransition = false;
            // Only stop the axis we jumped on
            if (jumpVelX !== 0) this.setVelocityX(0);
            if (jumpVelY !== 0) this.setVelocityY(0);
        });
    }

    isOnFloor() {
        if (this.gravityDirection === 0) return this.body.blocked.down;
        if (this.gravityDirection === 1) return this.body.blocked.right;
        if (this.gravityDirection === 2) return this.body.blocked.up;
        if (this.gravityDirection === 3) return this.body.blocked.left;
        return false;
    }

    setGravityDirection(dir) {
        this.gravityDirection = dir;
        this.setAngle(-dir * 90);
    }
}

// Spike
class Spike extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, angle = 0) {
        super(scene, x, y, 'spike');
        scene.add.existing(this);
        scene.physics.add.existing(this, true);

        this.setRotationAngle(angle);
    }

    setRotationAngle(angle) {
        this.setAngle(angle);

        this.body.setSize(16, 16);

        if (angle === 0) { // Up
            this.body.setOffset(8, 16);
        } else if (angle === 90) { // Right
            this.body.setOffset(0, 8);
        } else if (angle === 180 || angle === -180) { // Down
            this.body.setOffset(8, 0);
        } else if (angle === -90 || angle === 270) { // Left
            this.body.setOffset(16, 8);
        }
    }
}

// Enemy
class Enemy extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'enemy');
        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setSize(20, 20);
        this.body.setOffset(6, 6);

        this.body.allowGravity = false; // Disable global gravity
        this.body.immovable = true; // Prevent being pushed
        this.speed = 50;
        this.platform = null;
        this.platformsGroup = null;
        this.spikesGroup = null;
        this.orientation = 'top'; // top, bottom, left, right
    }

    attachToPlatform(platforms, spikes) {
        this.platformsGroup = platforms;
        this.spikesGroup = spikes;

        // Find nearest platform for initial placement
        let nearest = null;
        let minDist = Infinity;

        platforms.getChildren().forEach(plat => {
            const dist = Phaser.Math.Distance.Between(this.x, this.y, plat.x, plat.y);
            if (dist < minDist) {
                minDist = dist;
                nearest = plat;
            }
        });

        if (nearest) {
            this.platform = nearest;

            // Determine orientation based on relative position
            const dx = this.x - nearest.x;
            const dy = this.y - nearest.y;

            // Check which face is closest
            if (Math.abs(dx) > Math.abs(dy)) {
                // Horizontal placement (Left or Right side)
                this.orientation = (dx > 0) ? 'right' : 'left';
            } else {
                // Vertical placement (Top or Bottom side)
                this.orientation = (dy > 0) ? 'bottom' : 'top';
            }

            this.snapToSurface();
        }
    }

    snapToSurface() {
        const p = this.platform;
        const halfW = p.displayWidth / 2;
        const halfH = p.displayHeight / 2;
        const myHalf = 16; // 32x32 size

        switch (this.orientation) {
            case 'top':
                this.y = p.y - halfH - myHalf;
                this.setAngle(0);
                this.setVelocity(this.speed, 0);
                break;
            case 'bottom':
                this.y = p.y + halfH + myHalf;
                this.setAngle(180);
                this.setVelocity(this.speed, 0);
                break;
            case 'left':
                this.x = p.x - halfW - myHalf;
                this.setAngle(-90);
                this.setVelocity(0, this.speed);
                break;
            case 'right':
                this.x = p.x + halfW + myHalf;
                this.setAngle(90);
                this.setVelocity(0, this.speed);
                break;
        }
    }

    update() {
        if (!this.platform || !this.platformsGroup) return;

        // Force disable gravity every frame
        this.body.allowGravity = false;
        this.body.gravity.set(0, 0);

        const p = this.platform;
        const halfW = p.displayWidth / 2;
        const halfH = p.displayHeight / 2;
        const myHalf = 16;
        const direction = Math.sign(this.speed);

        // 1. Enforce Position (Stick to surface)
        // 2. Calculate Check Points (Ground and Wall)

        let checkX = this.x;
        let checkY = this.y;
        let groundX = this.x;
        let groundY = this.y;
        let wallX = this.x;
        let wallY = this.y;

        const lookAhead = 20; // Distance to check ahead
        const groundDist = 32; // Distance to check for ground (into the block)

        if (this.orientation === 'top') {
            this.y = p.y - halfH - myHalf; // Enforce Y
            checkX = this.x + (direction * lookAhead);
            groundY = this.y + groundDist; // Look down
            wallY = this.y; // Look straight
            wallX = checkX;
            groundX = checkX;
        }
        else if (this.orientation === 'bottom') {
            this.y = p.y + halfH + myHalf; // Enforce Y
            checkX = this.x + (direction * lookAhead);
            groundY = this.y - groundDist; // Look up
            wallY = this.y;
            wallX = checkX;
            groundX = checkX;
        }
        else if (this.orientation === 'left') {
            this.x = p.x - halfW - myHalf; // Enforce X
            checkY = this.y + (direction * lookAhead);
            groundX = this.x + groundDist; // Look right
            wallX = this.x;
            wallY = checkY;
            groundY = checkY;
        }
        else if (this.orientation === 'right') {
            this.x = p.x + halfW + myHalf; // Enforce X
            checkY = this.y + (direction * lookAhead);
            groundX = this.x - groundDist; // Look left
            wallX = this.x;
            wallY = checkY;
            groundY = checkY;
        }

        // Perform Checks
        const hasGround = this.platformsGroup.getChildren().some(plat =>
            Math.abs(plat.x - groundX) < 20 && Math.abs(plat.y - groundY) < 20
        );

        const hasWall = this.platformsGroup.getChildren().some(plat =>
            Math.abs(plat.x - wallX) < 20 && Math.abs(plat.y - wallY) < 20
        );

        // Check for spikes
        let hasSpike = false;
        if (this.spikesGroup) {
            hasSpike = this.spikesGroup.getChildren().some(spike =>
                Math.abs(spike.x - wallX) < 20 && Math.abs(spike.y - wallY) < 20
            );
        }

        if (!hasGround || hasWall || hasSpike) {
            this.speed *= -1;

            // Apply new velocity immediately
            if (this.orientation === 'top' || this.orientation === 'bottom') {
                this.setVelocityX(this.speed);
            } else {
                this.setVelocityY(this.speed);
            }

            // Update platform reference if we moved to a new block
            this.updatePlatformRef(groundX, groundY);
        } else {
            this.updatePlatformRef(groundX, groundY);
        }

        // Ensure velocity matches speed
        if (this.orientation === 'top' || this.orientation === 'bottom') {
            if (this.body.velocity.x !== this.speed) this.setVelocityX(this.speed);
            if (this.body.velocity.y !== 0) this.setVelocityY(0);
        } else {
            if (this.body.velocity.y !== this.speed) this.setVelocityY(this.speed);
            if (this.body.velocity.x !== 0) this.setVelocityX(0);
        }
    }

    updatePlatformRef(gx, gy) {
        // Find the platform block we are currently "standing" on (or walking towards)
        // This keeps the reference updated as we move across multiple blocks
        const currentGround = this.platformsGroup.getChildren().find(plat =>
            Math.abs(plat.x - gx) < 20 && Math.abs(plat.y - gy) < 20
        );
        if (currentGround) {
            this.platform = currentGround;
        }
    }
}

// Finish Line
class FinishLine extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'finish');
        scene.add.existing(this);
        scene.physics.add.existing(this, true);

        this.body.setSize(34, 34);
        this.body.setOffset(-1, -1);
    }
}

// Level Editor
class LevelEditor extends Phaser.Scene {
    constructor() {
        super({ key: 'LevelEditor' });
    }

    preload() {
        // Ensure assets are available (if not loaded by MainMenu/GameScene yet)
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });

        // Player
        if (!this.textures.exists('player')) {
            graphics.fillStyle(0x00ff00);
            graphics.fillRect(0, 0, 32, 32);
            graphics.generateTexture('player', 32, 32);
        }

        // Platform
        if (!this.textures.exists('platform')) {
            graphics.clear();
            graphics.fillStyle(0x888888);
            graphics.fillRect(0, 0, 32, 32);
            graphics.lineStyle(4, 0x555555); // Darker border
            graphics.strokeRect(0, 0, 32, 32);
            graphics.generateTexture('platform', 32, 32);
        }

        // Spike
        if (!this.textures.exists('spike')) {
            graphics.clear();
            // Main red triangle
            graphics.fillStyle(0xff0000);
            graphics.beginPath();
            graphics.moveTo(0, 32);
            graphics.lineTo(16, 0);
            graphics.lineTo(32, 32);
            graphics.closePath();
            graphics.fillPath();

            // Darker right side
            graphics.fillStyle(0xcc0000);
            graphics.beginPath();
            graphics.moveTo(16, 0);
            graphics.lineTo(32, 32);
            graphics.lineTo(16, 32);
            graphics.closePath();
            graphics.fillPath();

            graphics.generateTexture('spike', 32, 32);
        }

        // Enemy
        if (!this.textures.exists('enemy')) {
            graphics.clear();
            // Body
            graphics.fillStyle(0xff00ff);
            graphics.fillCircle(16, 16, 16);

            // Eyes
            graphics.fillStyle(0xffffff);
            graphics.fillCircle(10, 12, 4);
            graphics.fillCircle(22, 12, 4);
            graphics.fillStyle(0x000000);
            graphics.fillCircle(10, 12, 1.5);
            graphics.fillCircle(22, 12, 1.5);

            // Angry Eyebrows
            graphics.lineStyle(2, 0x000000);
            graphics.beginPath();
            graphics.moveTo(6, 8);
            graphics.lineTo(14, 12);
            graphics.moveTo(18, 12);
            graphics.lineTo(26, 8);
            graphics.strokePath();

            // Sharp Teeth Mouth
            graphics.beginPath();
            graphics.moveTo(10, 22);
            graphics.lineTo(12, 26);
            graphics.lineTo(14, 22);
            graphics.lineTo(16, 26);
            graphics.lineTo(18, 22);
            graphics.lineTo(20, 26);
            graphics.lineTo(22, 22);
            graphics.strokePath();

            graphics.generateTexture('enemy', 32, 32);
        }

        // Finish Line
        if (!this.textures.exists('finish')) {
            graphics.clear();
            graphics.fillStyle(0xffd700); // Gold
            graphics.fillRect(0, 0, 32, 32);
            graphics.lineStyle(4, 0xb8860b); // Darker gold
            graphics.strokeRect(0, 0, 32, 32);
            graphics.generateTexture('finish', 32, 32);
        }
    }

    create() {
        this.gridSize = 32;
        this.currentTool = 'platform'; // platform, spike, enemy, finish, playerStart
        this.levelData = {
            platforms: [],
            spikes: [],
            enemies: [],
            finishLines: [],
            playerStart: { x: 100, y: 450 }
        };
        this.lastPlacedSpike = null;

        // Expand World Bounds
        this.physics.world.setBounds(0, 0, 3200, 2400);
        this.cameras.main.setBounds(0, 0, 3200, 2400);

        this.uiGroup = this.add.group();

        this.createUI();
        this.createGrid();

        this.isDrawing = false;

        this.input.on('pointerdown', (pointer) => {
            if (pointer.x < 100) return;
            this.isDrawing = true;
            this.handleInput(pointer);
        });

        this.input.on('pointerup', () => {
            this.isDrawing = false;
        });

        this.input.on('pointermove', (pointer) => {
            if (this.isDrawing) {
                this.handleInput(pointer);
            }
        });

        // Disable context menu
        this.input.mouse.disableContextMenu();

        this.marker = this.add.graphics();
        this.marker.lineStyle(2, 0xffffff, 1);
        this.marker.strokeRect(0, 0, 32, 32);

        // Camera Controls
        this.wasd = this.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D
        });

        // Zoom Controls
        this.input.on('wheel', (pointer, gameObjects, deltaX, deltaY, deltaZ) => {
            const newZoom = this.cameras.main.zoom - deltaY * 0.001;
            this.cameras.main.zoom = Phaser.Math.Clamp(newZoom, 0.25, 2);
        });

        // Setup UI Camera
        this.uiCamera = this.cameras.add(0, 0, 800, 600);
        this.uiCamera.ignore([this.objectsContainer, this.gridGraphics, this.marker]);
        this.cameras.main.ignore(this.uiGroup);

        // ESC Key
        this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

        this.isTransitioning = false;

        // Cleanup on shutdown
        this.events.on('shutdown', this.shutdown, this);
    }

    shutdown() {
        this.input.removeAllListeners();
        this.input.keyboard.removeAllListeners();
        if (this.escKey) {
            this.input.keyboard.removeKey(this.escKey);
        }

        // Destroy generated textures to force regeneration
        const textures = ['player', 'platform', 'spike', 'enemy', 'finish'];
        textures.forEach(key => {
            if (this.textures.exists(key)) {
                this.textures.remove(key);
            }
        });

        this.events.off('shutdown', this.shutdown, this);
    }

    update(time, delta) {
        // ESC to Main Menu
        if (!this.isTransitioning && Phaser.Input.Keyboard.JustDown(this.escKey)) {
            this.isTransitioning = true;
            this.scene.start('MainMenu');
            return;
        }

        // Camera Movement
        const camSpeed = 500;
        if (this.wasd.left.isDown) {
            this.cameras.main.scrollX -= camSpeed * (delta / 1000);
        }
        if (this.wasd.right.isDown) {
            this.cameras.main.scrollX += camSpeed * (delta / 1000);
        }
        if (this.wasd.up.isDown) {
            this.cameras.main.scrollY -= camSpeed * (delta / 1000);
        }
        if (this.wasd.down.isDown) {
            this.cameras.main.scrollY += camSpeed * (delta / 1000);
        }

        const pointer = this.input.activePointer;
        const worldPoint = pointer.positionToCamera(this.cameras.main);
        const worldX = worldPoint.x;
        const worldY = worldPoint.y;

        const x = Math.floor(worldX / this.gridSize) * this.gridSize;
        const y = Math.floor(worldY / this.gridSize) * this.gridSize;

        this.marker.x = x;
        this.marker.y = y;

        // Show ghost of current tool
        this.marker.clear();

        // Hide marker if zoomed out
        if (this.cameras.main.zoom < 0.95) {
            return;
        }

        this.marker.lineStyle(2, 0xffffff, 1);
        this.marker.strokeRect(0, 0, 32, 32);

        if (this.currentTool === 'platform') this.marker.fillStyle(0x888888, 0.5);
        else if (this.currentTool === 'spike') this.marker.fillStyle(0xff0000, 0.5);
        else if (this.currentTool === 'enemy') this.marker.fillStyle(0xff00ff, 0.5);
        else if (this.currentTool === 'finish') this.marker.fillStyle(0xffd700, 0.5);
        else if (this.currentTool === 'playerStart') this.marker.fillStyle(0x00ff00, 0.5);


        this.marker.fillRect(0, 0, 32, 32);
    }

    createUI() {
        const bg = this.add.rectangle(0, 0, 100, 600, 0x333333).setOrigin(0).setScrollFactor(0);
        this.uiGroup.add(bg);

        const tools = ['platform', 'spike', 'enemy', 'finish', 'playerStart'];
        let y = 20;

        const toolsLabel = this.add.text(10, y, 'TOOLS', { fontSize: '16px', fontStyle: 'bold' }).setScrollFactor(0);
        this.uiGroup.add(toolsLabel);
        y += 30;

        tools.forEach(tool => {
            const btn = this.add.text(10, y, tool.toUpperCase(), {
                fontSize: '12px',
                backgroundColor: this.currentTool === tool ? '#666' : '#444',
                padding: { x: 5, y: 5 }
            }).setInteractive({ useHandCursor: true }).setScrollFactor(0);

            btn.on('pointerdown', () => {
                this.currentTool = tool;
                this.updateUIButtons();
            });

            // Store reference to update visual state
            btn.setData('toolName', tool);
            this.toolButtons = this.toolButtons || [];
            this.toolButtons.push(btn);
            this.uiGroup.add(btn);

            y += 30;
        });

        y += 10;
        y += 10;
        const actionsLabel = this.add.text(10, y, 'ACTIONS', { fontSize: '16px', fontStyle: 'bold' }).setScrollFactor(0);
        this.uiGroup.add(actionsLabel);
        y += 30;

        const saveBtn = this.add.text(10, y, 'SAVE JSON', { fontSize: '12px', backgroundColor: '#004400', padding: 5 })
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0)
            .on('pointerdown', () => this.saveLevel());
        this.uiGroup.add(saveBtn);

        y += 30;
        const saveSlotBtn = this.add.text(10, y, 'SAVE TO SLOT', { fontSize: '12px', backgroundColor: '#006600', padding: 5 })
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0)
            .on('pointerdown', () => this.saveToSlot());
        this.uiGroup.add(saveSlotBtn);



        y += 30;
        const loadBtn = this.add.text(10, y, 'LOAD JSON', { fontSize: '12px', backgroundColor: '#000044', padding: 5 })
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0)
            .on('pointerdown', () => this.loadLevel());
        this.uiGroup.add(loadBtn);

        y += 30;
        const loadSlotBtn = this.add.text(10, y, 'LOAD SLOT', { fontSize: '12px', backgroundColor: '#000066', padding: 5 })
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0)
            .on('pointerdown', () => this.loadFromSlot());
        this.uiGroup.add(loadSlotBtn);

        y += 30;
        const testBtn = this.add.text(10, y, 'TEST LEVEL', { fontSize: '12px', backgroundColor: '#444400', padding: 5 })
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0)
            .on('pointerdown', () => this.testLevel());
        this.uiGroup.add(testBtn);

        y += 30;
        const clearBtn = this.add.text(10, y, 'CLEAR', { fontSize: '12px', backgroundColor: '#440000', padding: 5 })
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0)
            .on('pointerdown', () => this.clearLevel());
        this.uiGroup.add(clearBtn);

        y += 30;
        const menuBtn = this.add.text(10, y, 'MENU', { fontSize: '12px', backgroundColor: '#444', padding: 5 })
            .setInteractive({ useHandCursor: true })
            .setScrollFactor(0)
            .on('pointerdown', () => {
                window.location.href = 'index.html';
            });
        this.uiGroup.add(menuBtn);

        // Rotate Spike Panel (Top Right)
        let rx = 700;
        let ry = 20;

        // Background for panel
        this.rotatePanelBg = this.add.rectangle(rx + 40, ry + 50, 100, 120, 0x000000, 0.7).setScrollFactor(0);
        this.uiGroup.add(this.rotatePanelBg);

        this.rotateLabel = this.add.text(rx, ry, 'ROTATE SPIKE', { fontSize: '12px', fontStyle: 'bold' }).setScrollFactor(0);
        this.uiGroup.add(this.rotateLabel);
        ry += 30;

        this.rotateLeftBtn = this.add.text(rx, ry, 'CCW (-90)', {
            fontSize: '12px',
            backgroundColor: '#444',
            padding: { x: 5, y: 5 }
        }).setInteractive({ useHandCursor: true }).setScrollFactor(0);
        this.uiGroup.add(this.rotateLeftBtn);

        this.rotateLeftBtn.on('pointerdown', () => this.rotateLastSpike(-90));

        ry += 40;
        this.rotateRightBtn = this.add.text(rx, ry, 'CW (+90)', {
            fontSize: '12px',
            backgroundColor: '#444',
            padding: { x: 5, y: 5 }
        }).setInteractive({ useHandCursor: true }).setScrollFactor(0);
        this.uiGroup.add(this.rotateRightBtn);

        this.rotateRightBtn.on('pointerdown', () => this.rotateLastSpike(90));

        // Initial visibility check
        this.updateUIButtons();

        // Initial visibility check
        this.updateUIButtons();


        // Check URL for slot to load
        const urlParams = new URLSearchParams(window.location.search);
        const slotToLoad = urlParams.get('slot');
        if (slotToLoad) {
            // Small delay to ensure everything is ready
            this.time.delayedCall(100, () => {
                this.loadFromSlot(parseInt(slotToLoad));
            });
        }
    }

    updateUIButtons() {
        this.toolButtons.forEach(btn => {
            btn.setBackgroundColor(btn.getData('toolName') === this.currentTool ? '#666' : '#444');
        });

        const isSpikeTool = this.currentTool === 'spike';
        if (this.rotatePanelBg) this.rotatePanelBg.setVisible(isSpikeTool);
        if (this.rotateLabel) this.rotateLabel.setVisible(isSpikeTool);
        if (this.rotateLeftBtn) this.rotateLeftBtn.setVisible(isSpikeTool);
        if (this.rotateRightBtn) this.rotateRightBtn.setVisible(isSpikeTool);
    }

    createGrid() {
        this.gridGraphics = this.add.graphics();
        this.gridGraphics.lineStyle(1, 0x444444, 0.5);
        for (let x = 100; x < 3200; x += this.gridSize) {
            this.gridGraphics.moveTo(x, 0);
            this.gridGraphics.lineTo(x, 2400);
        }
        for (let y = 0; y < 2400; y += this.gridSize) {
            this.gridGraphics.moveTo(100, y);
            this.gridGraphics.lineTo(3200, y);
        }
        this.gridGraphics.strokePath();

        this.objectsContainer = this.add.container();
    }

    handleInput(pointer) {
        if (pointer.x < 100) return; // Ignore clicks on UI panel (screen space)

        // Use World Coordinates relative to Main Camera (zoomed)
        const worldPoint = pointer.positionToCamera(this.cameras.main);
        const worldX = worldPoint.x;
        const worldY = worldPoint.y;

        const x = Math.floor(worldX / this.gridSize) * this.gridSize + this.gridSize / 2;
        const y = Math.floor(worldY / this.gridSize) * this.gridSize + this.gridSize / 2;

        if (pointer.rightButtonDown()) {
            this.removeObjectAt(x, y);
        } else {
            this.placeObject(x, y);
        }
    }

    placeObject(x, y) {
        // Check if object of same type already exists at this spot
        const existing = this.objectsContainer.list.find(child =>
            Math.abs(child.x - x) < 1 && Math.abs(child.y - y) < 1
        );

        if (existing) {
            const type = existing.getData('type');
            if (type === this.currentTool) {
                return; // Already exists, skip
            }
            // Different type, remove it
            this.removeObjectAt(x, y);
        }

        let obj;
        if (this.currentTool === 'platform') {
            obj = this.add.image(x, y, 'platform');
            this.levelData.platforms.push({ x, y });
        } else if (this.currentTool === 'spike') {
            // Check for auto-rotation based on neighbors
            let angle = 0;
            const neighbors = {
                top: this.hasPlatformAt(x, y - 32),
                bottom: this.hasPlatformAt(x, y + 32),
                left: this.hasPlatformAt(x - 32, y),
                right: this.hasPlatformAt(x + 32, y)
            };

            // Point AWAY from platform
            if (neighbors.bottom) angle = 0; // Point Up (default)
            else if (neighbors.top) angle = 180; // Point Down
            else if (neighbors.left) angle = 90; // Point Right
            else if (neighbors.right) angle = -90; // Point Left

            obj = this.add.image(x, y, 'spike');
            obj.setAngle(angle);
            this.levelData.spikes.push({ x, y, angle });
            this.lastPlacedSpike = obj;
        } else if (this.currentTool === 'enemy') {
            obj = this.add.image(x, y, 'enemy');
            this.levelData.enemies.push({ x, y });
        } else if (this.currentTool === 'finish') {
            obj = this.add.image(x, y, 'finish');
            this.levelData.finishLines.push({ x, y });
        } else if (this.currentTool === 'playerStart') {
            // Only one player start
            this.objectsContainer.list.forEach(child => {
                if (child.getData('type') === 'playerStart') child.destroy();
            });
            obj = this.add.image(x, y, 'player');
            obj.setTint(0x00ff00);
            this.levelData.playerStart = { x, y };
        }

        if (obj) {
            obj.setData('type', this.currentTool);
            this.objectsContainer.add(obj);
        }
    }

    hasPlatformAt(x, y) {
        return this.levelData.platforms.some(p => p.x === x && p.y === y);
    }

    removeObjectAt(x, y) {
        // Find object at x,y
        const children = this.objectsContainer.list;
        for (let i = children.length - 1; i >= 0; i--) {
            const child = children[i];
            if (Math.abs(child.x - x) < 1 && Math.abs(child.y - y) < 1) {

                // Special case: If tool is SPIKE and object is SPIKE, rotate it instead of removing
                // But only if we are in 'spike' tool mode.

                const type = child.getData('type');

                if (this.currentTool === 'spike' && type === 'spike') {
                    // Removed click-to-rotate logic as per request
                }

                if (type === 'platform') {
                    this.levelData.platforms = this.levelData.platforms.filter(p => p.x !== x || p.y !== y);
                } else if (type === 'spike') {
                    this.levelData.spikes = this.levelData.spikes.filter(s => s.x !== x || s.y !== y);
                    if (this.lastPlacedSpike === child) {
                        this.lastPlacedSpike = null;
                    }
                } else if (type === 'enemy') {
                    this.levelData.enemies = this.levelData.enemies.filter(e => e.x !== x || e.y !== y);
                } else if (type === 'finish') {
                    this.levelData.finishLines = this.levelData.finishLines.filter(f => f.x !== x || f.y !== y);
                }

                child.destroy();
                return true; // Return true if removed
            }
        }
        return false;
    }

    saveLevel() {
        const json = JSON.stringify(this.levelData);
        console.log(json);
        alert('Level JSON logged to console. Copy it to save.');
    }

    saveToSlot() {
        const slot = prompt('Enter Slot Number (1-15):');
        if (slot) {
            const slotNum = parseInt(slot);
            if (slotNum >= 1 && slotNum <= 15) {
                const json = JSON.stringify(this.levelData);
                localStorage.setItem('level_' + slotNum, json);

                // Try to save via local server
                fetch('/save-level', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ slot: slotNum, levelData: this.levelData }),
                })
                    .then(response => {
                        if (response.ok) {
                            alert('Level saved to Slot ' + slotNum + ' and exported to levels/ folder!');
                        } else {
                            throw new Error('Server returned error');
                        }
                    })
                    .catch(error => {
                        console.warn('Local server not found or error, falling back to download.', error);
                        this.downloadLevelFile(slotNum, this.levelData);
                        alert('Level saved to Slot ' + slotNum + '. File download triggered (Server not running).');
                    });

            } else {
                alert('Invalid Slot Number. Please enter 1-15.');
            }
        }
    }

    exportToFile() {
        const slot = prompt('Enter Slot Number for File (1-15):');
        if (slot) {
            const slotNum = parseInt(slot);
            if (slotNum >= 1 && slotNum <= 15) {
                this.downloadLevelFile(slotNum, this.levelData);
            } else {
                alert('Invalid Slot Number. Please enter 1-15.');
            }
        }
    }

    exportAllLevels() {
        let count = 0;
        for (let i = 1; i <= 15; i++) {
            const json = localStorage.getItem('level_' + i);
            if (json) {
                try {
                    const data = JSON.parse(json);
                    // Delay download to prevent browser blocking multiple downloads
                    setTimeout(() => {
                        this.downloadLevelFile(i, data);
                    }, count * 500);
                    count++;
                } catch (e) {
                    console.error('Failed to parse level ' + i, e);
                }
            }
        }
        if (count === 0) {
            alert('No saved levels found in slots 1-15.');
        } else {
            alert(`Found ${count} levels. Downloading... Please allow multiple file downloads if prompted.`);
        }
    }

    downloadLevelFile(slotNum, levelData) {
        const json = JSON.stringify(levelData, null, 2);
        const fileContent = `window.LEVELS = window.LEVELS || {};\nwindow.LEVELS[${slotNum}] = ${json};`;

        const blob = new Blob([fileContent], { type: 'text/javascript' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `level_${slotNum}.js`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    loadFromSlot(slotNum) {
        if (!slotNum) {
            const slot = prompt('Enter Slot Number (1-15):');
            if (slot) slotNum = parseInt(slot);
        }

        if (slotNum) {
            const json = localStorage.getItem('level_' + slotNum);
            if (json) {
                try {
                    const data = JSON.parse(json);
                    this.levelData = data;
                    this.rebuildVisuals();
                    console.log('Loaded level from slot ' + slotNum);
                } catch (e) {
                    alert('Failed to load level from slot ' + slotNum);
                }
            } else {
                alert('No level found in slot ' + slotNum);
            }
        }
    }

    loadLevel() {
        const json = prompt('Paste Level JSON here:');
        if (json) {
            try {
                const data = JSON.parse(json);
                this.levelData = data;
                this.rebuildVisuals();
            } catch (e) {
                alert('Invalid JSON');
            }
        }
    }

    rebuildVisuals() {
        this.objectsContainer.removeAll(true);

        this.levelData.platforms.forEach(p => {
            const obj = this.add.image(p.x, p.y, 'platform');
            obj.setData('type', 'platform');
            this.objectsContainer.add(obj);
        });

        this.levelData.spikes.forEach(s => {
            const obj = this.add.image(s.x, s.y, 'spike');
            obj.setAngle(s.angle || 0);
            obj.setData('type', 'spike');
            this.objectsContainer.add(obj);
        });

        this.levelData.enemies.forEach(e => {
            const obj = this.add.image(e.x, e.y, 'enemy');
            obj.setData('type', 'enemy');
            this.objectsContainer.add(obj);
        });

        if (this.levelData.finishLines) {
            this.levelData.finishLines.forEach(f => {
                const obj = this.add.image(f.x, f.y, 'finish');
                obj.setData('type', 'finish');
                this.objectsContainer.add(obj);
            });
        }

        if (this.levelData.playerStart) {
            const obj = this.add.image(this.levelData.playerStart.x, this.levelData.playerStart.y, 'player');
            obj.setTint(0x00ff00);
            obj.setData('type', 'playerStart');
            this.objectsContainer.add(obj);
        }
    }

    testLevel() {
        this.scene.start('GameScene', { levelData: this.levelData });
    }

    clearLevel() {
        this.levelData = {
            platforms: [],
            spikes: [],
            enemies: [],
            finishLines: [],
            playerStart: { x: 100, y: 450 }
        };
        this.objectsContainer.removeAll(true);
        this.lastPlacedSpike = null;
    }

    rotateLastSpike(angleChange) {
        if (this.lastPlacedSpike && this.lastPlacedSpike.active) {
            let angle = this.lastPlacedSpike.angle;
            angle += angleChange;
            // Normalize angle
            if (angle >= 360) angle -= 360;
            if (angle < -360) angle += 360;

            this.lastPlacedSpike.setAngle(angle);

            // Update data
            const spikeData = this.levelData.spikes.find(s => s.x === this.lastPlacedSpike.x && s.y === this.lastPlacedSpike.y);
            if (spikeData) {
                spikeData.angle = angle;
            }
        }
    }
}

// Main Menu
class MainMenu extends Phaser.Scene {
    constructor() {
        super({ key: 'MainMenu' });
    }

    create() {
        const { width, height } = this.scale;

        this.add.text(width / 2, height / 3, 'How to fall?', {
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

        const tutorialBtn = this.add.text(width / 2, height / 2 + 80, 'TUTORIAL LEVEL', {
            fontSize: '32px',
            fill: '#ffff00',
            backgroundColor: '#333',
            padding: { x: 20, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        this.isTransitioning = false;

        startBtn.on('pointerdown', () => {
            if (this.isTransitioning) return;
            this.isTransitioning = true;
            this.scene.start('LevelSelectScene');
        });

        tutorialBtn.on('pointerdown', () => {
            if (this.isTransitioning) return;
            this.isTransitioning = true;
            this.startTutorialLevel();
        });

        // Cleanup on shutdown
        this.events.on('shutdown', this.shutdown, this);
    }

    shutdown() {
        this.input.removeAllListeners();
        this.events.off('shutdown', this.shutdown, this);
    }

    startTutorialLevel() {
        // Load Level 1 but with isTutorial flag
        this.scene.start('GameScene', { levelIndex: 1, isTutorial: true });
    }
}

// Level Select Scene
class LevelSelectScene extends Phaser.Scene {
    constructor() {
        super({ key: 'LevelSelectScene' });
    }

    create() {
        const { width, height } = this.scale;

        this.add.text(width / 2, 50, 'SELECT LEVEL', {
            fontSize: '48px',
            fill: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.editMode = false;

        const gridCols = 5;
        const gridRows = 3;
        const btnSize = 80;
        const padding = 20;
        const startX = (width - (gridCols * (btnSize + padding))) / 2 + btnSize / 2;
        const startY = 150;

        let levelCount = 1;

        for (let r = 0; r < gridRows; r++) {
            for (let c = 0; c < gridCols; c++) {
                const x = startX + c * (btnSize + padding);
                const y = startY + r * (btnSize + padding);

                const btnBg = this.add.rectangle(x, y, btnSize, btnSize, 0x00ff00)
                    .setInteractive({ useHandCursor: true });

                const btnText = this.add.text(x, y, levelCount.toString(), {
                    fontSize: '32px',
                    fill: '#000000',
                    fontStyle: 'bold'
                }).setOrigin(0.5);

                const currentLevel = levelCount;
                const savedLevelKey = 'level_' + currentLevel;
                const hasSavedLevel = localStorage.getItem(savedLevelKey) !== null;
                const hasFileLevel = window.LEVELS && window.LEVELS[currentLevel];

                if (hasSavedLevel) {
                    btnBg.setFillStyle(0xffd700); // Gold for local save
                } else if (hasFileLevel) {
                    btnBg.setFillStyle(0x00ffff); // Cyan for file save
                }

                // Hover effects
                btnBg.on('pointerover', () => {
                    if (hasSavedLevel) btnBg.setFillStyle(0xffea00);
                    else if (hasFileLevel) btnBg.setFillStyle(0xccffff);
                    else btnBg.setFillStyle(0x00cc00);
                });
                btnBg.on('pointerout', () => {
                    if (hasSavedLevel) btnBg.setFillStyle(0xffd700);
                    else if (hasFileLevel) btnBg.setFillStyle(0x00ffff);
                    else btnBg.setFillStyle(0x00ff00);
                });

                // Click
                btnBg.on('pointerdown', () => {
                    this.startLevel(currentLevel);
                });

                levelCount++;
            }
        }

        // Back Button
        const backBtn = this.add.text(width / 2, height - 50, 'BACK', {
            fontSize: '24px',
            fill: '#ffffff',
            backgroundColor: '#444',
            padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        this.isTransitioning = false;

        backBtn.on('pointerdown', () => {
            if (this.isTransitioning) return;
            this.isTransitioning = true;
            this.scene.start('MainMenu');
        });

        this.input.keyboard.on('keydown-ESC', () => {
            if (this.isTransitioning) return;
            this.isTransitioning = true;
            this.scene.start('MainMenu');
        });

        // Cleanup on shutdown
        this.events.on('shutdown', this.shutdown, this);
    }

    shutdown() {
        this.input.removeAllListeners();
        this.input.keyboard.removeAllListeners();
        this.events.off('shutdown', this.shutdown, this);
    }

    startLevel(levelIndex) {
        if (this.isTransitioning) return;
        this.isTransitioning = true;

        // Check for saved level data (Local Storage has priority)
        const savedLevelKey = 'level_' + levelIndex;
        const savedJson = localStorage.getItem(savedLevelKey);

        let levelData;

        if (savedJson) {
            try {
                levelData = JSON.parse(savedJson);
                console.log('Loaded custom level from localStorage for slot ' + levelIndex);
            } catch (e) {
                console.error('Failed to parse saved level:', e);
            }
        }

        // If no local save, check for file-based level
        if (!levelData && window.LEVELS && window.LEVELS[levelIndex]) {
            levelData = window.LEVELS[levelIndex];
            console.log('Loaded file-based level for slot ' + levelIndex);
        }

        if (!levelData) {
            // Default Example Level
            levelData = {
                platforms: [
                    { x: 400, y: 568, scaleX: 25, scaleY: 2 },
                    { x: 200, y: 400, scaleX: 5, scaleY: 1 },
                    { x: 600, y: 300, scaleX: 5, scaleY: 1 },
                    { x: 400, y: 150, scaleX: 2, scaleY: 1 }
                ],
                spikes: [
                    { x: 200, y: 370 },
                    { x: 600, y: 270 }
                ],
                enemies: [
                    { x: 400, y: 530, patrolDistance: 100 }
                ],
                finishLines: [
                    { x: 700, y: 100 }
                ],
                playerStart: { x: 100, y: 500 }
            };
        }

        this.scene.start('GameScene', { levelData: levelData, levelIndex: levelIndex });
    }
}

// Game Scene
class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    init(data) {
        this.levelData = (data && data.levelData) ? data.levelData : null;
        this.levelIndex = (data && data.levelIndex) ? parseInt(data.levelIndex) : 1;
        this.isTutorial = (data && data.isTutorial) ? data.isTutorial : false;
    }

    preload() {
        // Create simple placeholder graphics if they don't exist
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });

        // Player
        if (!this.textures.exists('player')) {
            graphics.fillStyle(0x00ff00);
            graphics.fillRect(0, 0, 32, 32);
            graphics.generateTexture('player', 32, 32);
        }

        // Platform
        if (!this.textures.exists('platform')) {
            graphics.clear();
            graphics.fillStyle(0x888888);
            graphics.fillRect(0, 0, 32, 32);
            graphics.lineStyle(4, 0x555555); // Darker border
            graphics.strokeRect(0, 0, 32, 32);
            graphics.generateTexture('platform', 32, 32);
        }

        // Spike
        if (!this.textures.exists('spike')) {
            graphics.clear();
            // Main red triangle
            graphics.fillStyle(0xff0000);
            graphics.beginPath();
            graphics.moveTo(0, 32);
            graphics.lineTo(16, 0);
            graphics.lineTo(32, 32);
            graphics.closePath();
            graphics.fillPath();

            // Darker right side
            graphics.fillStyle(0xcc0000);
            graphics.beginPath();
            graphics.moveTo(16, 0);
            graphics.lineTo(32, 32);
            graphics.lineTo(16, 32);
            graphics.closePath();
            graphics.fillPath();

            graphics.generateTexture('spike', 32, 32);
        }

        // Enemy
        if (!this.textures.exists('enemy')) {
            graphics.clear();
            // Body
            graphics.fillStyle(0xff00ff);
            graphics.fillCircle(16, 16, 16);

            // Eyes
            graphics.fillStyle(0xffffff);
            graphics.fillCircle(10, 12, 4);
            graphics.fillCircle(22, 12, 4);
            graphics.fillStyle(0x000000);
            graphics.fillCircle(10, 12, 1.5);
            graphics.fillCircle(22, 12, 1.5);

            // Angry Eyebrows
            graphics.lineStyle(2, 0x000000);
            graphics.beginPath();
            graphics.moveTo(6, 8);
            graphics.lineTo(14, 12);
            graphics.moveTo(18, 12);
            graphics.lineTo(26, 8);
            graphics.strokePath();

            // Sharp Teeth Mouth
            graphics.beginPath();
            graphics.moveTo(10, 22);
            graphics.lineTo(12, 26);
            graphics.lineTo(14, 22);
            graphics.lineTo(16, 26);
            graphics.lineTo(18, 22);
            graphics.lineTo(20, 26);
            graphics.lineTo(22, 22);
            graphics.strokePath();

            graphics.generateTexture('enemy', 32, 32);
        }

        // Finish Line
        if (!this.textures.exists('finish')) {
            graphics.clear();
            graphics.fillStyle(0xffd700); // Gold
            graphics.fillRect(0, 0, 32, 32);
            graphics.lineStyle(4, 0xb8860b); // Darker gold
            graphics.strokeRect(0, 0, 32, 32);
            graphics.generateTexture('finish', 32, 32);
        }
    }

    create() {
        // Set World Bounds to 4000x4000
        this.physics.world.setBounds(0, 0, 4000, 4000);
        this.cameras.main.setBounds(0, 0, 4000, 4000);

        // Hide cursor during gameplay (default)
        this.input.setDefaultCursor('none');

        // Visual Field Boundary
        const graphics = this.add.graphics();
        graphics.lineStyle(4, 0xff0000, 1);
        graphics.strokeRect(0, 0, 4000, 4000);

        this.gravitySystem = new GravitySystem(this);

        // Groups
        this.platforms = this.physics.add.staticGroup();
        this.spikes = this.physics.add.staticGroup();
        this.enemies = this.physics.add.group({ runChildUpdate: true });
        this.finishLines = this.physics.add.staticGroup();

        if (this.levelData) {
            this.loadLevel(this.levelData);
        } else {
            // Try to load by index if data not passed directly
            const data = this.getLevelData(this.levelIndex);
            if (data) {
                this.levelData = data;
                this.loadLevel(data);
            } else {
                this.createDefaultLevel();
            }
        }

        if (this.isTutorial) {
            this.createTutorialPopup();
        }

        // Collisions
        this.physics.add.collider(this.player, this.platforms, null, null, this);
        this.physics.add.collider(this.enemies, this.platforms);

        this.physics.add.overlap(this.player, this.spikes, this.handlePlayerDeath, null, this);
        this.physics.add.overlap(this.player, this.enemies, this.handlePlayerDeath, null, this);
        this.physics.add.overlap(this.player, this.finishLines, this.handleLevelComplete, null, this);

        // World Bounds Death
        this.physics.world.on('worldbounds', (body) => {
            if (body.gameObject === this.player) {
                this.handlePlayerDeath();
            }
        });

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
            if (this.player.active) this.player.jumpRequest();
        });

        this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);



        // Timer
        this.startTime = 0;
        this.gameStarted = false;
        this.isLevelComplete = false;
        this.isPaused = false;

        this.createPauseMenu();

        this.isTransitioning = false;



        // Cleanup on shutdown
        this.events.on('shutdown', this.shutdown, this);
    }

    shutdown() {
        this.input.setDefaultCursor('default'); // Restore cursor
        this.input.removeAllListeners();
        this.input.keyboard.removeAllListeners();
        if (this.escKey) {
            this.input.keyboard.removeKey(this.escKey);
        }

        // Destroy generated textures to force regeneration
        const textures = ['player', 'platform', 'spike', 'enemy', 'finish'];
        textures.forEach(key => {
            if (this.textures.exists(key)) {
                this.textures.remove(key);
            }
        });

        this.events.off('shutdown', this.shutdown, this);
    }

    createPauseMenu() {
        const { width, height } = this.scale;

        this.pauseMenuElements = [];

        // Dark transparent background
        const bg = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.5);
        bg.setScrollFactor(0);
        bg.setDepth(1000);
        bg.setVisible(false);
        this.pauseMenuElements.push(bg);

        // Buttons
        const btnStyle = {
            fontSize: '24px',
            fill: '#ffffff',
            fontFamily: 'Arial',
            fontStyle: 'bold'
        };

        const startY = height / 2 - 50;
        const gap = 60;
        const btnWidth = 200;
        const btnHeight = 50;

        const createButton = (text, y, callback) => {
            const bg = this.add.rectangle(width / 2, y, btnWidth, btnHeight, 0x333333)
                .setStrokeStyle(2, 0x00ff00)
                .setInteractive({ useHandCursor: true })
                .setScrollFactor(0)
                .setDepth(1000)
                .setVisible(false);

            const label = this.add.text(width / 2, y, text, btnStyle)
                .setOrigin(0.5)
                .setScrollFactor(0)
                .setDepth(1000)
                .setVisible(false);

            bg.on('pointerover', () => bg.setFillStyle(0x555555));
            bg.on('pointerout', () => bg.setFillStyle(0x333333));
            bg.on('pointerdown', callback);

            this.pauseMenuElements.push(bg, label);
        };

        createButton('Keep playing', startY, () => this.togglePause());
        createButton('Another level', startY + gap, () => {
            if (this.isTransitioning) return;
            this.isTransitioning = true;
            this.scene.start('LevelSelectScene');
        });
        createButton('Menu', startY + gap * 2, () => {
            if (this.isTransitioning) return;
            this.isTransitioning = true;
            this.scene.start('MainMenu');
        });
    }

    createTutorialPopup() {
        const { width, height } = this.scale;

        // Pause game
        this.physics.pause();
        this.isPaused = true;
        this.input.setDefaultCursor('default'); // Show cursor for popup

        // 1. Semi-transparent background (alpha ~0.5)
        const bg = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.5)
            .setScrollFactor(0)
            .setDepth(2000);

        // 2. Main Table (almost opaque, alpha ~0.9)
        const table = this.add.rectangle(width / 2, height / 2, 600, 300, 0x333333, 0.9)
            .setStrokeStyle(2, 0xffffff)
            .setScrollFactor(0)
            .setDepth(2001);

        // 3. Text
        const textContent = 'Every time you jump, the gravity is changing its direction.\nIt pulls you down, right, up, left, and down again.\nUse "W", "S", "A", "D" to move and "Space" to jump.';

        const text = this.add.text(width / 2, height / 2 - 20, textContent, {
            fontSize: '20px',
            fill: '#ffffff',
            align: 'center',
            wordWrap: { width: 550 }
        }).setOrigin(0.5).setScrollFactor(0).setDepth(2002);

        // 4. OK Button
        const okBtn = this.add.text(width / 2, height / 2 + 100, 'OK', {
            fontSize: '24px',
            fill: '#00ff00',
            backgroundColor: '#222',
            padding: { x: 20, y: 10 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true })
            .setScrollFactor(0).setDepth(2002);

        okBtn.on('pointerdown', () => {
            bg.destroy();
            table.destroy();
            text.destroy();
            okBtn.destroy();

            this.physics.resume();
            this.isPaused = false;
            this.input.setDefaultCursor('none'); // Hide cursor again
        });
    }

    togglePause() {
        this.isPaused = !this.isPaused;

        if (this.isPaused) {
            this.physics.pause();
            this.pauseMenuElements.forEach(el => el.setVisible(true));
            this.input.setDefaultCursor('default'); // Show cursor
        } else {
            this.physics.resume();
            this.pauseMenuElements.forEach(el => el.setVisible(false));
            this.input.setDefaultCursor('none'); // Hide cursor
        }
    }

    createDefaultLevel() {
        // Center of the world is 2000, 2000
        const cx = 2000;
        const cy = 2000;

        // Platform 1: 4 squares size (128px)
        this.platforms.create(cx, cy + 100, 'platform').setDisplaySize(128, 32).refreshBody();

        // Platform 2: 3 squares distance (96px gap) -> 3 squares size (96px)
        this.platforms.create(cx + 208, cy + 100, 'platform').setDisplaySize(96, 32).refreshBody();

        // Extra platforms
        this.platforms.create(cx + 400, cy, 'platform').setDisplaySize(128, 32).refreshBody();
        this.platforms.create(cx + 200, cy - 100, 'platform').setDisplaySize(96, 32).refreshBody();
        this.platforms.create(cx, cy - 200, 'platform').setDisplaySize(128, 32).refreshBody();

        // Spikes
        this.spikes.add(new Spike(this, cx + 100, cy + 150)); // Below P1
        this.spikes.add(new Spike(this, cx + 400, cy - 32));

        // Enemy
        const enemy = new Enemy(this, cx + 400, cy - 50);
        this.enemies.add(enemy);
        enemy.attachToPlatform(this.platforms, this.spikes);

        // Finish Line
        this.finishLines.add(new FinishLine(this, cx + 400, cy - 100));

        // Player Start
        this.player = new Player(this, cx, cy);
        this.player.setCollideWorldBounds(true);
        this.player.body.onWorldBounds = true; // Enable world bounds event
    }

    loadLevel(data) {
        if (data.platforms) {
            data.platforms.forEach(p => {
                const plat = this.platforms.create(p.x, p.y, 'platform');
                plat.setScale(p.scaleX || 1, p.scaleY || 1);
                plat.refreshBody();
            });
        }
        if (data.spikes) {
            data.spikes.forEach(s => {
                this.spikes.add(new Spike(this, s.x, s.y, s.angle));
            });
        }
        if (data.enemies) {
            data.enemies.forEach(e => {
                const enemy = new Enemy(this, e.x, e.y);
                this.enemies.add(enemy);
                enemy.attachToPlatform(this.platforms, this.spikes);
            });
        }
        if (data.finishLines) {
            data.finishLines.forEach(f => {
                this.finishLines.add(new FinishLine(this, f.x, f.y));
            });
        }

        if (data.playerStart) {
            this.player = new Player(this, data.playerStart.x, data.playerStart.y);
        } else {
            this.player = new Player(this, 2000, 2000);
        }

        this.player.setCollideWorldBounds(true);
        this.player.body.onWorldBounds = true;
    }

    update(time, delta) {
        if (Phaser.Input.Keyboard.JustDown(this.escKey)) {
            this.togglePause();
        }

        if (this.isLevelComplete || this.isPaused) return;

        if (!this.gameStarted) {
            // Check for input to start
            if (this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown || this.cursors.down.isDown ||
                this.wasd.left.isDown || this.wasd.right.isDown || this.wasd.up.isDown || this.wasd.down.isDown ||
                Phaser.Input.Keyboard.JustDown(this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE))) {

                this.gameStarted = true;
                this.startTime = time;
            }
        }

        this.player.update(this.cursors, this.wasd, delta);
        this.gravitySystem.update();

        let elapsed = 0;
        if (this.gameStarted) {
            elapsed = (time - this.startTime) / 1000;
        }


    }

    handlePlayerDeath(player, hazard) {
        if (this.isLevelComplete) return;
        if (this.isTransitioning) return;
        this.isTransitioning = true;
        this.scene.restart({ levelData: this.levelData, levelIndex: this.levelIndex });
    }

    handleLevelComplete(player, finishLine) {
        if (this.isLevelComplete) return;
        this.isLevelComplete = true;

        const elapsed = (this.time.now - this.startTime) / 1000;
        this.physics.pause();
        this.player.setTint(0xffff00);
        this.input.setDefaultCursor('default'); // Show cursor for menu

        // UI Overlay
        const { width, height } = this.scale;
        const cx = this.cameras.main.midPoint.x;
        const cy = this.cameras.main.midPoint.y;

        const bg = this.add.rectangle(cx, cy, 400, 300, 0x000000, 0.8);

        this.add.text(cx, cy - 100, 'LEVEL COMPLETE!', {
            fontSize: '32px',
            fill: '#00ff00',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.add.text(cx, cy - 60, `Time: ${elapsed.toFixed(2)}s`, {
            fontSize: '24px',
            fill: '#ffffff'
        }).setOrigin(0.5);

        // 1. Try Again
        const restartBtn = this.add.text(cx, cy - 10, 'TRY AGAIN', {
            fontSize: '20px',
            fill: '#000000',
            backgroundColor: '#00ff00',
            padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        restartBtn.on('pointerdown', () => {
            if (this.isTransitioning) return;
            this.isTransitioning = true;
            this.scene.restart({ levelData: this.levelData, levelIndex: this.levelIndex });
        });

        // 2. Next Level (if available)
        // 2. Next Level (Always show)
        let nextBtnY = cy + 40;

        const nextBtn = this.add.text(cx, nextBtnY, 'NEXT LEVEL', {
            fontSize: '20px',
            fill: '#000000',
            backgroundColor: '#ffff00',
            padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        nextBtn.on('pointerdown', () => {
            if (this.isTransitioning) return;
            this.isTransitioning = true;

            let nextIndex = this.levelIndex + 1;

            // Explicit loop after level 15
            if (this.levelIndex >= 15) {
                nextIndex = 1;
            }

            let targetLevelData = this.getLevelData(nextIndex);
            let targetIndex = nextIndex;

            // If next level doesn't exist, loop back to Level 1
            if (!targetLevelData) {
                targetIndex = 1;
                targetLevelData = this.getLevelData(1);
            }

            if (targetLevelData) {
                this.scene.start('GameScene', { levelData: targetLevelData, levelIndex: targetIndex });
            } else {
                // Fallback if even Level 1 is missing (shouldn't happen usually)
                console.error('No levels found!');
                this.scene.start('MainMenu');
            }
        });

        // Shift Menu button down
        nextBtnY += 50;

        // 3. Menu
        const menuBtn = this.add.text(cx, nextBtnY, 'MENU', {
            fontSize: '20px',
            fill: '#ffffff',
            backgroundColor: '#333',
            padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        menuBtn.on('pointerdown', () => {
            if (this.isTransitioning) return;
            this.isTransitioning = true;
            this.scene.start('MainMenu');
        });
    }

    getLevelData(index) {
        // Check LocalStorage first
        const savedJson = localStorage.getItem('level_' + index);
        if (savedJson) {
            try {
                return JSON.parse(savedJson);
            } catch (e) {
                console.error('Failed to parse saved level:', e);
            }
        }
        // Check File-based levels
        if (window.LEVELS && window.LEVELS[index]) {
            return window.LEVELS[index];
        }
        return null;
    }
}


// Game Config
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
            debug: false
        }
    },
    scene: [MainMenu, LevelSelectScene, GameScene, LevelEditor]
};

// Determine start scene based on URL
if (window.location.href.includes('editor.html')) {
    config.scene = [LevelEditor, GameScene, MainMenu, LevelSelectScene];
} else {
    config.scene = [MainMenu, LevelSelectScene, GameScene, LevelEditor];
}

const game = new Phaser.Game(config);
