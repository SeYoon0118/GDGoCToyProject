import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { authApi, errorMessage } from '../../../api/auth';
import AuthLayout from '../../../components/auth/AuthLayout';
import TextField from '../../../components/common/TextField';
import { colors, fontSize, radius, spacing } from '../../../constants/theme';
import { CAMPUS_OPTIONS } from '../../../data/campus';
import { Campus } from '../../../types/request';
import { isValidNickname, isValidPassword, NICKNAME_RULE } from '../../../utils/validation';


// S-07 회원가입 · 비밀번호·닉네임·캠퍼스 (AUTH-03, AUTH-06)
export default function SignupProfileScreen() {
  const { email, verificationToken } = useLocalSearchParams<{ email: string; verificationToken: string }>();
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [nickname, setNickname] = useState('');
  const [campus, setCampus] = useState<Campus>('수정');

  const pwError = password !== '' && !isValidPassword(password) ? '영문과 숫자를 섞어 8자 이상으로 정해 주세요' : null;
  const confirmError = confirm !== '' && confirm !== password ? '비밀번호가 서로 달라요' : null;

  const nick = nickname.trim();
  // 중복 닉네임은 가입 버튼을 누르면 서버가 알려 줘요 (serverError)
  const nickError =
    nick !== '' && !isValidNickname(nick) ? `닉네임은 ${NICKNAME_RULE}만 쓸 수 있어요` : serverError;
  const nickOk = isValidNickname(nick);

  const canSubmit = isValidPassword(password) && confirm === password && nickOk && !loading;

  return (
    <AuthLayout
      headerTitle="회원가입"
      stepLabel="3 / 3"
      title={'비밀번호와 닉네임을\n정해 주세요'}
      buttonLabel={loading ? '가입하는 중…' : '가입 완료'}
      buttonDisabled={!canSubmit}
      onPressButton={async () => {
        setLoading(true);
        setServerError(null);
        try {
          // 가입 축하 3,000P는 서버가 지급. 가입되면 자동으로 홈으로
          await authApi.signup({
            email: email ?? '',
            password,
            nickname: nick,
            campus,
            verificationToken: verificationToken ?? '',
          });
        } catch (e) {
          setServerError(errorMessage(e));
        } finally {
          setLoading(false);
        }
      }}
    >
      <TextField
        label="비밀번호"
        placeholder="비밀번호"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        helper="영문과 숫자를 섞어 8자 이상"
        error={pwError}
      />
      <TextField
        label="비밀번호 확인"
        placeholder="비밀번호 다시 입력"
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry
        autoCapitalize="none"
        error={confirmError}
      />
      <TextField
        label="닉네임"
        placeholder="예: 오는길에유나"
        value={nickname}
        onChangeText={(t) => {
          setNickname(t);
          setServerError(null);
        }}
        maxLength={10}
        helper={nickOk ? '규칙에 맞는 닉네임이에요' : NICKNAME_RULE}
        error={nickError}
      />

      {/* 캠퍼스 선택 (두 칸 토글) */}
      <View style={styles.section}>
        <Text style={styles.label}>주로 다니는 캠퍼스</Text>
        <View style={styles.segment}>
          {CAMPUS_OPTIONS.map((opt) => {
            const active = opt.value === campus;
            return (
              <Pressable
                key={opt.value}
                onPress={() => setCampus(opt.value)}
                style={[styles.segmentItem, active && styles.segmentActive]}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.helper}>홈에서 이 캠퍼스 요청을 먼저 보여 드려요. 언제든 바꿀 수 있어요.</Text>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  label: {
    fontSize: fontSize.sub,
    color: colors.textSub,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.bgGray,
    borderRadius: radius.lg,
    padding: 4,
  },
  segmentItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radius.md,
  },
  segmentActive: {
    backgroundColor: colors.bg,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segmentText: {
    fontSize: fontSize.body,
    color: colors.textSub,
  },
  segmentTextActive: {
    color: colors.text,
    fontWeight: '700',
  },
  helper: {
    fontSize: fontSize.caption,
    color: colors.textMuted,
  },
});
