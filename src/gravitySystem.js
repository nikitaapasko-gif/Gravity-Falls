export default class GravitySystem {
    constructor(scene) {
        this.scene = scene;
        this.direction = 0; // 0: Down, 1: Right, 2: Up, 3: Left
        this.gravityStrength = 600;
        this.isRotating = false;
    }

    update() {
        // Continuous updates if needed
    }

    rotateGravity() {
        // Rotate 90 degrees Counter-Clockwise
        // 0 (Down) -> 1 (Right) -> 2 (Up) -> 3 (Left) -> 0
        // Wait, standard rotation: 
        // If we want to rotate the world CCW, gravity vector rotates CCW.
        // Down (0, 1) -> Right (1, 0) -> Up (0, -1) -> Left (-1, 0)

        // Let's define direction index:
        // 0: Down
        // 1: Right
        // 2: Up
        // 3: Left

        this.direction = (this.direction + 1) % 4;

        this.updatePhysicsGravity();
        this.updateCamera();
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

    updateCamera() {
        // Rotate camera to keep "Down" at the bottom
        // If gravity is Right (1), we want the camera to rotate -90 deg so Right becomes Down visually?
        // No, if gravity is Right, the player falls to the Right.
        // To make it look like they are falling Down, we need to rotate the camera so that Right is at the bottom.
        // That means rotating the camera -90 degrees (CCW) relative to the world?
        // Let's trace:
        // Dir 0 (Down): Cam 0
        // Dir 1 (Right): Cam -90 (so Right is Down)
        // Dir 2 (Up): Cam -180
        // Dir 3 (Left): Cam -270 (or 90)

        const targetAngle = -this.direction * 90;

        this.scene.tweens.add({
            targets: this.scene.cameras.main,
            rotation: Phaser.Math.DegToRad(targetAngle),
            duration: 500,
            ease: 'Cubic.easeOut'
        });
    }
}
