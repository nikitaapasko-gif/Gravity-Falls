export default class WindZone extends Phaser.GameObjects.Zone {
    constructor(scene, x, y, width, height, forceX, forceY) {
        super(scene, x, y, width, height);
        scene.add.existing(this);
        scene.physics.add.existing(this, true); // Static body for overlap checks

        this.forceX = forceX;
        this.forceY = forceY;

        // Visual debug
        const graphics = scene.add.graphics();
        graphics.lineStyle(2, 0x00ffff, 0.5);
        graphics.strokeRect(x - width / 2, y - height / 2, width, height);

        // Draw arrows
        const centerX = x;
        const centerY = y;
        graphics.beginPath();
        graphics.moveTo(centerX, centerY);
        graphics.lineTo(centerX + forceX * 0.1, centerY + forceY * 0.1);
        graphics.strokePath();
    }

    applyForce(player) {
        // Apply acceleration or velocity modification
        // We'll add to velocity for a "wind" feel
        player.body.velocity.x += this.forceX * 0.016; // approximate dt
        player.body.velocity.y += this.forceY * 0.016;
    }
}
