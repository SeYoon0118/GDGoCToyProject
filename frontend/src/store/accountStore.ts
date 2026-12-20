import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

// 음식값 받을 계좌 (배달자용)
// - 처음 수락할 때 S-12 팝업에서 입력하면 폰에 저장해요
// - 다음 수락부터는 저장된 계좌를 자동으로 써요
// - 마이 → 설정 → 정산 계좌에서 바꿀 수 있어요
// - 서버(API 13 수락)에는 courierAccountNumber 하나로 보내요 → toAccountString()

export type PayoutAccount = {
  bank: string;
  number: string; // 숫자만
};

export const BANKS = [
  '국민',
  '신한',
  '우리',
  '하나',
  '농협',
  '기업',
  '카카오뱅크',
  '토스뱅크',
  '케이뱅크',
  '새마을',
  '우체국',
  '기타',
];

// 은행마다 자릿수가 달라서 넓게 잡았어요
export const ACCOUNT_MIN_LEN = 10;
export const ACCOUNT_MAX_LEN = 14;

export const onlyDigits = (s: string) => s.replace(/\D/g, '').slice(0, ACCOUNT_MAX_LEN);

export const isValidAccount = (a: Partial<PayoutAccount> | null | undefined) =>
  !!a?.bank && !!a.number && a.number.length >= ACCOUNT_MIN_LEN && a.number.length <= ACCOUNT_MAX_LEN;

// 서버로 보내고, 요청자 화면에 보일 문자열 (예: "국민 12345678901234")
export const toAccountString = (a: PayoutAccount) => `${a.bank} ${a.number}`;

// 화면 표시용 가림: 앞 4자리·뒤 2자리만 보여 줘요 (예: "국민 1234******34")
export const maskAccount = (a: PayoutAccount) =>
  `${a.bank} ${a.number.slice(0, 4)}${'*'.repeat(Math.max(a.number.length - 6, 0))}${a.number.slice(-2)}`;

const STORAGE_KEY = 'ogil-payout-account';

let account: PayoutAccount | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

AsyncStorage.getItem(STORAGE_KEY)
  .then((raw) => {
    if (raw) {
      account = JSON.parse(raw);
      emit();
    }
  })
  .catch(() => {});

export function useAccount() {
  return useSyncExternalStore(subscribe, () => account);
}

export const accountActions = {
  save(a: PayoutAccount) {
    account = { bank: a.bank, number: onlyDigits(a.number) };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(account)).catch(() => {});
    emit();
  },
  clear() {
    account = null;
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    emit();
  },
};
