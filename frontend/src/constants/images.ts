import { ImageSourcePropType } from 'react-native';
import { MenuType } from '../types/request';

// 피그마에서 받은 이미지 (frontend/assets/images)
export const IMAGES = {
  coin: require('../../assets/images/coin.png'), // 포인트 동전 (배너, 배달 완료)
  door: require('../../assets/images/door.png'), // 강의실 문 앞 배달 (온보딩, 요청 완료, 수령 완료)
};

// 메뉴 종류별 썸네일 ('기타'는 이미지 없이 아이콘)
export const MENU_IMAGES: Partial<Record<MenuType, ImageSourcePropType>> = {
  coffee: require('../../assets/images/menu-coffee.png'),
  meal: require('../../assets/images/menu-meal.png'),
  snack: require('../../assets/images/menu-snack.png'),
};
