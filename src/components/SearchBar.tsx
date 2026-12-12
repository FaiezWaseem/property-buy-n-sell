import { Search, SlidersHorizontal, X } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, space } from '../theme';

export function SearchBar({ value, onChange, placeholder, onFilter, filterCount }: {
  value: string; onChange: (v: string) => void; placeholder: string; onFilter?: () => void; filterCount?: number;
}) {
  return (
    <View style={styles.bar}>
      <Search size={18} color={colors.muted} />
      <TextInput
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardAppearance="dark"
        returnKeyType="search"
        autoCorrect={false}
        style={styles.input}
      />
      {value ? (
        <Pressable accessibilityLabel="Clear search" onPress={() => onChange('')} hitSlop={8}>
          <X size={16} color={colors.muted} />
        </Pressable>
      ) : null}
      {onFilter ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Filters" onPress={onFilter} hitSlop={10} style={{ flexDirection: 'row', gap: 4 }}>
          <SlidersHorizontal size={20} color={colors.text} />
          {filterCount ? <Text style={styles.count}>{filterCount}</Text> : null}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, height: 50,
    borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg2,
  },
  input: { flex: 1, color: colors.text, fontSize: 15, height: '100%' },
  count: { color: colors.accent, fontWeight: '800' },
});
