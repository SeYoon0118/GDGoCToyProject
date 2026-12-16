// 화면에 보여 줄 형태로 바꾸는 함수 모음

// "2026-12-16T00:00:00Z" → "09:00"
export function formatClock(iso: string) {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

// 마감까지 남은 시간 → "마감 12분 전", "마감 1시간 20분 전"
export function formatRemaining(iso: string, now: number) {
  const diffMin = Math.floor((new Date(iso).getTime() - now) / 60_000);
  if (diffMin <= 0) return '마감됨';
  if (diffMin < 60) return `마감 ${diffMin}분 전`;
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  return m === 0 ? `마감 ${h}시간 전` : `마감 ${h}시간 ${m}분 전`;
}

// 마감까지 남은 시간만 → "12분", "1시간 20분" (지났으면 null)
export function formatDuration(iso: string, now: number) {
  const diffMin = Math.floor((new Date(iso).getTime() - now) / 60_000);
  if (diffMin <= 0) return null;
  if (diffMin < 60) return `${diffMin}분`;
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  return m === 0 ? `${h}시간` : `${h}시간 ${m}분`;
}

// "오늘 09:00", "내일 09:00" (그 외 날짜는 "12/18 09:00")
export function formatDayClock(iso: string, now: number) {
  const d = new Date(iso);
  const today = new Date(now);
  const tomorrow = new Date(now + 24 * 60 * 60_000);
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  const day = sameDay(d, today)
    ? '오늘'
    : sameDay(d, tomorrow)
      ? '내일'
      : `${d.getMonth() + 1}/${d.getDate()}`;
  return `${day} ${formatClock(iso)}`;
}

// 2000 → "2,000원"
export function formatWon(n: number) {
  return `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}원`;
}
