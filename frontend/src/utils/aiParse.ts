// AI-01 요청글 자동 정리
// 한 문장 → API 25(/api/ai/parse-request) → 요청 작성 칸 채우기
//
// - 서버 모드: 백엔드가 AI 서버를 대신 불러 줘요
// - 목데이터 모드: 아래 mockParse 가 간단한 규칙으로 흉내 내요
//   (AI 서버가 불안정해도 시연 영상을 찍을 수 있게)

import { api } from '../api/endpoints';
import { USE_MOCK } from '../api/config';
import { ParsedDraft, toParsedDraft } from '../api/mappers';
import { ParseRequestResponse } from '../api/types';
import { ensureBuildings, getBuildingNames } from '../store/buildingStore';
import { DraftField, RequestDraft } from '../store/RequestDraftContext';
import { Campus } from '../types/request';
import { checkArriveTime } from './requestTime';

export async function parseRequestText(text: string, campus: Campus): Promise<ParsedDraft> {
  try {
    await ensureBuildings(campus).catch(() => {}); // 서버 건물 이름으로 맞추기
    const known = getBuildingNames(campus);
    const res = USE_MOCK ? await mockParse(text, known) : await api.parseRequest(text, campus);
    const parsed = toParsedDraft(res, known);
    console.log('[AI 자동 정리] 응답', JSON.stringify(res)); // 터미널에서 확인용
    return parsed;
  } catch (e) {
    // 서버·AI 오류, 400(입력 오류), 40초 시간 초과 → 직접 입력 안내
    const reason = e instanceof Error ? e.message : String(e);
    console.log('[AI 자동 정리] 실패', reason);
    return { ok: false, reason, missing: [], warnings: [] };
  }
}

// AI 결과 → 요청 작성 임시 저장소에 넣을 값
// AI가 못 찾은 칸은 건드리지 않아요 (사용자가 이미 쓴 값 유지)
export function toDraftPatch(p: ParsedDraft): { patch: Partial<RequestDraft>; filled: DraftField[] } {
  const patch: Partial<RequestDraft> = {};
  if (p.menuType) patch.menuType = p.menuType;
  if (p.menu) patch.menu = p.menu;
  if (p.memo) patch.memo = p.memo;
  if (p.store) patch.store = p.store;
  if (p.building) {
    patch.building = p.building;
    patch.placeDetail = p.placeDetail ?? '';
  }
  // 시간은 등록할 수 있는 시간일 때만 '직접 선택'으로 채워요 (지났거나 너무 이르면 비워 둠)
  if (p.arriveAt && !checkArriveTime(p.arriveAt)) {
    patch.timeOption = 'custom';
    patch.arriveAt = new Date(p.arriveAt).toISOString();
  }
  const filled = Object.keys(patch) as DraftField[];
  return { patch, filled };
}

// ── 목데이터 모드용 흉내 ──
// 진짜 AI처럼 똑똑하진 않고, 시연 문장 정도만 알아들어요.

const STORES = [
  ['메가커피', /메가\s?커피|메가/],
  ['스타벅스', /스타벅스|스벅/],
  ['컴포즈커피', /컴포즈/],
  ['이디야', /이디야/],
  ['빽다방', /빽다방/],
  ['CU', /\bCU\b|씨유/i],
  ['GS25', /GS25|지에스/i],
  ['세븐일레븐', /세븐일레븐|세븐/],
  ['학생회관 카페', /학관\s?카페|학생회관\s?카페/],
  ['학생식당', /학식|학생\s?식당/],
] as const;

const MENUS: { name: string; re: RegExp; category: string }[] = [
  { name: '아이스 아메리카노', re: /아이스\s?아메리카노|아아/, category: '음료' },
  { name: '따뜻한 아메리카노', re: /따뜻한\s?아메리카노|뜨아/, category: '음료' },
  { name: '아메리카노', re: /아메리카노/, category: '음료' },
  { name: '카페라떼', re: /카페\s?라떼|라떼/, category: '음료' },
  { name: '바닐라라떼', re: /바닐라\s?라떼/, category: '음료' },
  { name: '초코우유', re: /초코\s?우유/, category: '간식' },
  { name: '삼각김밥', re: /삼각\s?김밥/, category: '간식' },
  { name: '김밥', re: /김밥/, category: '식사' },
  { name: '샌드위치', re: /샌드위치/, category: '식사' },
  { name: '도시락', re: /도시락/, category: '식사' },
  { name: '컵라면', re: /컵라면/, category: '간식' },
];

const KOR_NUM: Record<string, number> = { 한: 1, 하나: 1, 두: 2, 둘: 2, 세: 3, 셋: 3, 네: 4, 넷: 4, 다섯: 5 };

function findQty(text: string, from: number): number | null {
  const after = text.slice(from, from + 12);
  const m = after.match(/(\d+|한|하나|두|둘|세|셋|네|넷|다섯)\s?(잔|개|줄|병|캔)/);
  if (!m) return null;
  return /\d/.test(m[1]) ? Number(m[1]) : KOR_NUM[m[1]];
}

function findTime(text: string, now = new Date()): string | null {
  // "20분 뒤", "1시간 뒤"
  const rel = text.match(/(\d+)\s?(분|시간)\s?(뒤|후)/);
  if (rel) {
    const min = Number(rel[1]) * (rel[2] === '시간' ? 60 : 1);
    return new Date(now.getTime() + min * 60_000).toISOString();
  }
  // "9시", "12시 30분", "9시 반", "오후 1시"
  const abs = text.match(/(오전|오후)?\s?(\d{1,2})\s?시\s?(반|(\d{1,2})\s?분)?/);
  if (!abs) return null;
  let hour = Number(abs[2]);
  const minute = abs[3] === '반' ? 30 : abs[4] ? Number(abs[4]) : 0;
  if (abs[1] === '오후' && hour < 12) hour += 12;
  const t = new Date(now);
  t.setHours(hour, minute, 0, 0);
  // 오전/오후를 안 썼고 이미 지난 시각이면 12시간 뒤로 (예: 저녁에 "9시" → 21시)
  if (!abs[1] && t <= now && hour < 12) t.setHours(hour + 12);
  return t.toISOString();
}

async function mockParse(text: string, knownBuildings: string[]): Promise<ParseRequestResponse> {
  await new Promise((r) => setTimeout(r, 800)); // AI가 생각하는 척

  const store = STORES.find(([, re]) => re.test(text))?.[0] ?? null;

  const items: ParseRequestResponse['items'] = [];
  let category: string | null = null;
  let rest = text;
  for (const m of MENUS) {
    const hit = rest.match(m.re);
    if (!hit || hit.index === undefined) continue;
    items.push({ name: m.name, qty: findQty(rest, hit.index + hit[0].length), options: [] });
    category ??= m.category;
    rest = rest.replace(m.re, ' '); // '아이스 아메리카노'를 '아메리카노'로 또 세지 않게
  }

  const building = knownBuildings.find((b) => text.includes(b)) ?? null;
  const room = text.match(/(\d{2,4}\s?호(\s?앞)?)/)?.[1]?.replace(/\s+/g, ' ') ?? null;
  const arrival = findTime(text);

  const missing = [
    !items.length && 'items',
    !store && 'store',
    !building && 'place',
    !arrival && 'arrival_time',
  ].filter(Boolean) as string[];

  const nothing = !items.length && !store && !building && !arrival;
  return {
    status: nothing ? 'fallback' : 'ok',
    category,
    items,
    store,
    place: building || room ? { building, building_raw: building, room } : null,
    arrival_time: arrival,
    missing,
    warnings: [],
  };
}
