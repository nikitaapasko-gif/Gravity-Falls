const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const LEVELS_DIR = path.join(__dirname, 'levels');

const mimeTypes = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpg',
    '.gif': 'image/gif',
};

const server = http.createServer((req, res) => {
    console.log(`${req.method} ${req.url}`);

    // API Endpoint: Save Level
    if (req.method === 'POST' && req.url === '/save-level') {
        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
        });
        req.on('end', () => {
            try {
                const data = JSON.parse(body);
                const slotNum = data.slot;
                const levelData = data.levelData;

                if (!slotNum || !levelData) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: 'Missing slot or levelData' }));
                    return;
                }

                // Ensure levels directory exists
                if (!fs.existsSync(LEVELS_DIR)) {
                    fs.mkdirSync(LEVELS_DIR, { recursive: true });
                }

                const filename = `level_${slotNum}.js`;
                const filePath = path.join(LEVELS_DIR, filename);

                // Format as the game expects: window.LEVELS[...] = ...
                const fileContent = `window.LEVELS = window.LEVELS || {};\nwindow.LEVELS[${slotNum}] = ${JSON.stringify(levelData, null, 2)};`;

                const exists = fs.existsSync(filePath);
                if (exists) {
                    console.log(`Overwriting existing file: ${filePath}`);
                }

                fs.writeFile(filePath, fileContent, err => {
                    if (err) {
                        console.error('Error writing file:', err);
                        res.writeHead(500, { 'Content-Type': 'application/json' });
                        res.end(JSON.stringify({ error: 'Failed to write file' }));
                    } else {
                        console.log(`Saved level to ${filePath}`);
                        res.writeHead(200, { 'Content-Type': 'application/json' });
                        res.end(JSON.stringify({ success: true, path: filePath, replaced: exists }));
                    }
                });
            } catch (e) {
                console.error('Error parsing JSON:', e);
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Invalid JSON' }));
            }
        });
        return;
    }

    // Static File Serving
    let filePath = '.' + req.url;
    if (filePath === './') {
        filePath = './index.html';
    }

    const extname = String(path.extname(filePath)).toLowerCase();
    const contentType = mimeTypes[extname] || 'application/octet-stream';

    fs.readFile(filePath, (error, content) => {
        if (error) {
            if (error.code === 'ENOENT') {
                res.writeHead(404);
                res.end('File not found');
            } else {
                res.writeHead(500);
                res.end('Sorry, check with the site admin for error: ' + error.code + ' ..\n');
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}/`);
    console.log(`Open http://localhost:${PORT}/editor.html to use the Level Editor`);
});
