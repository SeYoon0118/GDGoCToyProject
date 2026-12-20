// API 설정
//
// 서버 주소는 frontend/.env.local 파일에 적어요 (깃에 안 올라가는 파일)
//   EXPO_PUBLIC_API_BASE_URL=http://192.168.0.10:8080
//
// - 주소가 비어 있으면 자동으로 목데이터 모드 (지금까지처럼 앱 안의 가짜 데이터)
// - 주소가 있어도 목데이터로 돌리고 싶으면 (예: 서버가 불안정할 때 시연 영상 촬영)
//   EXPO_PUBLIC_USE_MOCK=true
//
// .env.local 을 바꾼 뒤에는 서버를 껐다가 `npx expo start -c` 로 다시 켜야 반영돼요.

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL ?? '').replace(/\/$/, '');

export const USE_MOCK = !API_BASE_URL || process.env.EXPO_PUBLIC_USE_MOCK === 'true';

// 응답이 이 시간 안에 안 오면 실패 처리 (ms)
export const REQUEST_TIMEOUT_MS = 10_000;

// AI 요청글 분석은 최대 30초까지 걸릴 수 있어서 따로 길게 (민영님 안내: 백엔드는 35초 이상)
export const AI_TIMEOUT_MS = 40_000;

// 진행 화면에서 거래 상태를 다시 물어보는 간격 (명세: 5초)
export const STATUS_POLL_MS = 5_000;
