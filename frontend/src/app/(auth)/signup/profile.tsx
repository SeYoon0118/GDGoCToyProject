import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AuthLayout from '../../../components/auth/AuthLayout';
import TextField from '../../../components/common/TextField';
import { colors, fontSize, radius, spacing } from '../../../constants/theme';
import { CAMPUS_OPTIONS } from '../../../data/campus';
import { authActions } from '../../../store/authStore';
import { Campus } from '../../../types/request';

// 영문 + 숫자 섞어서 8자 이상
const isValidPassword = (pw: string) => pw.length >= 8 && /[A-Za-z]/.test(pw) && /[0-9]/.test(pw);

// S-07 회원가입 · 비밀번호·닉네임·캠퍼스 (AUTH-03, AUTH-06)
export default function SignupProfileScreen() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [nickname, setNickname] = useState('');
  const [campus, setCampus] = useState<Campus>('수정');

  const pwError = password !== '' && !isValidPassword(password) ? '영문과 숫자를 섞어 8자 이상으로 정해 주세요' : null;
  const confirmError = confirm !== '' && confirm !== password ? '비밀번호가 서로 달라요' : null;

  const nick = nickname.trim();
  // TODO: API - 닉네임 중복 확인
  const nickError = nick !== '' && (nick.length < 2 || nick.length > 10) ? '닉네임은 2~10자로 정해 주세요' : null;
  const nickOk = nick.length >= 2 && !nickError;

  const canSubmit = isValidPassword(password) && confirm === password && nickOk;

  return (
    <AuthLayout
      headerTitle="회원가입"
      stepLabel="3 / 3"
      title={'비밀번호와 닉네임을\n정해 주세요'}
      buttonLabel="가입 완료"
      buttonDisabled={!canSubmit}
      onPressButton={() => {
        // TODO: API - 회원가입 (가입 축하 포인트 3,000P 지급)
        authActions.signup({ email: email ?? '', nickname: nick, campus }); // 가입되면 자동으로 홈으로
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
        onChangeText={setNickname}
        maxLength={10}
        helper={nickOk ? '사용할 수 있는 닉네임이에요' : '2~10자'}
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
