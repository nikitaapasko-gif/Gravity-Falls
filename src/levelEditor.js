export default class LevelEditor extends Phaser.Scene {
    constructor() {
        super({ key: 'LevelEditor' });
    }

    create() {
        this.gridSize = 32;
        this.selectedTool = 'platform'; // platform, spike, enemy, wind, player
        this.objects = [];

        // UI Background
        this.add.rectangle(0, 0, 800, 60, 0x333333).setOrigin(0);

        // Tool Buttons
        this.createToolButton(10, 10, 'Platform', 'platform', 0x888888);
        this.createToolButton(100, 10, 'Spike', 'spike', 0xff0000);
        this.createToolButton(180, 10, 'Enemy', 'enemy', 0xff00ff);
        this.createToolButton(260, 10, 'Wind', 'wind', 0x00ffff);
        this.createToolButton(340, 10, 'Player', 'player', 0x00ff00);

        // Action Buttons
        this.createActionButton(600, 10, 'Save', () => this.saveLevel());
        this.createActionButton(680, 10, 'Load', () => this.loadLevel());
        this.createActionButton(750, 10, 'Test', () => this.testLevel());
        this.createActionButton(500, 10, 'Clear', () => this.clearLevel());
        this.createActionButton(400, 10, 'Example', () => this.loadExampleLevel());

        // Grid Marker
        this.marker = this.add.graphics();
        this.marker.lineStyle(2, 0xffffff, 1);
        this.marker.strokeRect(0, 0, this.gridSize, this.gridSize);

        // Input
        this.input.on('pointermove', (pointer) => {
            const x = Math.floor(pointer.x / this.gridSize) * this.gridSize;
            const y = Math.floor(pointer.y / this.gridSize) * this.gridSize;
            this.marker.x = x;
            this.marker.y = y;
        });

        this.input.on('pointerdown', (pointer) => {
            if (pointer.y < 60) return; // Ignore clicks on UI

            const x = Math.floor(pointer.x / this.gridSize) * this.gridSize;
            const y = Math.floor(pointer.y / this.gridSize) * this.gridSize;

            if (pointer.rightButtonDown()) {
                this.removeObjectAt(x, y);
            } else {
                this.placeObject(x, y);
            }
        });

        // Disable context menu
        this.input.mouse.disableContextMenu();
    }

    createToolButton(x, y, text, tool, color) {
        const btn = this.add.text(x, y, text, {
            fontSize: '16px',
            fill: '#fff',
            backgroundColor: '#555',
            padding: { x: 5, y: 5 }
        }).setInteractive({ useHandCursor: true });

        btn.on('pointerdown', () => {
            this.selectedTool = tool;
            console.log('Selected tool:', tool);
        });
    }

    createActionButton(x, y, text, callback) {
        const btn = this.add.text(x, y, text, {
            fontSize: '16px',
            fill: '#fff',
            backgroundColor: '#000',
            padding: { x: 5, y: 5 }
        }).setInteractive({ useHandCursor: true });

        btn.on('pointerdown', callback);
    }

    placeObject(x, y) {
        // Remove existing at this spot first (simple overlap check)
        this.removeObjectAt(x, y);

        let objData = { type: this.selectedTool, x, y };
        let visual;

        if (this.selectedTool === 'platform') {
            visual = this.add.rectangle(x + 16, y + 16, 32, 32, 0x888888);
        } else if (this.selectedTool === 'spike') {
            visual = this.add.triangle(x + 16, y + 16, 0, 32, 16, 0, 32, 32, 0xff0000);
        } else if (this.selectedTool === 'enemy') {
            visual = this.add.circle(x + 16, y + 16, 16, 0xff00ff);
        } else if (this.selectedTool === 'wind') {
            visual = this.add.rectangle(x + 16, y + 16, 32, 32, 0x00ffff, 0.5);
            objData.width = 32;
            objData.height = 32;
            objData.forceX = 0;
            objData.forceY = -500; // Default up
        } else if (this.selectedTool === 'player') {
            // Only one player start
            this.objects = this.objects.filter(o => o.type !== 'player');
            // Remove visual for old player start if any (not tracking visuals strictly here for simplicity, but should)
            // For prototype, just add new one
            visual = this.add.rectangle(x + 16, y + 16, 32, 32, 0x00ff00);
        }

        if (visual) {
            objData.visual = visual; // Store reference to remove later
            this.objects.push(objData);
        }
    }

    removeObjectAt(x, y) {
        const idx = this.objects.findIndex(o => o.x === x && o.y === y);
        if (idx !== -1) {
            const obj = this.objects[idx];
            if (obj.visual) obj.visual.destroy();
            this.objects.splice(idx, 1);
        }
    }

    clearLevel() {
        this.objects.forEach(o => {
            if (o.visual) o.visual.destroy();
        });
        this.objects = [];
    }

    saveLevel() {
        const levelData = this.objects.map(({ visual, ...data }) => data); // Exclude visual object
        const json = JSON.stringify(levelData);
        console.log('Level Data:', json);
        localStorage.setItem('savedLevel', json);
        alert('Level Saved to LocalStorage!');
    }

    loadLevel() {
        const json = localStorage.getItem('savedLevel');
        if (json) {
            this.clearLevel();
            const levelData = JSON.parse(json);
            levelData.forEach(o => {
                this.selectedTool = o.type;
                this.placeObject(o.x, o.y);
            });
        }
    }

    loadExampleLevel() {
        this.clearLevel();
        const exampleData = [
            { "type": "platform", "x": 0, "y": 544 }, { "type": "platform", "x": 32, "y": 544 }, { "type": "platform", "x": 64, "y": 544 }, { "type": "platform", "x": 96, "y": 544 },
            { "type": "platform", "x": 128, "y": 544 }, { "type": "platform", "x": 160, "y": 544 }, { "type": "platform", "x": 192, "y": 544 }, { "type": "platform", "x": 224, "y": 544 },
            { "type": "platform", "x": 300, "y": 400 }, { "type": "platform", "x": 332, "y": 400 }, { "type": "platform", "x": 364, "y": 400 },
            { "type": "spike", "x": 332, "y": 368 },
            { "type": "platform", "x": 500, "y": 300 }, { "type": "platform", "x": 532, "y": 300 },
            { "type": "enemy", "x": 500, "y": 268 },
            { "type": "wind", "x": 600, "y": 400, "width": 32, "height": 32, "forceX": 0, "forceY": -500 },
            { "type": "player", "x": 64, "y": 450 }
        ];

        exampleData.forEach(o => {
            this.selectedTool = o.type;
            this.placeObject(o.x, o.y);
        });
    }

    testLevel() {
        const levelData = this.objects.map(({ visual, ...data }) => data);
        this.scene.start('GameScene', { levelData });
    }
}
