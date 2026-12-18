import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const viteCli = path.join(backendDir, 'node_modules', 'vite', 'bin', 'vite.js');
const children = [
  spawn(process.execPath, ['src/server.js'], { cwd: backendDir, stdio: 'inherit', env: process.env }),
  spawn(process.execPath, [viteCli, '--config', 'web/vite.config.js', '--host', '127.0.0.1'], { cwd: backendDir, stdio: 'inherit', env: process.env }),
];

let stopping = false;
function stop(signal = 'SIGTERM') {
  if (stopping) return;
  stopping = true;
  for (const child of children) if (!child.killed) child.kill(signal);
}

for (const child of children) child.on('exit', (code) => {
  if (!stopping && code !== 0) process.exitCode = code ?? 1;
  stop();
});
process.on('SIGINT', () => stop('SIGINT'));
process.on('SIGTERM', () => stop('SIGTERM'));
