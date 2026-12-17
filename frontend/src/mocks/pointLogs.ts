// 포인트 내역 한 줄
export type PointLog = {
  id: string;
  at: string; // 언제 (ISO)
  title: string; // 예: 배달 보상, 요청 포인트 맡김
  desc: string; // 예: 바닐라라떼 1잔 · 도서관 3층
  amount: number; // +면 늘어남, -면 줄어듦
  // 잔액에 반영되는 기록인지.
  // '요청 보상 지급'은 이미 맡길 때 빠진 포인트가 배달자에게 넘어간 거라
  // 잔액은 그대로예요 → false (회색으로 표시)
  counted: boolean;
};

const daysAgo = (d: number) => new Date(Date.now() - d * 24 * 60 * 60_000).toISOString();

// 목데이터 거래들과 맞춘 가짜 내역 (최신순)
// TODO: 포인트 내역 API 연결 후 교체
export const MOCK_POINT_LOGS: PointLog[] = [
  {
    id: 'l5',
    at: daysAgo(0),
    title: '요청 포인트 맡김',
    desc: '아이스 아메리카노 1잔',
    amount: -500,
    counted: true,
  },
  {
    id: 'l4',
    at: daysAgo(0),
    title: '요청 포인트 맡김',
    desc: '카페라떼 1잔',
    amount: -300,
    counted: true,
  },
  {
    id: 'l3',
    at: daysAgo(1),
    title: '요청 보상 지급',
    desc: '참치김밥 1줄 · 도서관지박령',
    amount: -500,
    counted: false,
  },
  {
    id: 'l2',
    at: daysAgo(1),
    title: '요청 포인트 맡김',
    desc: '참치김밥 1줄',
    amount: -500,
    counted: true,
  },
  {
    id: 'l1',
    at: daysAgo(16),
    title: '가입 축하 포인트',
    desc: '오는길에에 오신 걸 환영해요',
    amount: 3000,
    counted: true,
  },
];
