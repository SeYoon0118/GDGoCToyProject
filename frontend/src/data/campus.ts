import { Campus } from '../types/request';

// S-10b 캠퍼스 선택 시트에 보여 줄 정보
export const CAMPUS_OPTIONS: { value: Campus; label: string; desc: string }[] = [
  { value: '수정', label: '수정캠퍼스', desc: '돈암동 · 수정관, 성신관, 난향관 등' },
  { value: '운정그린', label: '운정그린캠퍼스', desc: '미아동 · A·B·C동, 파빌리온' },
];

export const campusLabel = (campus: Campus) =>
  CAMPUS_OPTIONS.find((c) => c.value === campus)?.label ?? campus;

// 캠퍼스별 건물 목록 (홈 건물 필터용)
// TODO: 하늬님이 준 src/data/campus_buildings.json 으로 바꿔 주세요.
//       파일 구조를 알려 주시면 연결 코드를 같이 짜 드릴게요.
export const BUILDINGS: Record<Campus, string[]> = {
  수정: [
    '수정관',
    '성신관',
    '난향관',
    '학생회관',
    '중앙도서관',
    '조형1관',
    '조형2관',
    '음악관',
    '과학관',
    '생활과학관',
    '행정관',
    '미디어정보관',
    '체육관',
  ],
  운정그린: ['A동', 'B동', 'C동', '파빌리온'],
};
