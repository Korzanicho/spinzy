import { spawnSync } from 'node:child_process';

import { CLI_ENTRY_PATH, packageRoot } from './testSupport.ts';

export interface CliResult {
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
}

export function runCli(...args: string[]): CliResult {
  const result = spawnSync(process.execPath, [CLI_ENTRY_PATH, ...args], {
    cwd: packageRoot,
    encoding: 'utf8',
    env: { ...process.env, FORCE_COLOR: '1', INIT_CWD: packageRoot },
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}
