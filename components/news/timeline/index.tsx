import { useState } from 'react';
import styled from 'styled-components';

import CommentTypeIcon from '@components/common/CommentTypeIcon';
import { commentType, Timeline } from '@utils/interface/news';
import { getDotDateForm } from '@utils/tools/date';

// --- Types ---
// items: 줄 아래 펼쳐 보는 작은 목록(timeline.detail.items) — expandableItems를 켠 화면만 보여 준다
export type TimelineItem = { title: string; type: commentType; items?: string[] };
export type TimelineGroup = [string, TimelineItem[]];
export type TimelineListProps = {
  timeline: TimelineGroup[];
  flat?: boolean;
  expandableItems?: boolean;
};

export { CommentTypeIcon };

// --- groupTimeline ---
// 모든 뉴스 타입 공용: 날짜별로 묶고, 제목은 '$'에서 줄을 나눈다. detail.items는 그 항목의 첫 줄에 붙인다.
export function groupTimeline(timeline: Timeline[] | null | undefined): TimelineGroup[] {
  const groups: Record<string, TimelineItem[]> = {};
  (timeline ?? []).forEach((tl) => {
    const dateKey = tl.date ? getDotDateForm(tl.date) : '날짜 미상';
    const titles = (tl.title ?? '')
      .split('$')
      .map((t) => t.trim())
      .filter(Boolean);
    const raw = tl.detail?.items;
    const items = Array.isArray(raw) ? raw.map((it) => String(it).trim()).filter(Boolean) : [];
    if (!groups[dateKey]) {
      groups[dateKey] = [];
    }
    titles.forEach((title, idx) => {
      groups[dateKey].push({
        title,
        type: tl.commentType ?? commentType.기타,
        ...(idx === 0 && items.length ? { items } : {}),
      });
    });
  });
  return Object.entries(groups);
}

// --- TimelineList ---
const TimelineList = ({ timeline, flat, expandableItems }: TimelineListProps) => {
  const [expanded, setExpanded] = useState<{ [key: string]: boolean }>({});
  const [itemOpen, setItemOpen] = useState<{ [key: string]: boolean }>({});

  // 줄 제목 + (켠 화면이고 목록이 있으면) 작은 ▾ — 누르면 줄 아래 작은 글씨 목록
  const renderTitle = (item: TimelineItem, key: string) => {
    const subItems = expandableItems ? item.items ?? [] : [];
    const hasItems = subItems.length > 0;
    const open = hasItems && !!itemOpen[key];
    return (
      <TimelineTitleBlock>
        <TimelineTitleLine>
          <span>{item.title}</span>
          {hasItems ? (
            <TimelineItemToggle
              type="button"
              data-open={open}
              aria-expanded={open}
              aria-label={open ? '목록 접기' : '목록 펼치기'}
              onClick={() => setItemOpen((prev) => ({ ...prev, [key]: !open }))}
            >
              ▾
            </TimelineItemToggle>
          ) : null}
        </TimelineTitleLine>
        {open ? <TimelineSubList>{subItems.join(', ')}</TimelineSubList> : null}
      </TimelineTitleBlock>
    );
  };

  if (!timeline || timeline.length === 0)
    return <TimelineEmpty>타임라인이 없습니다.</TimelineEmpty>;

  const currentYear = new Date().getFullYear().toString();

  function formatKoreanDate(date: string) {
    const match = date.match(/^(?:(\d{4})[.-])?(\d{1,2})[.-](\d{1,2})/);
    if (!match) return date;
    const [, year, month, day] = match;
    if (year && year !== currentYear) {
      return `${year}년 ${parseInt(month, 10)}월 ${parseInt(day, 10)}일`;
    }
    return `${parseInt(month, 10)}월 ${parseInt(day, 10)}일`;
  }

  if (flat) {
    return (
      <TimelineFlatLayout>
        {timeline.map(([date, items]) => (
          <TimelineFlatGroup key={date}>
            <TimelineFlatDate>{formatKoreanDate(date)}</TimelineFlatDate>
            <TimelineFlatItems>
              {items.map((item, idx) => (
                <TimelineFlatItem key={`${date}-${idx}`} $top={!!expandableItems}>
                  <CommentTypeIcon type={item.type} />
                  {expandableItems ? (
                    renderTitle(item, `${date}-${idx}`)
                  ) : (
                    <span>{item.title}</span>
                  )}
                </TimelineFlatItem>
              ))}
            </TimelineFlatItems>
          </TimelineFlatGroup>
        ))}
      </TimelineFlatLayout>
    );
  }

  return (
    <TimelineListLayout>
      {timeline.map(([date, items]) => {
        const displayDate = formatKoreanDate(date);
        const count = items.length;
        const isOpen = !!expanded[date];
        return (
          <TimelineListItem key={date}>
            <TimelineRow>
              <TimelineDate>{displayDate}</TimelineDate>
              <TimelineControls>
                <TimelineTypeRow
                  data-open={isOpen}
                  role="button"
                  tabIndex={0}
                  onClick={() => setExpanded((prev) => ({ ...prev, [date]: !isOpen }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setExpanded((prev) => ({ ...prev, [date]: !isOpen }));
                    }
                  }}
                  aria-label={isOpen ? '접기' : '펼치기'}
                >
                  <TimelineIconButton aria-hidden="true">
                    <TimelineCountText>{count}건</TimelineCountText>
                  </TimelineIconButton>
                </TimelineTypeRow>
              </TimelineControls>
            </TimelineRow>
            {isOpen && (
              <TimelineExpandableGrid>
                {items.map((item, idx) => (
                  <TimelineExpandableItem key={`${date}-${idx}`}>
                    <CommentTypeIcon type={item.type} />{' '}
                    {expandableItems ? renderTitle(item, `${date}-${idx}`) : item.title}
                  </TimelineExpandableItem>
                ))}
              </TimelineExpandableGrid>
            )}
          </TimelineListItem>
        );
      })}
    </TimelineListLayout>
  );
};

