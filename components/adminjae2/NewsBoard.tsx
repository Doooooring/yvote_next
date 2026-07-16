/** 우측 절반 — 드롭 타겟 보드. 이번 주 초안(항상 표시) + DB 뉴스 탭(국회대수/대통령임기/헌재). */
import { useMemo, useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { useQuery } from '@tanstack/react-query';
import styled from 'styled-components';

import { NewsType, newsTypesToKor } from '@utils/interface/news';
import type { Assignment, DbNewsRow, Draft, S2Item, TermEntry, TermsData } from './types';
import { ACCENT, ACCENT_BG, Btn, Chip, FilterInput, INK, MUTED, PaneScroll, SectionLabel, SmallNote, TabButton, TabRow, cardBase } from './ui';

type Tab = 'assembly' | 'president' | 'ccourt';

interface Props {
  weekMonday: string;
  drafts: Draft[];
  terms: TermsData;
  assignments: Assignment[];
  itemsById: Record<string, S2Item>;
  onUnassign: (itemId: string) => void;
  onNewNews: () => void;
}

function korType(t: string): string {
  try {
    return newsTypesToKor(t as NewsType);
  } catch {
    return t;
  }
}

function DropRow({
  dropId,
  title,
  sub,
  count,
  children,
}: {
  dropId: string;
  title: string;
  sub?: React.ReactNode;
  count: number;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { setNodeRef, isOver } = useDroppable({ id: dropId });
  return (
    <Row ref={setNodeRef} $over={isOver}>
      <button type="button" className="rowhead" onClick={() => setOpen((v) => !v)}>
        <span className="rowtitle">{title}</span>
        {sub}
        {count > 0 ? <span className="badge">{count}</span> : null}
      </button>
      {open && children}
    </Row>
  );
}

function termKey(t: TermEntry): string {
  return t.num != null ? String(t.num) : t.name ?? '';
}

function termLabel(t: TermEntry): string {
  return t.num != null ? `제${t.num}대 국회` : `${t.name} (${t.start.slice(0, 4)}~${t.end ? t.end.slice(0, 4) : ''})`;
}

export default function NewsBoard({
  weekMonday,
  drafts,
  terms,
  assignments,
  itemsById,
  onUnassign,
  onNewNews,
}: Props) {
  const [tab, setTab] = useState<Tab>('president');
  const [filter, setFilter] = useState('');

  const termList: TermEntry[] = tab === 'assembly' ? terms.assemblies : tab === 'president' ? terms.presidents : [];
  const defaultTerm = useMemo(() => {
    const cur = termList.find((t) => t.start <= weekMonday && (!t.end || weekMonday <= t.end));
    return cur ? termKey(cur) : termList.length ? termKey(termList[termList.length - 1]) : '';
  }, [termList, weekMonday]);
  const [termSel, setTermSel] = useState<Record<Tab, string>>({ assembly: '', president: '', ccourt: '' });
  const selectedKey = termSel[tab] || defaultTerm;
  const selected = termList.find((t) => termKey(t) === selectedKey);

  const { data, isFetching, error } = useQuery({
    queryKey: ['aj2-db-news', tab, selectedKey],
    queryFn: async (): Promise<{ news: DbNewsRow[] }> => {
      const qs = new URLSearchParams({ tab });
      if (tab !== 'ccourt' && selected) {
        qs.set('start', selected.start);
        qs.set('end', selected.end ?? '9999-12-31');
      }
      const resp = await fetch(`/api/adminjae2/db-news?${qs}`);
      if (!resp.ok) throw new Error((await resp.json()).error ?? `HTTP ${resp.status}`);
      return resp.json();
    },
    staleTime: 60_000,
  });

  const assignedBy = useMemo(() => {
    const map = new Map<string, Assignment[]>();
    for (const a of assignments) {
      const key = a.target.kind === 'db' ? `db-${a.target.newsId}` : `draft-${a.target.draftId}`;
      map.set(key, [...(map.get(key) ?? []), a]);
    }
    return map;
  }, [assignments]);

  const renderAssigned = (dropId: string) => {
    const list = assignedBy.get(dropId) ?? [];
    if (!list.length) return <SmallNote>배정된 자료 없음 — 좌측에서 드래그.</SmallNote>;
    return list.map((a) => (
      <Assigned key={a.itemId}>
        <span className="t">{itemsById[a.itemId]?.title ?? a.itemId}</span>
        <button type="button" onClick={() => onUnassign(a.itemId)}>
          ↩ 되돌리기
        </button>
      </Assigned>
    ));
  };

  const newsRows = useMemo(() => {
    const rows = data?.news ?? [];
    const q = filter.trim();
    return q ? rows.filter((n) => n.title.includes(q)) : rows;
  }, [data, filter]);

  return (
    <>
      <SectionLabel>
        이번 주 초안 ({drafts.length})
        <NewBtn type="button" onClick={onNewNews}>
          ＋ 새 뉴스
        </NewBtn>
      </SectionLabel>
      <DraftArea>
        {drafts.map((d) => {
          const dropId = `draft-${d.draft_id}`;
          const title = d.news?.title ?? d.target_title ?? '(제목 없음)';
          const assignedCount = (assignedBy.get(dropId) ?? []).length;
          return (
            <DropRow
              key={d.draft_id}
              dropId={dropId}
              title={title}
              count={assignedCount}
              sub={
                <>
                  <Chip>{korType(d.news?.newsType ?? 'append')}</Chip>
                  <Chip>{d.action === 'append' ? `기존 #${d.target_news_id}에 추가` : '신규'}</Chip>
                  <span className="meta">
                    {d.handler} · 자료 {d.comments.length}건
                  </span>
                </>
              }
            >
              <SmallNote>{d.reason}</SmallNote>
              {d.comments.map((c) => (
                <SmallNote key={c.source_item_id}>· [{c.commentType}] {c.title}</SmallNote>
              ))}
              {renderAssigned(dropId)}
            </DropRow>
          );
        })}
        {drafts.length === 0 ? <SmallNote>코드가 만든 초안이 없습니다.</SmallNote> : null}
      </DraftArea>

      <TabRow>
        <TabButton $active={tab === 'assembly'} onClick={() => setTab('assembly')}>
          국회대수
        </TabButton>
        <TabButton $active={tab === 'president'} onClick={() => setTab('president')}>
          대통령임기
        </TabButton>
        <TabButton $active={tab === 'ccourt'} onClick={() => setTab('ccourt')}>
          헌법재판소
        </TabButton>
        {tab !== 'ccourt' ? (
          <TermSelect
            value={selectedKey}
            onChange={(e) => setTermSel((s) => ({ ...s, [tab]: e.target.value }))}
          >
            {termList.map((t) => (
              <option key={termKey(t)} value={termKey(t)}>
                {termLabel(t)}
              </option>
            ))}
          </TermSelect>
        ) : null}
      </TabRow>
      <FilterInput placeholder="뉴스 제목 필터" value={filter} onChange={(e) => setFilter(e.target.value)} />
      <PaneScroll>
        {error ? <SmallNote>⚠ {String((error as Error).message)}</SmallNote> : null}
        {isFetching ? <SmallNote>불러오는 중…</SmallNote> : null}
        {newsRows.map((n) => {
          const dropId = `db-${n.id}`;
          return (
            <DropRow
              key={n.id}
              dropId={dropId}
              title={n.title}
              count={(assignedBy.get(dropId) ?? []).length}
              sub={
                <>
                  <Chip>{korType(n.newsType)}</Chip>
                  <span className="meta">
                    #{n.id} · {n.date ?? '날짜 없음'}
                  </span>
                </>
              }
            >
              {renderAssigned(dropId)}
            </DropRow>
          );
        })}
        {!isFetching && newsRows.length === 0 ? <SmallNote>이 범위의 DB 뉴스가 없습니다.</SmallNote> : null}
      </PaneScroll>
    </>
  );
}

const DraftArea = styled.div`
  max-height: 38%;
  overflow-y: auto;
  border-bottom: 2px solid ${INK};
  padding-bottom: 6px;
`;

const Row = styled.div<{ $over: boolean }>`
  ${cardBase}
  border-width: ${({ $over }) => ($over ? '2px' : '1px')};
  border-color: ${({ $over }) => ($over ? ACCENT : INK)};
  background: ${({ $over }) => ($over ? ACCENT_BG : '#ffffff')};

  .rowhead {
    appearance: none;
    border: 0;
    background: none;
    padding: 0;
    width: 100%;
    text-align: left;
    display: flex;
    align-items: baseline;
    gap: 8px;
    flex-wrap: wrap;
    cursor: pointer;
  }

  .rowtitle {
    font-size: 13px;
    font-weight: 700;
    color: ${INK};
    white-space: normal;
    word-break: break-all;
    line-height: 1.45;
  }

  .meta {
    font-size: 11px;
    color: ${MUTED};
  }

  .badge {
    border: 1px solid ${ACCENT};
    color: ${ACCENT};
    font-size: 11px;
    font-weight: 700;
    padding: 0 6px;
  }
`;

const Assigned = styled.div`
  display: flex;
  align-items: baseline;
  gap: 8px;
  border-top: 1px dashed ${INK};
  margin-top: 6px;
  padding-top: 6px;

  .t {
    font-size: 12px;
    flex: 1;
    word-break: break-all;
  }

  button {
    appearance: none;
    border: 1px solid ${INK};
    background: #fff;
    font-size: 11px;
    cursor: pointer;
    white-space: nowrap;
  }
`;

const TermSelect = styled.select`
  margin-left: auto;
  margin-right: 8px;
  align-self: center;
  border: 1px solid ${INK};
  font-size: 13px;
  padding: 4px 6px;
`;

const NewBtn = styled(Btn)`
  float: right;
  padding: 2px 8px;
  font-size: 12px;
  border-width: 1px;
  margin-top: -3px;
`;
