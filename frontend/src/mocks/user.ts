import { Campus } from '../types/request';

// 로그인한 내 정보 (가짜)
// TODO: 로그인·마이 API 연결 후 실제 값으로 교체
export const MOCK_USER: {
  nickname: string;
  email: string;
  campus: Campus;
  points: { available: number; held: number };
} = {
  nickname: '오는길에세윤',
  email: 'seyoon@sungshin.ac.kr',
  campus: '수정',
  points: {
    // 아래 값은 mocks/pointLogs.ts 내역과 맞춰 둔 값이에요
    // 가입 3,000P - 참치김밥 500P - 카페라떼 300P - 아이스 아메리카노 500P = 1,700P
    available: 1700, // 쓸 수 있는 포인트
    held: 800, // 예약(홀드) 중인 포인트 (진행 중인 내 요청: 카페라떼 300P + 아이스 아메리카노 500P)
  },
};
