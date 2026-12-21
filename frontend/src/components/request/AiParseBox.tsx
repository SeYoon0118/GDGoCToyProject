import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../../constants/theme';
import { useRequestDraft } from '../../store/RequestDraftContext';
import { Campus } from '../../types/request';
import { parseRequestText, toDraftPatch } from '../../utils/aiParse';

const FIELD_LABEL: Record<string, string> = {
  items: '메뉴',
  menu: '메뉴',
  store: '구매처',
  place: '장소',
  building: '장소',
  arrival_time: '시간',
  arriveAt: '시간',
};

type Result = { kind: 'ok' | 'partial' | 'fail'; text: string } | null;

// S-20a 맨 위 AI 요청글 자동 정리 (AI-01) — 디자인 나오기 전 임시 레이아웃
// 한 문장을 쓰고 '자동으로 채우기' → 아래 칸과 ② 어디로·언제 칸을 채워요
// 보상 포인트는 AI가 건드리지 않아요
export default function AiParseBox({ campus }: { campus: Campus }) {
  const { update } = useRequestDraft();
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result>(null);
  const [slow, setSlow] = useState(false);

  // AI는 최대 30초까지 걸릴 수 있어서, 5초가 넘으면 기다려 달라고 안내
  useEffect(() => {
    if (!loading) {
      setSlow(false);
      return;
    }
    const timer = setTimeout(() => setSlow(true), 5_000);
    return () => clearTimeout(timer);
  }, [loading]);

  const run = async () => {
    const t = text.trim();
    if (!t || loading) return;
    setLoading(true);
    setResult(null);
    const parsed = await parseRequestText(t, campus);
    setLoading(false);

    const { patch, filled } = toDraftPatch(parsed);
    if (!parsed.ok || filled.length === 0) {
      // 원인은 개발 중에만 작게 보여 줘요 (__DEV__: Expo Go로 실행할 때 true)
      const why = __DEV__ && parsed.reason ? `\n(원인: ${parsed.reason})` : '';
      setResult({ kind: 'fail', text: `자동 입력에 실패했어요. 직접 입력해 주세요.${why}` });
      return;
    }
    update({ ...patch, aiFilled: filled });

    // 못 채운 칸 안내 (중복 이름 정리)
    const filledNames = new Set(filled.map((k) => FIELD_LABEL[k]).filter(Boolean));
    const missing = [
      ...new Set(
        ['menu', 'store', 'building', 'arriveAt']
          .map((k) => FIELD_LABEL[k])
          .filter((name) => !filledNames.has(name)),
      ),
    ];
    // AI 경고 안내 (민영님 안내: place_unmatched / time_past / time_too_soon)
    const notes: string[] = [];
    if (parsed.warnings.includes('place_unmatched') || (parsed.buildingRaw && !filled.includes('building'))) {
      if (parsed.buildingRaw) notes.push(`'${parsed.buildingRaw}'을(를) 건물 목록에서 찾지 못했어요. 장소를 직접 골라 주세요.`);
    }
    if (parsed.warnings.includes('time_past')) notes.push('이미 지난 시간이에요. 도착 시간을 다시 골라 주세요.');
    if (parsed.warnings.includes('time_too_soon'))
      notes.push('너무 가까운 시간이라 등록할 수 없어요. 20분 뒤 이후로 골라 주세요.');

    const head = missing.length
      ? `채운 칸을 확인해 주세요. ${missing.join('·')}은(는) 직접 입력해 주세요.`
      : '보라색 칸을 확인해 주세요. 장소·시간은 다음 단계에 채워 뒀어요.';
    setResult({ kind: missing.length || notes.length ? 'partial' : 'ok', text: [head, ...notes].join('\n') });
  };

  return (
    <View style={styles.box}>
      <View style={styles.titleRow}>
        <Ionicons name="sparkles" size={16} color={colors.primary} />
        <Text style={styles.title}>한 문장으로 쓰면 AI가 채워 줘요</Text>
      </View>

      <TextInput
        style={styles.input}
        placeholder="예: 9시까지 수정관 301호 앞으로 메가커피 아이스 아메리카노 두 잔"
        placeholderTextColor={colors.textMuted}
        value={text}
        onChangeText={setText}
        multiline
        maxLength={200}
        editable={!loading}
      />

      <Pressable
        onPress={run}
        disabled={!text.trim() || loading}
        style={({ pressed }) => [
          styles.button,
          (!text.trim() || loading) && styles.buttonDisabled,
          pressed && styles.pressed,
        ]}
      >
        {loading ? (
          <>
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text style={styles.buttonText}>{slow ? '조금만 기다려 주세요…' : '정리하는 중…'}</Text>
          </>
        ) : (
          <Text style={styles.buttonText}>자동으로 채우기</Text>
        )}
      </Pressable>

      {result && (
        <Text style={[styles.result, result.kind === 'fail' && styles.resultFail]}>{result.text}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  title: {
    fontSize: fontSize.body,
    fontWeight: '700',
    color: colors.text,
  },
  input: {
    minHeight: 72,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: fontSize.body,
    color: colors.text,
    textAlignVertical: 'top',
  },
  button: {
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  pressed: {
    opacity: 0.85,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: fontSize.body,
    fontWeight: '700',
  },
  result: {
    fontSize: fontSize.caption + 1,
    color: colors.primary,
    lineHeight: 18,
  },
  resultFail: {
    color: '#F04452',
  },
});
