import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { devOnly, weekDir, weekMondayOf } from '@utils/server/adminjae2';
import { automationDir, automationPython } from '@utils/server/automationRuntime';

/**
 * POST /api/adminjae2/run-week  body {monday?: string, force?: boolean}
 * run_week.py를 detach로 실행하고 즉시 반환. 진행 상태는 status.json 폴링.
 */
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!devOnly(req, res)) return;
  if (req.method !== 'POST') return res.status(405).end();

  const monday = weekMondayOf(String(req.body?.monday || ''));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(monday)) {
    return res.status(400).json({ error: 'monday (YYYY-MM-DD) 필요' });
  }

  const dir = weekDir(monday);
  fs.mkdirSync(dir, { recursive: true });
  const logFd = fs.openSync(path.join(dir, 'run.log'), 'a');
  const args = ['run_week.py', monday, ...(req.body?.force ? ['--force'] : [])];
  const child = spawn(automationPython(), args, {
    cwd: automationDir(),
    detached: true,
    stdio: ['ignore', logFd, logFd],
  });
  child.unref();
  fs.closeSync(logFd);

  res.json({ monday, pid: child.pid, log: path.join(dir, 'run.log') });
}
