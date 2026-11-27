/** adminjae2 주간 백필 보드 공유 타입 — 파이썬 week-plan JSON과 1:1. */

export interface S2Item {
  _step3_id: string;
  subject: string;
  title: string;
  date: string;
  body: string;
  source: string;
  source_url: string;
  meta: string[];
  day?: string;
}

export interface DraftComment {
  commentType: string;
  title: string;
  comment: string;
  date: string;
  url: string;
  source_item_id: string;
}

export interface TimelineEntry {
  date: string;
  title: string;
  commentType?: string;
  detail?: { items?: string[]; [key: string]: unknown } | null; // 공용 덧붙임(펼침 목록 등) — 그대로 넘긴다
}

export interface DraftNews {
  title: string;
  newsType: string;
  date: string;
  state: string;
  subTitle: string;
  summary: string;
  detail?: Record<string, unknown>;
  timeline?: TimelineEntry[];
}

export interface Draft {
  draft_id: string;
  action: 'create' | 'append';
  handler: string;
  reason: string;
  comments: DraftComment[];
  db_checked: boolean;
  news?: DraftNews;
  target_news_id?: number;
  target_title?: string;
  timeline_add?: TimelineEntry[];
}

export interface WeekPlan {
  week: string;
  label: string;
  db_checked: boolean;
  missing_days: string[];
  counts: { input_items: number; drafted_items: number; drafts: number; leftovers: number };
  drafts: Draft[];
  leftovers: string[];
  items: Record<string, S2Item>;
}

export interface WeekStatus {
  week: string;
  label: string;
  phase: 'step1' | 'step3' | 'done' | 'error';
  days_total: number;
  days_done: number;
  error: string | null;
  day_summaries: Array<{ date: string; step1_count?: number; step2_count?: number; votes?: number; error?: string }>;
}

export interface WeekData {
  monday: string;
  label: string;
  status: WeekStatus | null;
  manifest: unknown | null;
  applied: unknown | null;
  applyRequestSaved: boolean;
  step1Items: S2Item[];
  step2Items: S2Item[];
  weekPlan: WeekPlan | null;
}

export interface WeeksInfo {
  completed: string[];
  next: { monday: string; label: string } | null;
  all: Array<{ monday: string; label: string; done: boolean }>;
}

export interface DbNewsRow {
  id: number;
  title: string;
  newsType: string;
  state: string;
  date: string | null;
}

export interface TermEntry {
  name?: string;
  num?: number;
  start: string;
  end: string | null;
}

export interface TermsData {
  assemblies: TermEntry[];
  presidents: TermEntry[];
  partyLineage: Record<string, { current_name?: string; history?: Array<{ name: string }>; satellites?: Array<{ name: string }> }>;
}

/** 드롭 타겟: DB 뉴스 행이거나 이번 주 draft. */
export type DropTarget =
  | { kind: 'db'; newsId: number; title: string }
  | { kind: 'draft'; draftId: string; title: string };

export interface Assignment {
  itemId: string;
  target: DropTarget;
}

export type ApplyAction =
  | { type: 'create_news'; draft_id: string; news: DraftNews; comments: DraftComment[] }
  | { type: 'append_comments'; news_id: number; comments: DraftComment[]; timeline_add: TimelineEntry[] };

export interface ApplyRequest {
  week: string;
  label: string;
  actions: ApplyAction[];
}
