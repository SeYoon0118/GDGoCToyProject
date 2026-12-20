import { useRouter } from 'expo-router';
import { useState } from 'react';

import AccountForm from '../../components/common/AccountForm';
import RequestStepLayout from '../../components/request/RequestStepLayout';
import { accountActions, isValidAccount, PayoutAccount, useAccount } from '../../store/accountStore';

// 설정 > 정산 계좌 (배달하고 음식값 받을 계좌) — 디자인 나오기 전 임시 레이아웃
// 여기서 바꾼 계좌는 다음 수락부터 쓰여요. 이미 진행 중인 거래의 계좌는 바뀌지 않아요.
export default function AccountScreen() {
  const router = useRouter();
  const saved = useAccount();
  const [form, setForm] = useState<PayoutAccount>(saved ?? { bank: '', number: '' });

  const changed = !saved || saved.bank !== form.bank || saved.number !== form.number;
  const canSave = isValidAccount(form) && changed;

  return (
    <RequestStepLayout
      headerTitle="정산 계좌"
      title={'배달하고 음식값을\n받을 계좌예요'}
      buttonLabel={saved ? '변경하기' : '저장하기'}
      buttonDisabled={!canSave}
      onPressButton={() => {
        accountActions.save(form);
        router.back();
      }}
      footerNote="바꾼 계좌는 다음 수락부터 쓰여요. 진행 중인 거래에는 적용되지 않아요."
    >
      <AccountForm value={form} onChange={setForm} />
    </RequestStepLayout>
  );
}
