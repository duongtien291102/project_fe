import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const indexFile = path.join(distDir, 'index.html');

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8', '.mjs': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
    '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
    '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf'
};

const SECURITY_HEADERS = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
};

const sendText = (res, status, body) => {
    res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
    res.end(body);
};

const server = http.createServer((req, res) => {
    let decodedPath;
    try {
        decodedPath = decodeURIComponent((req.url || '/').split('?')[0]);
    } catch {
        return sendText(res, 400, '400 Bad Request');
    }
    if (decodedPath.includes('..') || decodedPath.includes('\0') || decodedPath.includes('/.')) {
        return sendText(res, 403, '403 Forbidden');
    }
    const relativePath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
    const candidate = path.resolve(distDir, relativePath);
    let filePath = null;
    if (candidate.startsWith(distDir + path.sep) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        filePath = candidate;
    } else if (!path.extname(relativePath) && fs.existsSync(indexFile)) {
        filePath = indexFile;
    }
    if (!filePath) return sendText(res, 404, '404 Not Found');
    fs.readFile(filePath, (err, content) => {
        if (err) return sendText(res, 500, '500 Internal Server Error');
        const contentType = MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': contentType, 'Cache-Control': 'no-cache', ...SECURITY_HEADERS });
        res.end(content);
    });
});

const HOST = process.env.HOST || '127.0.0.1';
const startServer = (port) => {
    server.once('error', (err) => {
        if (err.code === 'EADDRINUSE') return startServer(port + 1);
        console.error('Server error:', err);
        process.exit(1);
    });
    server.listen(port, HOST, () => console.log(`Frontend static server listening at http://${HOST}:${port}/ (dist/)`));
};

startServer(parseInt(process.env.PORT, 10) || 2902);
