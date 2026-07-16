/** 좌측 절반 — 자료 목록. 미분류(드래그 가능) / step2 / step1 열람 탭. */
import { useMemo, useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import styled from 'styled-components';

import type { S2Item } from './types';
import { ACCENT, FilterInput, INK, MUTED, PaneScroll, SmallNote, TabButton, TabRow, cardBase } from './ui';

type Tab = 'unassigned' | 'step2' | 'step1';

interface Props {
  unassigned: S2Item[];
  step2Items: S2Item[];
  step1Items: S2Item[];
}

function ItemCard({ item, draggable }: { item: S2Item; draggable: boolean }) {
  const [open, setOpen] = useState(false);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: item._step3_id,
    data: { item },
    disabled: !draggable,
  });

  return (
    <Card ref={setNodeRef} $dragging={isDragging} $draggable={draggable} {...listeners} {...attributes}>
      <div className="head">
        <span className="src">{item.source}</span>
        <span className="date">{item.date}</span>
        {item.subject ? <span className="subj">{item.subject}</span> : null}
      </div>
      <button type="button" className="title" onClick={() => setOpen((v) => !v)}>
        {item.title || '(제목 없음)'}
      </button>
      {open ? (
        <div className="body">
          {item.body || '(본문 없음)'}
          {item.source_url ? (
            <div>
              <a href={item.source_url} target="_blank" rel="noreferrer">
                원문 열기
              </a>
            </div>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

export default function MaterialList({ unassigned, step2Items, step1Items }: Props) {
  const [tab, setTab] = useState<Tab>('unassigned');
  const [filter, setFilter] = useState('');

  const items = tab === 'unassigned' ? unassigned : tab === 'step2' ? step2Items : step1Items;
  const filtered = useMemo(() => {
    const q = filter.trim();
    if (!q) return items;
    return items.filter((it) => (it.title || '').includes(q) || (it.subject || '').includes(q));
  }, [items, filter]);

  return (
    <>
      <TabRow>
        <TabButton $active={tab === 'unassigned'} onClick={() => setTab('unassigned')}>
          미분류 {unassigned.length}
        </TabButton>
        <TabButton $active={tab === 'step2'} onClick={() => setTab('step2')}>
          step2 {step2Items.length}
        </TabButton>
        <TabButton $active={tab === 'step1'} onClick={() => setTab('step1')}>
          step1 {step1Items.length}
        </TabButton>
      </TabRow>
      <FilterInput placeholder="제목/주체 필터" value={filter} onChange={(e) => setFilter(e.target.value)} />
      {tab !== 'unassigned' ? <SmallNote>열람 전용 — 드래그는 미분류 탭에서.</SmallNote> : null}
      <PaneScroll>
        {filtered.map((item) => (
          <ItemCard key={`${tab}-${item._step3_id}`} item={item} draggable={tab === 'unassigned'} />
        ))}
        {filtered.length === 0 ? <SmallNote>표시할 자료가 없습니다.</SmallNote> : null}
      </PaneScroll>
    </>
  );
}

const Card = styled.div<{ $dragging: boolean; $draggable: boolean }>`
  ${cardBase}
  opacity: ${({ $dragging }) => ($dragging ? 0.35 : 1)};
  cursor: ${({ $draggable }) => ($draggable ? 'grab' : 'default')};

  .head {
    display: flex;
    gap: 8px;
    font-size: 11px;
    color: ${MUTED};
    margin-bottom: 3px;
    flex-wrap: wrap;
  }

  .title {
    appearance: none;
    border: 0;
    background: none;
    padding: 0;
    text-align: left;
    font-size: 13px;
    font-weight: 600;
    color: ${INK};
    line-height: 1.45;
    white-space: normal; /* 제목이 다 보이도록 줄바꿈 허용 */
    word-break: break-all;
    cursor: pointer;

    &:hover {
      text-decoration: underline;
    }
  }

  .body {
    margin-top: 6px;
    border-top: 1px solid ${INK};
    padding-top: 6px;
    font-size: 12px;
    line-height: 1.6;
    white-space: pre-wrap;
    word-break: break-all;
    max-height: 340px;
    overflow-y: auto;

    a {
      color: ${ACCENT};
    }
  }
`;
