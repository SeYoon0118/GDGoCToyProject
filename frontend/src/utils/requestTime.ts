// 요청 작성의 도착 시간·수락 마감 계산 (REQ-02, REQ-07)

// 수락 마감 = 희망 도착 시간 N분 전 (정책: 15분)
export const DEADLINE_BEFORE_MIN = 15;

// 수락할 수 있는 시간이 최소 이만큼은 남아야 등록 가능
// (직접 선택한 시간에만 적용. 도착 칩은 20분 뒤부터라 항상 통과)
export const MIN_ACCEPT_WINDOW_MIN = 5;

const MIN = 60_000;

// 지금부터 N분 뒤 (보기 좋게 5분 단위로 올림)
export function arriveAfter(minutes: number, now = Date.now()) {
  const t = now + minutes * MIN;
  const rounded = Math.ceil(t / (5 * MIN)) * (5 * MIN);
  return new Date(rounded).toISOString();
}

// 도착 시간 → 수락 마감 시간
export function calcDeadline(arriveIso: string) {
  return new Date(new Date(arriveIso).getTime() - DEADLINE_BEFORE_MIN * MIN).toISOString();
}

// 이 도착 시간으로 등록해도 되는지 확인. 문제가 있으면 안내 문구, 괜찮으면 null
export function checkArriveTime(arriveIso: string, now = Date.now()) {
  const arrive = new Date(arriveIso).getTime();
  if (arrive <= now) return '이미 지난 시간이에요. 다른 시간을 골라 주세요.';
  const deadline = new Date(calcDeadline(arriveIso)).getTime();
  if (deadline - now < MIN_ACCEPT_WINDOW_MIN * MIN) {
    return '수락할 수 있는 시간이 너무 짧아요. 20분 뒤 이후로 골라 주세요.';
  }
  return null;
}
