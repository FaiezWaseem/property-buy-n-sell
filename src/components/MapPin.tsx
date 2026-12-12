import { Building2, House, LandPlot, Store, Tractor, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';

export const TYPE_ICONS: Record<string, LucideIcon> = {
  house: House, apartment: Building2, plot: LandPlot, commercial: Store, farmhouse: Tractor,
};

export function MapPinView({ type, selected }: { type: string; selected?: boolean }) {
  const Icon = TYPE_ICONS[type] ?? House;
  const fill = selected ? colors.success : colors.primary;
  return (
    <View style={[styles.wrap, selected && { transform: [{ scale: 1.15 }] }]} collapsable={false}>
      <View style={[styles.head, { backgroundColor: fill }]}>
        <View style={[styles.core, selected && { backgroundColor: colors.success }]}>
          <Icon size={17} color={selected ? colors.onPrimary : colors.text} />
        </View>
      </View>
      <View style={[styles.tip, { borderTopColor: fill }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', padding: 4 },
  head: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  core: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  tip: { width: 0, height: 0, marginTop: -3, borderLeftWidth: 9, borderRightWidth: 9, borderTopWidth: 11, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
});
