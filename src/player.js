export default class Player extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'player');
        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setCollideWorldBounds(true);
        this.setBounce(0.1);
        this.setDrag(1000);
        this.setMaxVelocity(300, 600);

        this.jumpCount = 0;
        this.maxJumps = 2;
        this.isJumping = false;

        // "Down" relative to the player, initially standard down
        this.gravityDirection = 0; // 0: Down, 1: Right, 2: Up, 3: Left
    }

    update(cursors, wasd) {
        const speed = 200;
        const jumpForce = 400;

        // Reset velocity for the axis we are controlling
        // We need to adapt controls based on gravity direction

        let moveLeft = cursors.left.isDown || wasd.left.isDown;
        let moveRight = cursors.right.isDown || wasd.right.isDown;
        let moveUp = cursors.up.isDown || wasd.up.isDown;
        let moveDown = cursors.down.isDown || wasd.down.isDown;

        // Depending on gravity direction, "Left/Right" means different world axes
        // 0: Down (Standard) -> Left/Right is X axis
        // 1: Right -> Left/Right is Y axis (Up/Down visually)
        // 2: Up -> Left/Right is X axis (inverted)
        // 3: Left -> Left/Right is Y axis (Down/Up visually)

        if (this.gravityDirection === 0) { // Gravity Down
            if (moveLeft) this.setVelocityX(-speed);
            else if (moveRight) this.setVelocityX(speed);
            else this.setVelocityX(0);
        } else if (this.gravityDirection === 1) { // Gravity Right
            if (moveLeft) this.setVelocityY(-speed); // "Left" is Up
            else if (moveRight) this.setVelocityY(speed); // "Right" is Down
            else this.setVelocityY(0);
        } else if (this.gravityDirection === 2) { // Gravity Up
            if (moveLeft) this.setVelocityX(speed); // "Left" is Right (inverted)
            else if (moveRight) this.setVelocityX(-speed);
            else this.setVelocityX(0);
        } else if (this.gravityDirection === 3) { // Gravity Left
            if (moveLeft) this.setVelocityY(speed); // "Left" is Down
            else if (moveRight) this.setVelocityY(-speed); // "Right" is Up
            else this.setVelocityY(0);
        }

        // Reset jump count if touching "floor" (relative to gravity)
        if (this.isOnFloor()) {
            this.jumpCount = 0;
            this.isJumping = false;
        }
    }

    jump() {
        if (this.jumpCount < this.maxJumps) {
            const jumpForce = 400;

            // Apply jump velocity opposite to gravity
            if (this.gravityDirection === 0) this.setVelocityY(-jumpForce);
            else if (this.gravityDirection === 1) this.setVelocityX(-jumpForce);
            else if (this.gravityDirection === 2) this.setVelocityY(jumpForce);
            else if (this.gravityDirection === 3) this.setVelocityX(jumpForce);

            this.jumpCount++;
            this.isJumping = true;

            // Trigger gravity rotation
            this.scene.gravitySystem.rotateGravity();
        }
    }

    isOnFloor() {
        // Check blocked status based on gravity direction
        if (this.gravityDirection === 0) return this.body.blocked.down;
        if (this.gravityDirection === 1) return this.body.blocked.right;
        if (this.gravityDirection === 2) return this.body.blocked.up;
        if (this.gravityDirection === 3) return this.body.blocked.left;
        return false;
    }

    setGravityDirection(dir) {
        this.gravityDirection = dir;
        // Rotate sprite to match
        this.setAngle(-dir * 90);
    }
}
