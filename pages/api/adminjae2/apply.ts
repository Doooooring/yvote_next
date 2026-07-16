import fs from 'fs';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { devOnly, weekDir } from '@utils/server/adminjae2';

/**
 * POST /api/adminjae2/apply — submit 결과를 apply-request.json으로 저장만 한다.
 *
 * 실제 DB 반영은 사용자가 검수 후 직접:
 *   python "db edit functions/apply_week_plan.py" <monday>            # dry-run
 *   python "db edit functions/apply_week_plan.py" <monday> --execute  # 반영
 */
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!devOnly(req, res)) return;
  if (req.method !== 'POST') return res.status(405).end();

  const { week, label, actions } = req.body ?? {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(week)) || !Array.isArray(actions)) {
    return res.status(400).json({ error: 'body {week, label, actions[]} 필요' });
  }

  const dir = weekDir(String(week));
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, 'apply-request.json');
  fs.writeFileSync(filePath, JSON.stringify({ week, label, actions }, null, 2), 'utf-8');

  // TODO(사용자 검수 후 활성화): 저장 즉시 자동 반영하려면 아래 주석 해제.
  // 지금은 사용자가 apply_week_plan.py를 dry-run으로 확인하고 --execute한다.
  // const { spawnSync } = await import('child_process');
  // const py = spawnSync(automationPython(),
  //   [path.join('db edit functions', 'apply_week_plan.py'), String(week), '--execute'],
  //   { cwd: automationDir(), encoding: 'utf-8' });
  // if (py.status !== 0) return res.status(500).json({ error: py.stderr });

  const creates = actions.filter((a: { type: string }) => a.type === 'create_news').length;
  const appends = actions.filter((a: { type: string }) => a.type === 'append_comments').length;
  res.json({ saved: filePath, creates, appends });
}
