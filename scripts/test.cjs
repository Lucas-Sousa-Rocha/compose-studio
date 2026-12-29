// Testa tanto o fonte quanto os arquivos gerados para produção.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const root = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'compose-studio-test-'));
function run(script, args = [], env = process.env) {
  execFileSync(process.execPath, [path.join(root, script), ...args], {
    cwd: root,
    stdio: 'inherit',
    env,
  });
}
try {
  run('scripts/build.cjs');
  for (const target of ['src', 'dist']) {
    const env = { ...process.env, COMPOSE_STUDIO_TEST_TARGET: target };
    const matrix = path.join(temp, target + '.ndjson');
    console.log('\nTestando ' + target + '/');
    run('tests/core.test.cjs', [], env);
    run('tests/theme.test.cjs', [], env);
    run('tests/matrix.test.cjs', [matrix], env);
    run('tests/windows.test.cjs', [matrix], env);
  }
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
