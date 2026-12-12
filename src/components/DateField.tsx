import DateTimePicker from '@react-native-community/datetimepicker';
import { CalendarDays } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { formatDate, formatTime } from '../lib/format';
import { colors, type } from '../theme';
import { Button, Sheet, styles } from './ui';

export function DateField({ label, value, onChange, mode = 'date' }: {
  label: string; value: number | null; onChange: (v: number) => void; mode?: 'date' | 'time';
}) {
  const [open, setOpen] = useState(false);
  const text = value == null ? '' : mode === 'date' ? formatDate(value) : formatTime(value);
  const picker = (
    <DateTimePicker
      value={new Date(value ?? Date.now())}
      mode={mode}
      display={Platform.OS === 'ios' ? (mode === 'date' ? 'inline' : 'spinner') : 'default'}
      themeVariant="dark"
      accentColor={colors.accent}
      onChange={(event, date) => {
        if (Platform.OS !== 'ios') setOpen(false);
        if (event.type !== 'dismissed' && date) onChange(date.getTime());
      }}
    />
  );
  return (
    <View style={{ flex: 1 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} style={styles.select} onPress={() => setOpen(true)}>
        <CalendarDays size={18} color={colors.text} />
        <View style={{ flex: 1 }}>
          <Text style={[type.muted, { fontSize: 11 }]}>{label}</Text>
          <Text style={{ color: text ? colors.text : colors.muted, fontSize: 15 }}>{text || 'Not set'}</Text>
        </View>
      </Pressable>
      {Platform.OS === 'ios' ? (
        <Sheet visible={open} title={label} onClose={() => setOpen(false)}>
          {picker}
          <Button title="Done" variant="primary" onPress={() => { if (value == null) onChange(Date.now()); setOpen(false); }} />
        </Sheet>
      ) : open ? (
        picker
      ) : null}
    </View>
  );
}
