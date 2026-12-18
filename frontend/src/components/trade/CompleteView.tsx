import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { ReactNode, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IMAGES } from '../../constants/images';
import { colors, fontSize, radius, spacing } from '../../constants/theme';
import { requestActions, usePoints } from '../../store/requestStore';
import { DeliveryRequest } from '../../types/request';
import { formatWon } from '../../utils/format';
import PrimaryButton from '../common/PrimaryButton';
import TextButton from '../common/TextButton';
import DevSimulator from './DevSimulator';

const withComma = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

type Props = {
  request: DeliveryRequest;
  role: 'request' | 'delivery';
};

function InfoRow({ label, value, accent, right }: {
  label: string;
  value: string;
  accent?: boolean;
  right?: ReactNode;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, accent && styles.accent]}>{value}</Text>
      {right}
    </View>
  );
}

// S-35 거래 완료(배달자) / S-35b 거래 완료(요청자)
export default function CompleteView({ request: r, role }: Props) {
  const router = useRouter();
  const { available } = usePoints();
  const [copied, setCopied] = useState(false);

  const price = r.actualFoodPrice ?? r.estimatedFoodPrice;
  const courier = r.courierNickname ?? '배달자';
  const isCourier = role === 'delivery';

  const copyAccount = async () => {
    if (!r.courierAccount) return;
    await Clipboard.setStringAsync(r.courierAccount);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Image
          source={isCourier ? IMAGES.coin : IMAGES.door}
          style={[styles.illust, !isCourier && styles.illustRounded]}
          resizeMode="contain"
        />

        <Text style={styles.title}>{isCourier ? `${r.reward}P를 받았어요!` : '잘 받았어요!'}</Text>
        <Text style={styles.sub}>
          {isCourier
            ? `${r.requesterNickname} 님이 수령을 확인했어요.\n음식값 ${formatWon(price)}은 곧 송금될 거예요.`
            : `${courier} 님께 ${r.reward}P를 보냈어요.\n음식값 송금도 잊지 마세요.`}
        </Text>

        <View style={styles.box}>
          {isCourier ? (
            <>
              <InfoRow label="쓸 수 있는 포인트" value={`${withComma(available)}P`} accent />
              <InfoRow label="이번 배달" value={r.menu} />
              {/* 정책: 배달자가 입금을 확인해야 정산 완료 (디자인에 없어 추가) */}
              <InfoRow
                label="음식값 정산"
                value={r.foodSettled ? '완료' : '입금 대기'}
                right={
                  !r.foodSettled ? (
                    <Pressable
                      style={styles.pill}
                      onPress={() => requestActions.confirmPayment(r.id)} // TODO: API
                    >
                      <Text style={styles.pillText}>입금 받았어요</Text>
                    </Pressable>
                  ) : null
                }
              />
            </>
          ) : (
            <>
              <InfoRow label="송금할 음식값" value={formatWon(price)} accent />
              <InfoRow label="받는 사람" value={courier} />
              {/* 송금 전까지 계좌 표시 + 복사 (디자인에 없어 추가) */}
              {!r.foodSettled && r.courierAccount ? (
                <InfoRow
                  label="계좌"
                  value={r.courierAccount}
                  right={
                    <Pressable style={styles.pill} onPress={copyAccount}>
                      <Text style={styles.pillText}>{copied ? '복사했어요' : '복사'}</Text>
                    </Pressable>
                  }
                />
              ) : null}
            </>
          )}
        </View>

        {/* 문제가 있을 때 신고 (음식값 미송금·음식 누락 등) */}
        <Pressable
          onPress={() => router.push({ pathname: '/report/[id]', params: { id: r.id } })}
          hitSlop={8}
        >
          <Text style={styles.reportLink}>문제가 있었나요? 신고하기</Text>
        </Pressable>

        {/* 테스트용: 배달자가 입금 확인한 것처럼 */}
        {!isCourier && !r.foodSettled && (
          <DevSimulator
            actions={[{ label: '배달자가 입금 확인', onPress: () => requestActions.confirmPayment(r.id) }]}
          />
        )}
      </ScrollView>

      <View style={styles.bottom}>
        <PrimaryButton label="확인" onPress={() => router.replace('/trades')} />
        {isCourier ? (
          <TextButton label="다른 요청 보기" onPress={() => router.replace('/')} />
        ) : (
          <TextButton label="지난 거래 보기" onPress={() => router.replace('/history')} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  illust: {
    width: 190,
    height: 190,
    marginBottom: spacing.sm,
  },
  illustRounded: {
    borderRadius: radius.xl,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
  },
  sub: {
    fontSize: fontSize.body,
    color: colors.textSub,
    textAlign: 'center',
    lineHeight: 22,
  },
  box: {
    alignSelf: 'stretch',
    backgroundColor: colors.bgGray,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
    marginTop: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowLabel: {
    width: 120,
    fontSize: fontSize.body,
    color: colors.textSub,
  },
  rowValue: {
    flex: 1,
    fontSize: fontSize.body,
    color: colors.text,
    fontWeight: '600',
  },
  accent: {
    color: colors.primary,
  },
  pill: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  pillText: {
    fontSize: fontSize.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  reportLink: {
    fontSize: fontSize.sub,
    color: colors.textMuted,
    textDecorationLine: 'underline',
    marginTop: spacing.xs,
  },
  bottom: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
    gap: spacing.xs,
  },
});
