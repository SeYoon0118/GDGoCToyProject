import { Ionicons } from '@expo/vector-icons';
import { Image } from 'react-native';
import { MENU_IMAGES } from '../../constants/images';
import { colors } from '../../constants/theme';
import { MenuType } from '../../types/request';

// 메뉴 종류 썸네일 이미지 (회색 네모 칸 안에 넣어서 사용)
// '기타'는 디자인처럼 가게 아이콘
export default function MenuThumb({ type, size }: { type: MenuType; size: number }) {
  const source = MENU_IMAGES[type];
  if (!source) {
    return <Ionicons name="storefront-outline" size={size * 0.6} color={colors.textSub} />;
  }
  return <Image source={source} style={{ width: size, height: size }} resizeMode="contain" />;
}
