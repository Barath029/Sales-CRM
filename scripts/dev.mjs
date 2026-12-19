import { spawn } from 'node:child_process';

const PACKAGES = ['@crm/api', '@crm/web'];
const isWin = process.platform === 'win32';
const children = [];
let shuttingDown = false;

function stopChild(child) {
  if (!child.pid || child.killed) return;
  if (isWin) {
    spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' });
  } else {
    child.kill('SIGTERM');
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    stopChild(child);
  }
  process.exit(exitCode);
}

for (const pkg of PACKAGES) {
  const command = isWin ? 'cmd.exe' : 'pnpm';
  const args = isWin
    ? ['/d', '/s', '/c', 'pnpm.cmd', '--filter', pkg, 'run', 'dev']
    : ['--filter', pkg, 'run', 'dev'];

  // Ignore stdin so Vite does not stall when multiple dev processes run together on Windows.
  const child = spawn(command, args, {
    stdio: ['ignore', 'inherit', 'inherit'],
  });

  child.on('exit', (code) => {
    if (!shuttingDown && code !== 0) {
      console.error(`[dev] ${pkg} exited with code ${code}`);
      shutdown(code ?? 1);
    }
  });

  children.push(child);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
