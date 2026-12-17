import { MenuType } from '../types/request';

// "공강요정 님이 커피를 가지고 오고 있어요" 같은 문장에 들어갈 말
const NOUN: Record<MenuType, string> = {
  coffee: '커피',
  meal: '음식',
  snack: '간식',
  etc: '물건',
};

export const menuNoun = (type: MenuType) => NOUN[type];
