export default class Spike extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y) {
        super(scene, x, y, 'spike');
        scene.add.existing(this);
        scene.physics.add.existing(this, true); // Static body

        // Adjust hitbox to be a bit smaller/triangular if possible, but box is fine for now
        this.body.setSize(24, 24);
        this.body.setOffset(4, 8);
    }
}
