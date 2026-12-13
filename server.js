const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const root = __dirname;
const port = Number(process.env.PORT || 4173);
const optimizedImages = new Set([
  '/shopflow-cover.svg',
  '/next-trip-cover.svg',
  '/customer-reviews-cover.svg',
]);
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

function sendFile(response, filePath, method) {
  fs.readFile(filePath, (error, content) => {
    if (error) {
      response.writeHead(error.code === 'ENOENT' ? 404 : 500);
      response.end(error.code === 'ENOENT' ? 'Not found' : 'Unable to read file');
      return;
    }

    response.writeHead(200, {
      'Content-Length': content.length,
      'Content-Type': mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(method === 'HEAD' ? undefined : content);
  });
}

http.createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end('Method not allowed');
    return;
  }

  let requestUrl;
  try {
    requestUrl = new URL(request.url, 'http://localhost');
  } catch {
    response.writeHead(400);
    response.end('Bad request');
    return;
  }

  if (requestUrl.pathname === '/_next/image') {
    const source = requestUrl.searchParams.get('url');
    if (!optimizedImages.has(source)) {
      response.writeHead(404);
      response.end('Image not found');
      return;
    }

    sendFile(response, path.join(root, source.slice(1)), request.method);
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(requestUrl.pathname);
  } catch {
    response.writeHead(400);
    response.end('Bad request');
    return;
  }

  const filePath = path.resolve(root, `.${pathname}`);
  const relativePath = path.relative(root, filePath);
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  sendFile(
    response,
    pathname.endsWith('/') ? path.join(filePath, 'index.html') : filePath,
    request.method,
  );
}).listen(port, '127.0.0.1', () => {
  console.log(`Portfolio preview available at http://127.0.0.1:${port}`);
});
