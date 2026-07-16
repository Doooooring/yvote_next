/**
 * subject → commentType 매핑 — 파이썬 step3_route/_common/drafts.py의
 * comment_type_for / make_comment와 1:1 동일 규칙. 정당명 목록은 하드코딩하지
 * 않고 /api/adminjae2/terms의 party_lineage에서 받아 주입한다.
 */
import type { DraftComment, S2Item, TermsData } from './types';

const CHEONGWADAE_SUBJECTS = new Set([
  '대통령비서실', '국가안보실', '대통령경호처', '감사원', '국가정보원', '청와대', '대통령실',
]);
const PRESIDENT_SUBJECTS = new Set(['대통령', '대통령 권한대행', '대통령권한대행']);

export function partyNamesFrom(terms: TermsData): Set<string> {
  const names = new Set<string>();
  for (const side of Object.values(terms.partyLineage ?? {})) {
    if (!side || typeof side !== 'object') continue;
    if (side.current_name) names.add(side.current_name);
    for (const entry of [...(side.history ?? []), ...(side.satellites ?? [])]) {
      if (entry?.name) names.add(entry.name);
    }
  }
  return names;
}

export function commentTypeFor(item: S2Item, partyNames: Set<string>): string {
  const subject = (item.subject || '').trim();
  const source = item.source || '';
  if (partyNames.has(subject)) return subject;
  if (source === '국회' || source === '국회의안API' || source.startsWith('국회 ') || subject === '본회의') {
    return '입법부';
  }
  if (source === '헌법재판소' || subject === '헌법재판소') return '헌법재판소';
  if (PRESIDENT_SUBJECTS.has(subject) || CHEONGWADAE_SUBJECTS.has(subject)) return '청와대';
  return '행정부';
}

export function makeComment(item: S2Item, partyNames: Set<string>): DraftComment {
  const subject = (item.subject || '').trim();
  let title = item.title || '';
  if (CHEONGWADAE_SUBJECTS.has(subject) && !title.startsWith('[')) {
    title = `[${subject}] ${title}`;
  }
  return {
    commentType: commentTypeFor(item, partyNames),
    title,
    comment: item.body || '',
    date: item.date,
    url: item.source_url || '',
    source_item_id: item._step3_id,
  };
}
