/** adminjae2 주간 백필 보드 — 주 선택/실행 + 좌(자료) 우(뉴스) DnD 분배 + submit. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DndContext, DragOverlay, pointerWithin } from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import styled from 'styled-components';

import { makeComment, partyNamesFrom } from './commentType';
import MaterialList from './MaterialList';
import NewNewsModal from './NewNewsModal';
import NewsBoard from './NewsBoard';
import type {
  ApplyAction,
  ApplyRequest,
  Assignment,
  DbNewsRow,
  Draft,
  S2Item,
  TermsData,
  WeekData,
  WeeksInfo,
} from './types';
import { ACCENT, Btn, Frame, INK, MUTED, Pane, Panes, SmallNote, Toolbar } from './ui';

async function getJson<T>(url: string): Promise<T> {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`${url} → HTTP ${resp.status}`);
  return resp.json();
}

export default function Board() {
  const queryClient = useQueryClient();
  const [monday, setMonday] = useState<string>('');
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [manualDrafts, setManualDrafts] = useState<Draft[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [dragItem, setDragItem] = useState<S2Item | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitMsg, setSubmitMsg] = useState('');

  const weeks = useQuery({
    queryKey: ['aj2-weeks'],
    queryFn: () => getJson<WeeksInfo>('/api/adminjae2/weeks'),
  });
  useEffect(() => {
    if (!monday && weeks.data) setMonday(weeks.data.next?.monday ?? weeks.data.all[0]?.monday ?? '');
  }, [weeks.data, monday]);

  const terms = useQuery({
    queryKey: ['aj2-terms'],
    queryFn: () => getJson<TermsData>('/api/adminjae2/terms'),
    staleTime: Infinity,
  });

  const week = useQuery({
    queryKey: ['aj2-week', monday],
    queryFn: () => getJson<WeekData>(`/api/adminjae2/week/${monday}`),
    enabled: !!monday,
    refetchInterval: (q) => {
      const phase = q.state.data?.status?.phase;
      return phase && phase !== 'done' && phase !== 'error' ? 2000 : false;
    },
  });

  // 배정 상태를 주 단위로 localStorage 백업 (새로고침 보호; 실반영 전 상태이므로 유지)
  const storageKey = `adminjae2:assign:${monday}`;
  useEffect(() => {
    if (!monday) return;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
      setAssignments(saved?.assignments ?? []);
      setManualDrafts(saved?.manualDrafts ?? []);
    } catch {
      setAssignments([]);
      setManualDrafts([]);
    }
    setSubmitMsg('');
  }, [storageKey, monday]);
  useEffect(() => {
    if (!monday) return;
    localStorage.setItem(storageKey, JSON.stringify({ assignments, manualDrafts }));
  }, [assignments, manualDrafts, storageKey, monday]);

  const weekPlan = week.data?.weekPlan ?? null;
  const itemsById = weekPlan?.items ?? {};
  const drafts = useMemo(() => [...(weekPlan?.drafts ?? []), ...manualDrafts], [weekPlan, manualDrafts]);

  const assignedIds = useMemo(() => new Set(assignments.map((a) => a.itemId)), [assignments]);
  const unassigned = useMemo(
    () => (weekPlan?.leftovers ?? []).filter((id) => !assignedIds.has(id)).map((id) => itemsById[id]).filter(Boolean),
    [weekPlan, assignedIds, itemsById],
  );

  const partyNames = useMemo(() => (terms.data ? partyNamesFrom(terms.data) : new Set<string>()), [terms.data]);

  const onDragStart = useCallback((e: DragStartEvent) => {
    setDragItem((e.active.data.current?.item as S2Item) ?? null);
  }, []);

  const onDragEnd = useCallback(
    (e: DragEndEvent) => {
      setDragItem(null);
      const overId = e.over?.id ? String(e.over.id) : null;
      const item = e.active.data.current?.item as S2Item | undefined;
      if (!overId || !item) return;
      let target: Assignment['target'] | null = null;
      if (overId.startsWith('db-')) {
        target = { kind: 'db', newsId: Number(overId.slice(3)), title: '' };
      } else if (overId.startsWith('draft-')) {
        target = { kind: 'draft', draftId: overId.slice(6), title: '' };
      }
      if (!target) return;
      const fixed = target;
      // 다중선택 상태에서 선택된 카드를 끌면 선택 전체가 함께 배정된다
      const ids = selectedIds.has(item._step3_id) ? [...selectedIds] : [item._step3_id];
      setAssignments((prev) => [
        ...prev.filter((a) => !ids.includes(a.itemId)),
        ...ids.map((id) => ({ itemId: id, target: fixed })),
      ]);
      if (selectedIds.has(item._step3_id)) setSelectedIds(new Set());
    },
    [selectedIds],
  );

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const unassign = useCallback((itemId: string) => {
    setAssignments((prev) => prev.filter((a) => a.itemId !== itemId));
  }, []);

  const runWeek = useCallback(async () => {
    await fetch('/api/adminjae2/run-week', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ monday }),
    });
    setTimeout(() => queryClient.invalidateQueries({ queryKey: ['aj2-week', monday] }), 800);
  }, [monday, queryClient]);

  const addManualDraft = useCallback(
    (input: { title: string; newsType: string; date: string }) => {
      setManualDrafts((prev) => [
        ...prev,
        {
          draft_id: `m${String(prev.length + 1).padStart(2, '0')}`,
          action: 'create',
          handler: 'manual',
          reason: '사람이 직접 생성한 뉴스.',
          comments: [],
          db_checked: false,
          news: { ...input, state: '2', subTitle: '', summary: '' },
        },
      ]);
      setModalOpen(false);
    },
    [],
  );

  const submit = useCallback(async () => {
    if (!weekPlan || !week.data) return;
    const label = week.data.label;
    const remainder = unassigned;
    const ok = window.confirm(
      `미분류 잔여 ${remainder.length}건은 "${label}" weekly 뉴스로 들어갑니다. submit할까요?\n` +
        `(파일 저장까지만 — 실제 DB 반영은 apply_week_plan.py로 검수 후 실행)`,
    );
    if (!ok) return;

    const assignedByTarget = new Map<string, S2Item[]>();
    for (const a of assignments) {
      const key = a.target.kind === 'db' ? `db-${a.target.newsId}` : `draft-${a.target.draftId}`;
      const item = itemsById[a.itemId];
      if (item) assignedByTarget.set(key, [...(assignedByTarget.get(key) ?? []), item]);
    }

    const actions: ApplyAction[] = [];
    for (const d of drafts) {
      const extra = (assignedByTarget.get(`draft-${d.draft_id}`) ?? []).map((it) => makeComment(it, partyNames));
      const comments = [...d.comments, ...extra];
      if (d.action === 'append' && d.target_news_id != null) {
        actions.push({
          type: 'append_comments',
          news_id: d.target_news_id,
          comments,
          timeline_add: d.timeline_add ?? [],
        });
      } else if (d.news) {
        if (d.handler === 'manual' && comments.length === 0) continue; // 빈 수동 뉴스는 스킵
        actions.push({ type: 'create_news', draft_id: d.draft_id, news: d.news, comments });
      }
    }
    for (const [key, items] of assignedByTarget) {
      if (!key.startsWith('db-')) continue;
      actions.push({
        type: 'append_comments',
        news_id: Number(key.slice(3)),
        comments: items.map((it) => makeComment(it, partyNames)),
        timeline_add: [],
      });
    }
    if (remainder.length) {
      // 같은 라벨의 weekly가 이미 DB에 있으면 append (재작업 케이스)
      let weeklyExisting: DbNewsRow | undefined;
      try {
        const t = terms.data?.presidents.find((p) => p.start <= monday && (!p.end || monday <= p.end));
        const qs = new URLSearchParams({ tab: 'president', start: t?.start ?? '', end: t?.end ?? '9999-12-31' });
        const db = await getJson<{ news: DbNewsRow[] }>(`/api/adminjae2/db-news?${qs}`);
        weeklyExisting = db.news.find((n) => n.newsType === 'weekly' && n.title === label);
      } catch {
        weeklyExisting = undefined;
      }
      const weeklyComments = remainder.map((it) => makeComment(it, partyNames));
      if (weeklyExisting) {
        actions.push({ type: 'append_comments', news_id: weeklyExisting.id, comments: weeklyComments, timeline_add: [] });
      } else {
        actions.push({
          type: 'create_news',
          draft_id: 'weekly',
          news: { title: label, newsType: 'weekly', date: monday, state: '2', subTitle: '', summary: '' },
          comments: weeklyComments,
        });
      }
    }

    const body: ApplyRequest = { week: monday, label, actions };
    const resp = await fetch('/api/adminjae2/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const result = await resp.json();
    if (!resp.ok) {
      setSubmitMsg(`⚠ 저장 실패: ${result.error ?? resp.status}`);
      return;
    }
    setSubmitMsg(
      `저장됨: ${result.saved} (create ${result.creates} · append ${result.appends}) — ` +
        `검수: python3 -m backfill_week.tools.apply_week_plan ${monday} → --execute`,
    );
  }, [weekPlan, week.data, unassigned, assignments, drafts, itemsById, partyNames, monday, terms.data]);

  const status = week.data?.status ?? null;
  const running = !!status && status.phase !== 'done' && status.phase !== 'error';

  return (
    <Frame>
      <Toolbar>
        <WeekTitle>{week.data?.label ?? '…'}</WeekTitle>
        <select value={monday} onChange={(e) => setMonday(e.target.value)}>
          {(weeks.data?.all ?? []).map((w) => (
            <option key={w.monday} value={w.monday}>
              {w.done ? '✓ ' : ''}
              {w.label} ({w.monday})
            </option>
          ))}
        </select>
        <Btn type="button" onClick={runWeek} disabled={running || !monday}>
          {running ? `실행 중… ${status?.phase} ${status?.days_done ?? 0}/7` : '스크랩 실행'}
        </Btn>
        {status?.phase === 'error' ? <ErrNote>⚠ {status.error?.slice(0, 160)}</ErrNote> : null}
        {weekPlan && !weekPlan.db_checked ? <ErrNote>⚠ DB 미확인(백엔드 꺼짐) — dedup 없이 전부 신규</ErrNote> : null}
        <Spacer />
        <Btn type="button" $primary onClick={submit} disabled={!weekPlan}>
          Submit
        </Btn>
      </Toolbar>
      {submitMsg ? <SmallNote>{submitMsg}</SmallNote> : null}
      <DndContext collisionDetection={pointerWithin} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        <Panes>
          <Pane>
            <MaterialList
              unassigned={unassigned}
              step2Items={week.data?.step2Items ?? []}
              step1Items={week.data?.step1Items ?? []}
              selectedIds={selectedIds}
              onToggleSelect={toggleSelect}
              onClearSelect={() => setSelectedIds(new Set())}
            />
          </Pane>
          <Pane>
            {terms.data ? (
              <NewsBoard
                weekMonday={monday}
                drafts={drafts}
                terms={terms.data}
                assignments={assignments}
                itemsById={itemsById}
                onUnassign={unassign}
                onNewNews={() => setModalOpen(true)}
              />
            ) : (
              <SmallNote>임기 데이터 로딩…</SmallNote>
            )}
          </Pane>
        </Panes>
        <DragOverlay dropAnimation={null}>
          {dragItem ? (
            <Ghost>
              {selectedIds.has(dragItem._step3_id) && selectedIds.size > 1
                ? `${selectedIds.size}건 함께 이동 — ${dragItem.title}`
                : dragItem.title}
            </Ghost>
          ) : null}
        </DragOverlay>
      </DndContext>
      {modalOpen ? (
        <NewNewsModal defaultDate={monday} onCreate={addManualDraft} onClose={() => setModalOpen(false)} />
      ) : null}
    </Frame>
  );
}

const WeekTitle = styled.span`
  font-size: 16px;
  font-weight: 800;
`;

const Spacer = styled.span`
  flex: 1;
`;

const ErrNote = styled.span`
  font-size: 12px;
  color: ${MUTED};
  border-left: 2px solid ${INK};
  padding-left: 8px;
`;

const Ghost = styled.div`
  border: 2px solid ${ACCENT};
  background: #ffffff;
  padding: 8px 10px;
  font-size: 13px;
  font-weight: 600;
  max-width: 420px;
  opacity: 0.92;
`;
