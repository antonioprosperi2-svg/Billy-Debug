const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const port = Number(process.env.PORT) || 8080;
const host = '127.0.0.1';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg'
};

function isInside(file) {
  const relative = path.relative(root, file);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

function send(res, status, body, type) {
  res.writeHead(status, {
    'Content-Type': type || 'text/plain; charset=utf-8',
    'Cache-Control': 'no-cache'
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${host}:${port}`);
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    send(res, 400, 'Bad request');
    return;
  }

  if (pathname.includes('\0')) {
    send(res, 400, 'Bad request');
    return;
  }

  const requested = path.normalize(path.join(root, pathname));
  if (!isInside(requested)) {
    send(res, 403, 'Forbidden');
    return;
  }

  fs.stat(requested, (statError, stat) => {
    if (statError) {
      send(res, 404, 'Not found');
      return;
    }

    const file = stat.isDirectory() ? path.join(requested, 'index.html') : requested;
    if (!isInside(file)) {
      send(res, 403, 'Forbidden');
      return;
    }

    fs.readFile(file, (readError, data) => {
      if (readError) {
        send(res, 404, 'Not found');
        return;
      }
      const type = types[path.extname(file).toLowerCase()] || 'application/octet-stream';
      send(res, 200, data, type);
    });
  });
});

server.listen(port, host, () => {
  console.log(`Billy Debug is running at http://${host}:${port}`);
});
