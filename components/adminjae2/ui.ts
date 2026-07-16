/**
 * adminjae2 미니멀 디자인 프리미티브.
 * 원칙: 흰 배경 + 검은 선. 선 굵기로 위계 (프레임 3px > 섹션 2px > 카드 1px).
 * 색은 검정 계열 + 드래그/포커스 하이라이트용 파랑(#2563eb) 하나만. 라운드·그림자 없음.
 */
import styled, { css } from 'styled-components';

export const INK = '#111111';
export const ACCENT = '#2563eb';
export const ACCENT_BG = '#eff6ff';
export const MUTED = '#666666';

export const Frame = styled.div`
  border: 3px solid ${INK};
  background: #ffffff;
  color: ${INK};
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - 120px);
`;

export const Toolbar = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-bottom: 2px solid ${INK};
  flex-wrap: wrap;
`;

export const Panes = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  flex: 1;
  min-height: 0;

  > * + * {
    border-left: 2px solid ${INK};
  }
`;

export const Pane = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
`;

export const PaneScroll = styled.div`
  overflow-y: auto;
  flex: 1;
  min-height: 0;
`;

export const TabRow = styled.div`
  display: flex;
  border-bottom: 2px solid ${INK};
`;

export const TabButton = styled.button<{ $active?: boolean }>`
  appearance: none;
  border: 0;
  border-right: 1px solid ${INK};
  background: ${({ $active }) => ($active ? INK : '#ffffff')};
  color: ${({ $active }) => ($active ? '#ffffff' : INK)};
  font-size: 13px;
  font-weight: 600;
  padding: 8px 14px;
  cursor: pointer;
`;

export const Btn = styled.button<{ $primary?: boolean }>`
  appearance: none;
  border: 2px solid ${INK};
  background: ${({ $primary }) => ($primary ? INK : '#ffffff')};
  color: ${({ $primary }) => ($primary ? '#ffffff' : INK)};
  font-size: 13px;
  font-weight: 700;
  padding: 7px 14px;
  cursor: pointer;

  &:hover:not(:disabled) {
    background: ${({ $primary }) => ($primary ? '#ffffff' : INK)};
    color: ${({ $primary }) => ($primary ? INK : '#ffffff')};
  }
  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`;

export const Chip = styled.span`
  display: inline-block;
  border: 1px solid ${INK};
  font-size: 11px;
  padding: 1px 6px;
  white-space: nowrap;
`;

export const cardBase = css`
  border: 1px solid ${INK};
  background: #ffffff;
  margin: 8px 10px;
  padding: 8px 10px;
`;

export const SmallNote = styled.div`
  font-size: 12px;
  color: ${MUTED};
  padding: 6px 12px;
`;

export const SectionLabel = styled.div`
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 8px 12px 4px;
  border-bottom: 1px solid ${INK};
`;

export const FilterInput = styled.input`
  border: 1px solid ${INK};
  font-size: 13px;
  padding: 6px 8px;
  margin: 8px 10px 0;
  width: calc(100% - 20px);

  &:focus {
    outline: 2px solid ${ACCENT};
  }
`;
