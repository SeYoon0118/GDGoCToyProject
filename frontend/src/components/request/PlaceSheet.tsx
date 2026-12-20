import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, fontSize, radius, spacing } from '../../constants/theme';
import { campusLabel } from '../../data/campus';
import { useBuildingNames } from '../../store/buildingStore';
import { Campus } from '../../types/request';
import Chip from '../common/Chip';
import PrimaryButton from '../common/PrimaryButton';
import TextField from '../common/TextField';

const CUSTOM = '__custom__'; // '직접 입력' 칩 표시용

type Props = {
  visible: boolean;
  campus: Campus;
  initialBuilding: string | null;
  initialDetail: string;
  onDone: (building: string, detail: string) => void;
  onClose: () => void;
};

// S-21 전달 장소 선택 시트 (+ S-21b 건물 직접 입력)
export default function PlaceSheet({
  visible,
  campus,
  initialBuilding,
  initialDetail,
  onDone,
  onClose,
}: Props) {
  const buildings = useBuildingNames(campus);

  const [selected, setSelected] = useState<string | null>(null);
  const [customBuilding, setCustomBuilding] = useState('');
  const [detail, setDetail] = useState('');

  // 시트를 열 때마다 이전에 고른 값으로 채우기
  useEffect(() => {
    if (!visible) return;
    if (initialBuilding && !buildings.includes(initialBuilding)) {
      setSelected(CUSTOM);
      setCustomBuilding(initialBuilding);
    } else {
      setSelected(initialBuilding);
      setCustomBuilding('');
    }
    setDetail(initialDetail);
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps

  const buildingName = selected === CUSTOM ? customBuilding.trim() : selected;
  const canDone = !!buildingName && detail.trim().length > 0;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable style={styles.backdrop} onPress={onClose}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.handle} />
            <Text style={styles.title}>전달 장소</Text>

            <Text style={styles.label}>{campusLabel(campus)} 건물</Text>
            <View style={styles.chips}>
              {buildings.map((b) => (
                <Chip key={b} label={b} active={selected === b} onPress={() => setSelected(b)} />
              ))}
              <Chip label="직접 입력" active={selected === CUSTOM} onPress={() => setSelected(CUSTOM)} />
            </View>

            {selected === CUSTOM && (
              <TextField
                label="건물 이름"
                placeholder="예: 정문 경비실"
                value={customBuilding}
                onChangeText={setCustomBuilding}
              />
            )}

            <TextField
              label="강의실·위치"
              placeholder="예: 301호 앞"
              value={detail}
              onChangeText={setDetail}
              helper="기숙사 등 개인 공간은 지정할 수 없어요"
            />

            <PrimaryButton
              label="선택 완료"
              disabled={!canDone}
              onPress={() => buildingName && onDone(buildingName, detail.trim())}
              style={styles.button}
            />
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: 32,
    gap: spacing.lg,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  title: {
    fontSize: fontSize.h2 + 1,
    fontWeight: '700',
    color: colors.text,
  },
  label: {
    fontSize: fontSize.sub,
    color: colors.textSub,
    marginBottom: -spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap', // 칩이 넘치면 다음 줄로
    gap: spacing.sm,
  },
  button: {
    marginTop: spacing.xs,
  },
});
