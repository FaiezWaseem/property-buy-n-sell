import { BlurView } from 'expo-blur';
import { useRouter } from 'expo-router';
import { ArrowLeft, Check, ChevronDown, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, space, type } from '../theme';

/**
 * Edge-to-edge Android leaves KeyboardAvoidingView padded by the navigation bar after the keyboard
 * closes, so it is only switched on there while the keyboard is up.
 */
function useKeyboardAvoidance() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setShown(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setShown(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return Platform.OS === 'ios' || shown;
}

export function Screen({ children, header, footer, scroll = true, tabbed = false }: {
  children: ReactNode; header?: ReactNode; footer?: ReactNode; scroll?: boolean; tabbed?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const avoid = useKeyboardAvoidance();
  return (
    <KeyboardAvoidingView enabled={avoid} style={{ flex: 1, backgroundColor: colors.bg }} behavior="padding">
      <View style={{ flex: 1, paddingTop: insets.top }}>
        {header}
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: tabbed ? 120 : insets.bottom + space.xl }}>
            {children}
          </ScrollView>
        ) : (
          children
        )}
        {footer ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.md) }]}>{footer}</View> : null}
      </View>
    </KeyboardAvoidingView>
  );
}

export function Header({ title, subtitle, back, right, left }: {
  title: string; subtitle?: string; back?: boolean; right?: ReactNode; left?: ReactNode;
}) {
  const router = useRouter();
  return (
    <View style={styles.header}>
      {back ? <IconButton icon={ArrowLeft} label="Back" onPress={() => router.back()} /> : left}
      <View style={{ flex: 1 }}>
        <Text style={type.title} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={type.muted} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function IconButton({ icon: Icon, label, onPress, glass, active, color, filled, size = 44 }: {
  icon: LucideIcon; label: string; onPress?: () => void; glass?: boolean; active?: boolean; color?: string; filled?: boolean; size?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size, borderRadius: size / 2 },
        glass && styles.glassButton,
        active && { backgroundColor: colors.primary, borderColor: colors.primary },
        pressed && { opacity: 0.6 },
      ]}>
      <Icon size={size * 0.45} color={color ?? (active ? colors.onPrimary : colors.text)} fill={filled ? color : 'transparent'} />
    </Pressable>
  );
}

export function Button({ title, onPress, icon: Icon, variant = 'secondary', disabled, style }: {
  title: string; onPress: () => void; icon?: LucideIcon; variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const color = variant === 'primary' ? colors.onPrimary : variant === 'danger' ? colors.favourite : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && { backgroundColor: colors.primary, borderColor: colors.primary },
        (pressed || disabled) && { opacity: 0.55 },
        style,
      ]}>
      {Icon ? <Icon size={18} color={color} /> : null}
      <Text style={{ color, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, icon: Icon, dot }: {
  label: string; selected?: boolean; onPress?: () => void; icon?: LucideIcon; dot?: string;
}) {
  const color = selected ? colors.onPrimary : colors.text;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      disabled={!onPress}
      style={[styles.chip, selected && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
      {dot ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: dot }} /> : null}
      {Icon ? <Icon size={15} color={color} /> : null}
      <Text style={{ color, fontSize: 13, fontWeight: selected ? '700' : '500' }}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow<T extends string | number>({ options, value, onChange, scroll }: {
  options: readonly { value: T; label: string; icon?: LucideIcon }[]; value: T; onChange: (v: T) => void; scroll?: boolean;
}) {
  const chips = options.map((o) => (
    <Chip key={String(o.value)} label={o.label} icon={o.icon} selected={o.value === value} onPress={() => onChange(o.value)} />
  ));
  return scroll ? (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.row}>
      {chips}
    </ScrollView>
  ) : (
    <View style={styles.wrap}>{chips}</View>
  );
}

export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[styles.card, style]}>{children}</View>
);

export function Glass({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <BlurView intensity={30} tint="dark" style={[styles.glass, style]}>
      {children}
    </BlurView>
  );
}

