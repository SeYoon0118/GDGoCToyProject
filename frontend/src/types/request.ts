// 요청(배달 요청글) 데이터 모양
// 백엔드 API 명세가 나오면 필드 이름을 거기에 맞춰 바꿔 주세요.

// 캠퍼스 값은 DB·AI와 통일한 값 그대로 사용
export type Campus = '수정' | '운정그린';

// REQ-06 메뉴 종류 4개
export type MenuType = 'coffee' | 'meal' | 'snack' | 'etc';

// 거래 상태 5개
export type RequestStatus = '요청됨' | '수락' | '픽업 중' | '전달 완료' | '취소됨';

export type DeliveryRequest = {
  id: string;
  campus: Campus;
  menuType: MenuType;
  menu: string; // 예: 아이스 아메리카노 1잔
  store: string; // 구매처
  building: string; // 전달 건물
  place: string; // 강의실·상세 위치
  arriveAt: string; // 희망 도착 시각 (ISO 문자열)
  deadlineAt: string; // 수락 마감 시각 (ISO 문자열)
  reward: number; // 보상 포인트
  estimatedFoodPrice: number; // 예상 음식값 (원)
  status: RequestStatus;
  isMine: boolean; // 내가 올린 요청인지 (수락 불가)
  requesterNickname: string; // 요청자 닉네임 (S-11)
  memo?: string; // 요청 메모 (없을 수 있음)
};
