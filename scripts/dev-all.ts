import { spawn } from 'node:child_process';

function run(cmd: string, args: string[]) {
  const p = spawn(cmd, args, {
    stdio: 'inherit',
    shell: false,
  });
  p.on('exit', (code) => {
    process.exit(code ?? 0);
  });
  return p;
}

// Run bot runner + vite dev together.
run('npm', ['run', 'telegram:run']);
run('npm', ['run', 'dev', '--', '--port=3000']);

