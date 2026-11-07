import DefaultNewsLayout, { NewsTypeLayoutProps } from './default';

// 인사(국회 인사청문 대상자 — 청문 기간 묶음과 거취 공방으로 떼어 낸 뉴스).
export default function PersonnelNewsLayout(props: NewsTypeLayoutProps) {
  return <DefaultNewsLayout {...props} />;
}
