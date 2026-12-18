import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = +process.env.PORT || 3020;
const DIST = path.resolve(process.env.DIST);
const BASE = '';
// Loopback only: on shared Wi-Fi anyone on the network could otherwise read
// the project files. For phone testing over the LAN: HOST=0.0.0.0 node serve.mjs
const HOST = process.env.HOST || '127.0.0.1';

const mime = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.mjs': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
};

http.createServer((req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    res.writeHead(400);
    res.end('400 Bad Request');
    return;
  }

  // Strip the base prefix
  if (urlPath.startsWith(BASE)) {
    urlPath = urlPath.slice(BASE.length) || '/';
  }

  // Resolve file path within dist
  let filePath = path.join(DIST, urlPath === '/' ? 'index.html' : urlPath);
  // path.join resolves "..", so never serve anything outside dist.
  if (!filePath.startsWith(DIST + path.sep)) {
    res.writeHead(403);
    res.end('403 Forbidden');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();

  function serveFile(fp) {
    fs.readFile(fp, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('404 Not Found');
        return;
      }
      const contentType = mime[path.extname(fp).toLowerCase()] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    });
  }

  fs.access(filePath, fs.constants.F_OK, err => {
    if (!err && ext) {
      // File exists with an extension — serve it directly
      serveFile(filePath);
      return;
    }
    // Mirror .htaccess: /menu → menu.html (prerendered page), anything else → app.html shell
    const pagePath = filePath.replace(/[\\/]+$/, '') + '.html';
    fs.access(pagePath, fs.constants.F_OK, pageErr => {
      if (!ext && !pageErr) return serveFile(pagePath);
      const shell = path.join(DIST, 'app.html');
      fs.access(shell, fs.constants.F_OK, shellErr => serveFile(shellErr ? path.join(DIST, 'index.html') : shell));
    });
  });
}).listen(PORT, HOST, () => console.log(`Server running at http://localhost:${PORT}${BASE}/`));
