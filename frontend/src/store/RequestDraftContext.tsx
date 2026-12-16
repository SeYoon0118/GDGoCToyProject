import { createContext, ReactNode, useContext, useState } from 'react';
import { MenuType } from '../types/request';

// 요청 작성 3단계 동안 입력값을 한곳에 모아 두는 "임시 저장소"
// ①②③ 화면이 모두 이 값을 같이 읽고 고쳐요.
// 뒤로 갔다 와도 값이 남아 있고, S-22 등록 확인에서 한 번에 보여 줄 수 있어요.
// (AI 요청글 자동 정리도 나중에 update() 한 번으로 여러 칸을 채우면 돼요)

export type TimeOption = '20' | '30' | '60' | 'custom';

export type RequestDraft = {
  // ① 무엇을
  menuType: MenuType | null;
  menu: string;
  store: string;
  memo: string;
  // ② 어디로·언제
  building: string | null;
  placeDetail: string; // 강의실·위치
  timeOption: TimeOption | null;
  arriveAt: string | null; // ISO
  // ③ 보상
  reward: number;
  estimatedFoodPrice: number | null; // 원
};

const INITIAL: RequestDraft = {
  menuType: null,
  menu: '',
  store: '',
  memo: '',
  building: null,
  placeDetail: '',
  timeOption: null,
  arriveAt: null,
  reward: 500, // 기본 추천값
  estimatedFoodPrice: null,
};

type ContextValue = {
  draft: RequestDraft;
  update: (patch: Partial<RequestDraft>) => void; // 일부 칸만 바꾸기
  reset: () => void;
};

const RequestDraftContext = createContext<ContextValue | null>(null);

export function RequestDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<RequestDraft>(INITIAL);

  const update = (patch: Partial<RequestDraft>) => setDraft((prev) => ({ ...prev, ...patch }));
  const reset = () => setDraft(INITIAL);

  return (
    <RequestDraftContext.Provider value={{ draft, update, reset }}>
      {children}
    </RequestDraftContext.Provider>
  );
}

// 각 화면에서 const { draft, update } = useRequestDraft(); 로 사용
export function useRequestDraft() {
  const ctx = useContext(RequestDraftContext);
  if (!ctx) throw new Error('useRequestDraft는 RequestDraftProvider 안에서만 쓸 수 있어요');
  return ctx;
}
