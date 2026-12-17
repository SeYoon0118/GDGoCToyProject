import { Campus } from '../types/request';

// 로그인한 내 정보 (가짜)
// TODO: 로그인·마이 API 연결 후 실제 값으로 교체
export const MOCK_USER: {
  nickname: string;
  campus: Campus;
  points: { available: number; held: number };
} = {
  nickname: '나',
  campus: '수정',
  points: {
    available: 1200, // 쓸 수 있는 포인트
    held: 800, // 예약(홀드) 중인 포인트 (목데이터의 내 요청 r4 300P + m1 500P)
  },
};