export default TimelineList;

// --- Styled Components ---

const TimelineListLayout = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

const TimelineListItem = styled.li`
  padding: 0 0 0.25rem;
`;

const TimelineDate = styled.div`
  font-size: 0.95rem;
  color: ${({ theme }) => theme.colors.yvote12};
  font-weight: 400;
  display: flex;
  align-self: center;
  align-items: center;
  line-height: 1.2;
`;

const TimelineRow = styled.div`
  display: flex;
  align-self: center;
  align-items: center;
  padding: 4px 0;
  border-bottom: 1px solid ${({ theme }) => theme.colors.yvote04};
`;

const TimelineControls = styled.div`
  margin-left: 8px;
  display: flex;
  align-items: center;
`;

const TimelineTypeRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.yvote12};

  &::after {
    content: '▾';
    font-size: 0.85rem;
    color: ${({ theme }) => theme.colors.yvote08};
    margin-left: 6px;
    transition: transform 0.18s;
  }

  &[data-open='true']::after {
    transform: rotate(180deg);
  }
`;

const TimelineIconButton = styled.button`
  display: flex;
  align-items: center;
  align-self: center;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  font: inherit;
`;

const TimelineCountText = styled.span`
  font-size: 0.8rem;
  color: ${({ theme }) => theme.colors.yvote08};
  font-weight: 500;
`;

const TimelineExpandableGrid = styled.ul`
  list-style: none;
  margin: 0.5rem 0 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px 10px;
  width: 100%;
  @media screen and (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const TimelineExpandableItem = styled.li`
  font-size: 0.85rem;
  color: ${({ theme }) => theme.colors.yvote12};
  line-height: 1.4;
  margin-bottom: 0.25rem;
  padding: 3px 0;

  @media screen and (max-width: 768px) {
    margin-bottom: 0;
    padding: 2px 0;
    font-size: 0.8rem;
  }
  border-left: 2px solid ${({ theme }) => theme.colors.yvote04};
  background: transparent;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  word-break: keep-all;
  overflow-wrap: anywhere;
`;

const TimelineFlatLayout = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0;
`;

const TimelineFlatGroup = styled.div`
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 6px 0;
  border-bottom: 1px solid ${({ theme }) => theme.colors.yvote04};

  &:last-child {
    border-bottom: none;
  }
`;

const TimelineFlatDate = styled.div`
  font-size: 0.9rem;
  color: ${({ theme }) => theme.colors.yvote08};
  font-weight: 400;
  white-space: nowrap;
  min-width: 80px;
  flex-shrink: 0;
`;

const TimelineFlatItems = styled.div`
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex: 1;
`;

const TimelineFlatItem = styled.div<{ $top?: boolean }>`
  display: flex;
  align-items: ${({ $top }) => ($top ? 'flex-start' : 'center')};
  gap: 6px;
  font-size: 0.9rem;
  color: ${({ theme }) => theme.colors.yvote12};
  line-height: 1.5;
  word-break: keep-all;
  overflow-wrap: anywhere;
`;

// 줄 아래 펼침 목록(expandableItems) — 아이콘 옆 제목 줄 + 그 아래 작은 글씨
const TimelineTitleBlock = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const TimelineTitleLine = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`;

const TimelineItemToggle = styled.button`
  background: none;
  border: none;
  padding: 0 2px;
  cursor: pointer;
  font: inherit;
  font-size: 0.8rem;
  line-height: 1;
  color: ${({ theme }) => theme.colors.yvote08};
  transition: transform 0.18s;

  &[data-open='true'] {
    transform: rotate(180deg);
  }
`;

const TimelineSubList = styled.div`
  font-size: 0.78rem;
  line-height: 1.5;
  color: ${({ theme }) => theme.colors.yvote08};
  margin-top: 2px;
  word-break: keep-all;
  overflow-wrap: anywhere;
`;

const TimelineEmpty = styled.div`
  color: ${({ theme }) => theme.colors.yvote07};
  text-align: center;
  padding: 1.5rem 0;
`;
