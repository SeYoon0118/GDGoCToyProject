import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import TextField from '../../../components/common/TextField';
import AiParseBox from '../../../components/request/AiParseBox';
import MenuTypeSelector from '../../../components/request/MenuTypeSelector';
import RequestStepLayout from '../../../components/request/RequestStepLayout';
import { colors, fontSize, radius, spacing } from '../../../constants/theme';
import { MOCK_USER } from '../../../mocks/user';
import { useAuth } from '../../../store/authStore';
import { useRequestDraft } from '../../../store/RequestDraftContext';

// S-20a 요청 작성 ① 무엇을 (REQ-01, REQ-06) + AI 요청글 자동 정리 (AI-01)
export default function RequestWhatScreen() {
  const router = useRouter();
  const { draft, update } = useRequestDraft();
  const { user } = useAuth();
  const campus = user?.campus ?? MOCK_USER.campus; // 가입 때 고른 캠퍼스
  const ai = (k: (typeof draft.aiFilled)[number]) => draft.aiFilled.includes(k);

  // 필수: 종류·메뉴·구매처 (메모는 선택)
  const canNext = !!draft.menuType && draft.menu.trim() !== '' && draft.store.trim() !== '';

  return (
    <RequestStepLayout
      step={1}
      title="무엇을 부탁할까요?"
      buttonLabel="다음"
      buttonDisabled={!canNext}
      onPressButton={() => router.push('/request/new/where')}
    >
      <AiParseBox campus={campus} />

      <View style={[styles.section, ai('menuType') && styles.aiSection]}>
        <Text style={styles.label}>종류</Text>
        <MenuTypeSelector
          selected={draft.menuType}
          onSelect={(menuType) => update({ menuType })}
        />
      </View>

      <TextField
        label="메뉴"
        placeholder="예: 아이스 아메리카노 1잔"
        value={draft.menu}
        highlight={ai('menu')}
        onChangeText={(menu) => update({ menu })}
      />

      <TextField
        label="구매처"
        placeholder="예: 학생회관 카페"
        value={draft.store}
        highlight={ai('store')}
        onChangeText={(store) => update({ store })}
      />

      <TextField
        label="메모 (선택)"
        placeholder="예: 샷 추가 없이, 얼음 많이"
        value={draft.memo}
        highlight={ai('memo')}
        onChangeText={(memo) => update({ memo })}
      />
    </RequestStepLayout>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  aiSection: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.sm,
    margin: -spacing.sm - 1,
  },
  label: {
    fontSize: fontSize.sub,
    color: colors.textSub,
  },
});
