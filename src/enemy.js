export default class Enemy extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, distance = 100) {
        super(scene, x, y, 'enemy');
        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.startX = x;
        this.patrolDistance = distance;
        this.direction = 1;
        this.speed = 100;

        this.setVelocityX(this.speed);
    }

    update() {
        // Simple patrol logic
        if (this.x >= this.startX + this.patrolDistance) {
            this.direction = -1;
            this.setVelocityX(-this.speed);
        } else if (this.x <= this.startX - this.patrolDistance) {
            this.direction = 1;
            this.setVelocityX(this.speed);
        }
    }
}
