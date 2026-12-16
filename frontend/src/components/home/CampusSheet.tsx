import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../../constants/theme';
import { CAMPUS_OPTIONS } from '../../data/campus';
import { Campus } from '../../types/request';

type Props = {
  visible: boolean;
  selected: Campus;
  onSelect: (campus: Campus) => void;
  onClose: () => void;
};

// S-10b 캠퍼스 선택 바텀시트 (HOME-04)
export default function CampusSheet({ visible, selected, onSelect, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {/* 어두운 배경을 누르면 닫힘 */}
      <Pressable style={styles.backdrop} onPress={onClose}>
        {/* 시트 안쪽을 눌렀을 때는 닫히지 않게 빈 onPress */}
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <Text style={styles.title}>캠퍼스</Text>

          {CAMPUS_OPTIONS.map((opt) => {
            const active = opt.value === selected;
            return (
              <Pressable
                key={opt.value}
                style={styles.option}
                onPress={() => {
                  onSelect(opt.value);
                  onClose();
                }}
              >
                <View style={styles.optionText}>
                  <Text style={[styles.label, active && styles.labelActive]}>{opt.label}</Text>
                  <Text style={styles.desc}>{opt.desc}</Text>
                </View>
                {active && <Ionicons name="checkmark" size={22} color={colors.primary} />}
              </Pressable>
            );
          })}

          <Text style={styles.note}>선택한 캠퍼스의 요청만 보여요</Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    paddingBottom: 40,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: fontSize.h2 + 1,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  optionText: {
    flex: 1,
    gap: spacing.xs,
  },
  label: {
    fontSize: fontSize.body + 1,
    fontWeight: '700',
    color: colors.text,
  },
  labelActive: {
    color: colors.primary,
  },
  desc: {
    fontSize: fontSize.sub,
    color: colors.textMuted,
  },
  note: {
    marginTop: spacing.sm,
    fontSize: fontSize.caption,
    color: colors.textMuted,
  },
});
