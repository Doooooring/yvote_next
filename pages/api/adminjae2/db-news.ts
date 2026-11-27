import type { NextApiRequest, NextApiResponse } from 'next';
import { apiBase, devOnly } from '@utils/server/adminjae2';

/**
 * GET /api/adminjae2/db-news?tab=assembly|president|ccourt&start=YYYY-MM-DD&end=YYYY-MM-DD
 * DB에 있는 뉴스 목록 (우측 보드용). 기간은 탭의 대수/임기 경계.
 *   - assembly: 국회 대수 scope 타입들 × [start, end]
 *   - president: 대통령 임기 scope 타입들 × [start, end]
 *   - ccourt: constitution 전체 (기간 필터 없음 — 사용자 지시)
 */
const ASSEMBLY_TYPES = [
  'bill',
  'plenary',
  'budget',
  'specialcounsel',
  'investigation',
  'inspection',
  'impeachment',
];
const PRESIDENT_TYPES = [
  'executive', 'cabinet', 'diplomat', 'govern', 'debate', 'personnel',
  'weekly', 'northkorea', 'economics', 'others',
];

interface PreviewRow {
  id: number;
  title: string;
  newsType: string;
  state: string;
  date: string | null;
}

async function fetchPreviews(params: Record<string, string>): Promise<PreviewRow[]> {
  const out: PreviewRow[] = [];
  const limit = 200;
  for (let offset = 0; offset < 5000; offset += limit) {
    const qs = new URLSearchParams({
      ...params,
      isAdmin: 'true',
      offset: String(offset),
      limit: String(limit),
    });
    const resp = await fetch(`${apiBase()}/news/previews?${qs}`);
    if (!resp.ok) throw new Error(`previews ${resp.status}`);
    const data = (await resp.json()) as { result: PreviewRow[] };
    const rows = data.result ?? [];
    out.push(...rows.map(({ id, title, newsType, state, date }) => ({ id, title, newsType, state, date })));
    if (rows.length < limit) break;
  }
  return out;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!devOnly(req, res)) return;
  const tab = String(req.query.tab || '');
  const start = String(req.query.start || '');
  const end = String(req.query.end || '');

  let types: string[];
  const range: Record<string, string> = {};
  if (tab === 'assembly') {
    types = ASSEMBLY_TYPES;
  } else if (tab === 'president') {
    types = PRESIDENT_TYPES;
  } else if (tab === 'ccourt') {
    types = ['constitution'];
  } else {
    return res.status(400).json({ error: 'tab=assembly|president|ccourt 필요' });
  }
  if (tab !== 'ccourt') {
    if (start) range.startDate = start;
    if (end) range.endDate = end;
  }

  try {
    const perType = await Promise.all(
      types.map((newsType) => fetchPreviews({ newsType, ...range })),
    );
    const news = perType.flat().sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')));
    res.json({ news });
  } catch (err) {
    res.status(502).json({ error: `yvote-api 조회 실패 — 백엔드(:3000) 확인: ${String(err)}` });
  }
}
