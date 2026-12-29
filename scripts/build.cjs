const fs = require('node:fs/promises');
const path = require('node:path');
const { transform } = require('esbuild');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'src');
const output = path.join(root, 'dist');

async function buildDirectory(from, to) {
  await fs.mkdir(to, { recursive: true });
  for (const entry of await fs.readdir(from, { withFileTypes: true })) {
    const input = path.join(from, entry.name);
    const destination = path.join(to, entry.name);
    if (entry.isDirectory()) {
      await buildDirectory(input, destination);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name);
      if (ext === '.js' || ext === '.css') {
        const { code } = await transform(await fs.readFile(input, 'utf8'), {
          loader: ext === '.js' ? 'js' : 'css',
          minify: true,
          target: 'es2020',
          charset: 'utf8',
          legalComments: 'inline',
          sourcefile: path.relative(source, input),
        });
        await fs.writeFile(destination, code, 'utf8');
      } else {
        // O HTML e demais recursos são copiados, preservando a ordem dos scripts.
        await fs.copyFile(input, destination);
      }
    } else {
      throw new Error('Recurso não suportado: ' + entry.name);
    }
  }
}

async function main() {
  const temporary = await fs.mkdtemp(path.join(root, '.build-'));
  try {
    await buildDirectory(source, temporary);
    await fs.rm(output, { recursive: true, force: true });
    await fs.rename(temporary, output);
    console.log('Build concluído: dist/');
  } finally {
    await fs.rm(temporary, { recursive: true, force: true });
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
