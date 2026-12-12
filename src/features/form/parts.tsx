import { Image } from 'expo-image';
import { Check, Play, Plus, Square, SquareCheck, Video, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View, type TextInputProps } from 'react-native';
import { AmountField } from '../../components/AmountField';
import { Field } from '../../components/ui';
import { isVideoFile, mediaUri } from '../../services/media';
import type { MediaDraft } from '../../services/types';
import { colors, radius, space, type } from '../../theme';
import type { FormValues } from './model';

type TextKeys = { [K in keyof FormValues]: FormValues[K] extends string ? K : never }[keyof FormValues];

export function Input({ name, label, ...props }: TextInputProps & { name: TextKeys; label: string; required?: boolean }) {
  const { control } = useFormContext<FormValues>();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field label={label} value={field.value} onChangeText={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message} {...props} />
      )}
    />
  );
}

export function MoneyInput({ name, label }: { name: 'price' | 'renovationCost' | 'otherCosts'; label: string }) {
  const { control } = useFormContext<FormValues>();
  const currency = useWatch({ control, name: 'currency' });
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <AmountField key={currency} label={label} currency={currency} value={field.value} onChange={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message} />
      )}
    />
  );
}

export function Bind<K extends keyof FormValues>({ name, children }: {
  name: K; children: (value: FormValues[K], onChange: (v: FormValues[K]) => void) => ReactNode;
}) {
  const { control } = useFormContext<FormValues>();
  return <Controller control={control} name={name} render={({ field }) => <>{children(field.value as FormValues[K], field.onChange)}</>} />;
}

export const Pair = ({ children }: { children: ReactNode }) => (
  <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>{children}</View>
);

const STEPS = ['Basic Info', 'Location', 'Details'];

export function Progress({ step, onJump }: { step: number; onJump: (i: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', paddingHorizontal: space.lg }}>
      {STEPS.map((label, i) => (
        <Pressable key={label} accessibilityRole="button" accessibilityLabel={`Step ${i + 1}, ${label}`} accessibilityState={{ selected: i === step }} onPress={() => onJump(i)} style={styles.step}>
          {i > 0 ? <View style={[styles.line, i <= step && { backgroundColor: colors.accent }]} /> : null}
          <View style={[styles.dot, i <= step && { backgroundColor: colors.accent, borderColor: colors.accent }]}>
            {i < step ? <Check size={16} color={colors.text} /> : <Text style={styles.number}>{i + 1}</Text>}
          </View>
          <Text style={[type.muted, i === step && { color: colors.text, fontWeight: '700' }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Toggle({ label, checked, onPress }: { label: string; checked: boolean; onPress: () => void }) {
  const Icon = checked ? SquareCheck : Square;
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={onPress} style={styles.toggle}>
      <Icon size={18} color={checked ? colors.accent : colors.muted} />
      <Text style={[type.muted, { color: colors.text, flex: 1 }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

/** Thumbnails for one media group; tapping a photo makes it the cover. */
export function MediaGrid({ items, onAdd, onAddVideo, onRemove, onCover, addLabel }: {
  items: MediaDraft[]; onAdd: () => void; onAddVideo?: () => void; onRemove: (file: string) => void;
  onCover?: (file: string) => void; addLabel: string;
}) {
  const hasCover = items.some((m) => m.isCover);
  const firstPhoto = items.find((m) => m.kind === 'photo');
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {items.map((m) => {
        const cover = !!onCover && (hasCover ? m.isCover : m === firstPhoto);
        return (
          <Pressable key={m.file} accessibilityLabel={cover ? 'Cover photo' : 'Set as cover'} onPress={() => m.kind === 'photo' && onCover?.(m.file)} style={[styles.thumb, cover && { borderColor: colors.accent }]}>
            {isVideoFile(m.file) ? <Play size={24} color={colors.text} /> : <Image source={{ uri: mediaUri(m.file) }} style={StyleSheet.absoluteFill} />}
            {cover ? <Text style={styles.cover}>Cover</Text> : null}
            <Pressable accessibilityLabel="Remove" hitSlop={8} onPress={() => onRemove(m.file)} style={styles.remove}>
              <X size={13} color={colors.text} />
            </Pressable>
          </Pressable>
        );
      })}
      <Pressable accessibilityRole="button" accessibilityLabel={addLabel} onPress={onAdd} style={[styles.thumb, styles.add]}>
        <Plus size={22} color={colors.text} />
        <Text style={[type.muted, { textAlign: 'center', fontSize: 11 }]}>{addLabel}</Text>
      </Pressable>
      {onAddVideo ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Add video" onPress={onAddVideo} style={[styles.thumb, styles.add]}>
          <Video size={22} color={colors.text} />
          <Text style={[type.muted, { textAlign: 'center', fontSize: 11 }]}>Add video</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  step: { flex: 1, alignItems: 'center', gap: 4 },
  line: { position: 'absolute', height: 2, top: 15, left: '-50%', right: '50%', marginHorizontal: 20, backgroundColor: colors.border },
  dot: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  number: { color: colors.text, fontWeight: '700' },
  toggle: {
    width: '48.5%', flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, minHeight: 42,
    borderRadius: radius.sm, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg2,
  },
  thumb: {
    width: 100, height: 92, borderRadius: radius.md, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent',
    backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center',
  },
  add: { borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed', gap: 2 },
  cover: {
    position: 'absolute', top: 5, left: 5, color: colors.text, backgroundColor: colors.accent, fontSize: 10,
    fontWeight: '700', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, overflow: 'hidden',
  },
  remove: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', justifyContent: 'center' },
});
