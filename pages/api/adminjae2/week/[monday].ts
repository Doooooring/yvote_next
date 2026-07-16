import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { addDays, devOnly, readJsonIfExists, weekDir, weekLabel, weekMondayOf } from '@utils/server/adminjae2';
import { automationDir } from '@utils/server/automationRuntime';

interface DayFile {
  date: string;
  count: number;
  items: Array<Record<string, unknown>>;
  votes?: Array<Record<string, unknown>>;
}

function mergeDays(resultsDir: string, monday: string): Array<Record<string, unknown>> {
  const out: Array<Record<string, unknown>> = [];
  for (let i = 0; i < 7; i += 1) {
    const day = addDays(monday, i);
    const payload = readJsonIfExists<DayFile>(path.join(resultsDir, `${day}.json`));
    if (!payload) continue;
    for (const item of payload.items ?? []) out.push({ ...item, day });
  }
  return out;
}

/**
 * GET /api/adminjae2/week/[monday] — 한 주의 모든 데이터.
 * status/manifest(run_week 산출) + step1/step2 원자료 + week-plan(draft/leftover).
 */
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!devOnly(req, res)) return;
  const monday = weekMondayOf(String(req.query.monday || ''));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(monday)) {
    return res.status(400).json({ error: 'monday (YYYY-MM-DD) 필요' });
  }
  const auto = automationDir();
  const dir = weekDir(monday);

  res.json({
    monday,
    label: weekLabel(monday),
    status: readJsonIfExists(path.join(dir, 'status.json')),
    manifest: readJsonIfExists(path.join(dir, 'manifest.json')),
    applied: readJsonIfExists(path.join(dir, 'applied.json')),
    applyRequestSaved: readJsonIfExists(path.join(dir, 'apply-request.json')) != null,
    step1Items: mergeDays(path.join(auto, 'step1_scrape', 'results'), monday),
    step2Items: mergeDays(path.join(auto, 'step2_polish', 'results'), monday),
    weekPlan: readJsonIfExists(
      path.join(auto, 'step3_route', 'results', 'weeks', `${monday}-week-plan.json`),
    ),
  });
}
