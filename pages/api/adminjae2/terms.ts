import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { devOnly, readJsonIfExists } from '@utils/server/adminjae2';
import { automationDir } from '@utils/server/automationRuntime';

/**
 * GET /api/adminjae2/terms — 국회 대수·대통령 임기·정당 계보.
 * 단일 출처: yvote_automation/korean_reference/*.json (하드코딩 금지).
 */
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!devOnly(req, res)) return;
  const ref = path.join(automationDir(), 'korean_reference');
  res.json({
    assemblies: readJsonIfExists(path.join(ref, 'assemblies.json')) ?? [],
    presidents: readJsonIfExists(path.join(ref, 'presidential_terms.json')) ?? [],
    partyLineage: readJsonIfExists(path.join(ref, 'party_lineage.json')) ?? {},
  });
}
