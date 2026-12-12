import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Bookmark, CalendarDays, House, Map, SquarePen, type LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme';

const ICONS: Record<string, [LucideIcon, string]> = {
  index: [House, 'Home'],
  saved: [Bookmark, 'Saved'],
  map: [Map, 'Map'],
  planning: [CalendarDays, 'Planning'],
  notes: [SquarePen, 'Notes'],
};

export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { bottom: Math.max(insets.bottom - 8, 12) }]}>
      {state.routes.map((route, index) => {
        const [Icon, label] = ICONS[route.name] ?? [House, route.name];
        const focused = state.index === index;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: focused }}
            style={styles.item}
            onPress={() => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
            }}>
            {focused ? <Animated.View entering={ZoomIn.duration(180)} style={styles.active} /> : null}
            <Icon size={22} color={focused ? colors.onPrimary : colors.text} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', padding: 8,
    borderRadius: radius.pill, backgroundColor: 'rgba(41,47,57,0.97)', borderWidth: 1, borderColor: colors.border,
  },
  item: { width: 56, height: 48, alignItems: 'center', justifyContent: 'center' },
  active: { position: 'absolute', width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary },
});
