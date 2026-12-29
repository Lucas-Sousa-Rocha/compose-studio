// Servidor de desenvolvimento local, não destinado a produção.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const target = process.argv[2];
if (!['src', 'dist'].includes(target)) throw new Error('Use src ou dist.');
const root = path.resolve(__dirname, '..', target);
const port = Number(process.argv[3] || (target === 'src' ? 5173 : 4173));
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Porta inválida.');

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
};

const server = http.createServer(async (req, res) => {
  try {
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const parts = pathname.split('/').filter(Boolean);
    if (parts.some((part) => part.startsWith('.') || /[\\:\x00]/.test(part))) {
      res.writeHead(404).end();
      return;
    }
    const file = path.join(root, ...(parts.length ? parts : ['index.html']));
    const mime = types[path.extname(file)];
    if (!mime) {
      res.writeHead(404).end();
      return;
    }
    const actual = await fs.realpath(file);
    const realRoot = await fs.realpath(root);
    if (!actual.startsWith(realRoot + path.sep)) {
      res.writeHead(404).end();
      return;
    }
    const data = await fs.readFile(actual);
    res.writeHead(200, {
      'Content-Type': mime,
      'Content-Length': data.length,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(404).end('Arquivo não encontrado.');
  }
});
server.on('error', (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log(`Compose Studio (${target}): http://127.0.0.1:${port}`);
});
