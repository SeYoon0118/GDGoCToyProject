import { DeliveryRequest } from '../types/request';

// 백엔드가 완성되기 전까지 쓰는 가짜 요청 목록
// 시간은 "지금으로부터 몇 분 뒤"로 만들어서, 언제 실행해도 마감 시간이 남아 있게 했어요.
const inMinutes = (min: number) => new Date(Date.now() + min * 60_000).toISOString();

export const MOCK_REQUESTS: DeliveryRequest[] = [
  {
    id: 'r1',
    campus: '수정',
    menuType: 'coffee',
    menu: '아이스 아메리카노 1잔',
    store: '학생회관 카페',
    building: '수정관',
    place: '301호',
    arriveAt: inMinutes(27),
    deadlineAt: inMinutes(12),
    reward: 500,
    estimatedFoodPrice: 2000,
    status: '요청됨',
    isMine: false,
    requesterNickname: '커피수혈중',
    memo: '샷 추가 없이, 얼음 많이 부탁드려요!',
  },
  {
    id: 'r2',
    campus: '수정',
    menuType: 'snack',
    menu: '삼각김밥 2개, 바나나우유',
    store: '교내 편의점',
    building: '난향관',
    place: '2층 라운지',
    arriveAt: inMinutes(95),
    deadlineAt: inMinutes(80),
    reward: 400,
    estimatedFoodPrice: 4300,
    status: '요청됨',
    isMine: false,
    requesterNickname: '공강없는사람',
    memo: '바나나우유는 꼭 빙그레로 부탁드려요',
  },
  {
    id: 'r3',
    campus: '수정',
    menuType: 'meal',
    menu: '에그마요 샌드위치 1개',
    store: '정문 앞 샌드위치집',
    building: '수정관',
    place: 'B104',
    arriveAt: inMinutes(185),
    deadlineAt: inMinutes(170),
    reward: 700,
    estimatedFoodPrice: 5500,
    status: '요청됨',
    isMine: false,
    requesterNickname: '배고픈3학년',
  },
  {
    id: 'r4',
    campus: '수정',
    menuType: 'coffee',
    menu: '카페라떼 1잔',
    store: '성신관 카페',
    building: '성신관',
    place: '205호',
    arriveAt: inMinutes(60),
    deadlineAt: inMinutes(45),
    reward: 300,
    estimatedFoodPrice: 3500,
    status: '요청됨',
    isMine: true, // '내 요청' 표시 확인용
    requesterNickname: '나',
  },
  {
    id: 'r5',
    campus: '운정그린',
    menuType: 'etc',
    menu: '문구점 A4 파일 2개',
    store: '운정그린 매점',
    building: 'B동',
    place: '102호',
    arriveAt: inMinutes(50),
    deadlineAt: inMinutes(35),
    reward: 300,
    estimatedFoodPrice: 3000,
    status: '요청됨',
    isMine: false,
    requesterNickname: '운정새내기',
    memo: '투명 파일이면 좋겠어요',
  },
];

// id로 요청 하나 찾기 (S-11 요청 상세에서 사용)
// TODO: 백엔드 연결 후 GET /requests/{id} API 호출로 교체
export function getRequestById(id: string) {
  return MOCK_REQUESTS.find((r) => r.id === id);
}