export function Section({ title, action, onAction, children }: {
  title: string; action?: string; onAction?: () => void; children: ReactNode;
}) {
  return (
    <View style={{ gap: space.md }}>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Text style={type.heading}>{title}</Text>
        {action ? (
          <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
            <Text style={[type.muted, { color: colors.text }]}>{action}</Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export function Field({ label, error, required, style, ...input }: TextInputProps & {
  label: string; error?: string; required?: boolean;
}) {
  return (
    <View style={{ flex: 1, gap: space.xs }}>
      <Text style={type.muted}>
        {label}
        {required ? <Text style={{ color: colors.favourite }}> *</Text> : null}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        keyboardAppearance="dark"
        selectionColor={colors.accent}
        {...input}
        style={[styles.input, input.multiline && { minHeight: 96, textAlignVertical: 'top' }, !!error && { borderColor: colors.favourite }, style]}
      />
      {error ? <Text style={[type.muted, { color: colors.favourite }]}>{error}</Text> : null}
    </View>
  );
}

export function Sheet({ visible, title, onClose, header, tall, children }: {
  visible: boolean; title: string; onClose: () => void; children: ReactNode;
  header?: ReactNode; // stays put while the list scrolls
  tall?: boolean; // fixed height, so a list does not jump while being searched
}) {
  const insets = useSafeAreaInsets();
  const avoid = useKeyboardAvoidance();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, justifyContent: 'flex-end' }} behavior="padding" enabled={avoid}>
        <Pressable accessibilityLabel="Close" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.55)' }]} onPress={onClose} />
        <View style={[styles.sheet, tall && { height: '75%' }, { paddingBottom: insets.bottom + space.md }]}>
          <Text style={type.heading}>{title}</Text>
          {header}
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: space.sm }}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Row({ label, detail, selected, onPress, icon: Icon, danger }: {
  label: string; detail?: string; selected?: boolean; onPress: () => void; icon?: LucideIcon; danger?: boolean;
}) {
  const color = danger ? colors.favourite : colors.text;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.listRow, pressed && { opacity: 0.6 }]}>
      {Icon ? <Icon size={18} color={color} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={[type.body, { color }]}>{label}</Text>
        {detail ? <Text style={type.muted}>{detail}</Text> : null}
      </View>
      {selected ? <Check size={18} color={colors.accent} /> : null}
    </Pressable>
  );
}

export function Select({ label, value, options, onChange, placeholder = 'Any', icon: Icon, clearable = true }: {
  label: string; value: string; options: readonly (string | { value: string; label: string })[];
  onChange: (v: string) => void; placeholder?: string; icon?: LucideIcon; clearable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const items = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
  const current = items.find((o) => o.value === value)?.label ?? value;
  return (
    <View style={{ flex: 1 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${current || placeholder}`} onPress={() => setOpen(true)} style={styles.select}>
        {Icon ? <Icon size={18} color={colors.text} /> : null}
        <View style={{ flex: 1 }}>
          <Text style={[type.muted, { fontSize: 11 }]}>{label}</Text>
          <Text style={{ color: current ? colors.text : colors.muted, fontSize: 15 }} numberOfLines={1}>{current || placeholder}</Text>
        </View>
        <ChevronDown size={16} color={colors.muted} />
      </Pressable>
      <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
        {clearable ? <Row label={placeholder} selected={!value} onPress={() => { onChange(''); setOpen(false); }} /> : null}
        {items.map((o) => (
          <Row key={o.value} label={o.label} selected={o.value === value} onPress={() => { onChange(o.value); setOpen(false); }} />
        ))}
      </Sheet>
    </View>
  );
}

export function EmptyState({ icon: Icon, title, message, action, onAction }: {
  icon: LucideIcon; title: string; message: string; action?: string; onAction?: () => void;
}) {
  return (
    <View style={{ alignItems: 'center', padding: space.xl, gap: space.md }}>
      <View style={styles.emptyIcon}><Icon size={26} color={colors.muted} /></View>
      <Text style={type.heading}>{title}</Text>
      <Text style={[type.muted, { textAlign: 'center' }]}>{message}</Text>
      {action && onAction ? <Button title={action} onPress={onAction} variant="primary" /> : null}
    </View>
  );
}

export const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.sm },
  footer: { flexDirection: 'row', gap: space.md, paddingHorizontal: space.lg, paddingTop: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  iconButton: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg2 },
  glassButton: { backgroundColor: colors.glass, borderColor: 'rgba(255,255,255,0.18)' },
  button: {
    minHeight: 52, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg2,
    flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg,
  },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 36,
    borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg2,
  },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space.lg, gap: space.md },
  glass: { overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', borderRadius: radius.pill },
  input: {
    color: colors.text, fontSize: 15, minHeight: 48, borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.bg2, paddingHorizontal: space.md, paddingVertical: space.md,
  },
  select: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 52, paddingHorizontal: space.md,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg2,
  },
  sheet: {
    maxHeight: '75%', backgroundColor: colors.bg2, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg,
    padding: space.lg, gap: space.md, borderWidth: 1, borderColor: colors.border,
  },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 46 },
  emptyIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
});
