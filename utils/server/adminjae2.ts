import fs from 'fs';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { automationDir } from './automationRuntime';

/** adminjae2 API는 로컬 dev 전용 — 프로덕션에서는 존재하지 않는 라우트처럼 404. */
export function devOnly(req: NextApiRequest, res: NextApiResponse): boolean {
  if (process.env.NODE_ENV === 'production') {
    res.status(404).end();
    return false;
  }
  return true;
}

export const BACKFILL_START = '2010-01-04'; // 2010년 첫 월요일
export const BACKFILL_END = '2020-12-28'; // 2020년 마지막 주 시작 월요일

/** 주차 라벨 — 목요일 규칙. 파이썬 backfill_week.week_label과 1:1 동일 산식. */
export function weekLabel(mondayIso: string): string {
  const monday = new Date(`${mondayIso}T00:00:00Z`);
  const thursday = new Date(monday.getTime() + 3 * 86400_000);
  const n = Math.floor((thursday.getUTCDate() - 1) / 7) + 1;
  return `${thursday.getUTCFullYear()}년 ${thursday.getUTCMonth() + 1}월 ${n}주차`;
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return new Date(d.getTime() + days * 86400_000).toISOString().slice(0, 10);
}

export function weekMondayOf(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  const weekday = (d.getUTCDay() + 6) % 7; // 월=0
  return addDays(iso, -weekday);
}

export function readJsonIfExists<T>(filePath: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
  } catch {
    return null;
  }
}

export function progressPath() {
  return path.join(automationDir(), 'backfill_week', 'progress.json');
}

export function weekDir(monday: string) {
  return path.join(automationDir(), 'backfill_weeks', monday);
}

export function completedWeeks(): string[] {
  const prog = readJsonIfExists<{ completed: string[] }>(progressPath());
  return prog?.completed ?? [];
}

export function nextPendingWeek(): string | null {
  const done = new Set(completedWeeks());
  for (let cur = BACKFILL_START; cur <= BACKFILL_END; cur = addDays(cur, 7)) {
    if (!done.has(cur)) return cur;
  }
  return null;
}

/** 백엔드(yvote-api) base URL — dev에서는 localhost:3000. */
export function apiBase(): string {
  return process.env.INTERNAL_API_URL || 'http://localhost:3000';
}
