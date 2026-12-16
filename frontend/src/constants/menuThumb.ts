import { MenuType } from '../types/request';

// 메뉴 종류별 썸네일 (홈 카드, 요청 상세 등에서 같이 사용)
// TODO: 피그마 Menu Thumb/* 이미지 4종으로 바꾸기
export const MENU_THUMB: Record<MenuType, string> = {
  coffee: '☕',
  meal: '🥪',
  snack: '🍙',
  etc: '📦',
};
