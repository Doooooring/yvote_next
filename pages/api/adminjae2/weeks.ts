import type { NextApiRequest, NextApiResponse } from 'next';
import {
  BACKFILL_END,
  BACKFILL_START,
  addDays,
  completedWeeks,
  devOnly,
  nextPendingWeek,
  weekLabel,
} from '@utils/server/adminjae2';

/** GET /api/adminjae2/weeks — 진행 상태 + 다음 주차 + 전체 주 목록. */
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!devOnly(req, res)) return;
  const completed = completedWeeks();
  const next = nextPendingWeek();
  const all: Array<{ monday: string; label: string; done: boolean }> = [];
  const done = new Set(completed);
  for (let cur = BACKFILL_START; cur <= BACKFILL_END; cur = addDays(cur, 7)) {
    all.push({ monday: cur, label: weekLabel(cur), done: done.has(cur) });
  }
  res.json({
    completed,
    next: next ? { monday: next, label: weekLabel(next) } : null,
    all,
  });
}
