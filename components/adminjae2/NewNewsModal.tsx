/** 새 뉴스 수동 생성 모달 — 최소 입력: 제목·newsType·날짜. */
import { useState } from 'react';
import styled from 'styled-components';

import { NewsType, newsTypesToKor } from '@utils/interface/news';
import { Btn, INK } from './ui';

interface Props {
  defaultDate: string;
  onCreate: (input: { title: string; newsType: string; date: string }) => void;
  onClose: () => void;
}

const ALL_TYPES = Object.values(NewsType);

export default function NewNewsModal({ defaultDate, onCreate, onClose }: Props) {
  const [title, setTitle] = useState('');
  const [newsType, setNewsType] = useState<string>(NewsType.weekly);
  const [date, setDate] = useState(defaultDate);

  return (
    <Backdrop onClick={onClose}>
      <Box onClick={(e) => e.stopPropagation()}>
        <h3>새 뉴스 만들기</h3>
        <label>
          제목
          <input value={title} autoFocus onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          newsType
          <select value={newsType} onChange={(e) => setNewsType(e.target.value)}>
            {ALL_TYPES.map((t) => (
              <option key={t} value={t}>
                {newsTypesToKor(t)} ({t})
              </option>
            ))}
          </select>
        </label>
        <label>
          날짜
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <div className="actions">
          <Btn type="button" onClick={onClose}>
            취소
          </Btn>
          <Btn
            type="button"
            $primary
            disabled={!title.trim() || !date}
            onClick={() => onCreate({ title: title.trim(), newsType, date })}
          >
            만들기
          </Btn>
        </div>
      </Box>
    </Backdrop>
  );
}

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
`;

const Box = styled.div`
  background: #fff;
  border: 3px solid ${INK};
  padding: 18px;
  width: min(92vw, 420px);
  display: flex;
  flex-direction: column;
  gap: 12px;

  h3 {
    margin: 0;
    font-size: 15px;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 12px;
    font-weight: 700;
  }

  input,
  select {
    border: 1px solid ${INK};
    font-size: 13px;
    padding: 7px 8px;
    font-weight: 400;
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
`;
