import { useRouter } from 'expo-router';
import { House, LayoutList, Map, MapPin, Plus, Rows3, Settings } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PropertyCard } from '../../components/PropertyCard';
import { SearchBar } from '../../components/SearchBar';
import { Chip, ChipRow, EmptyState, Header, IconButton, Select } from '../../components/ui';
import { PROPERTY_TYPES } from '../../data/constants';
import { useFiltered } from '../../hooks';
import { updateSettings, useSettings } from '../../services/settings';
import { useStore } from '../../store';
import { colors, space } from '../../theme';

const CATEGORIES = [{ value: '', label: 'All' }, ...PROPERTY_TYPES.map((t) => ({ value: t.value as string, label: t.plural as string }))];

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const settings = useSettings();
  const setFilters = useStore((s) => s.setFilters);
  const resetFilters = useStore((s) => s.resetFilters);
  const { all, list, filters, filterCount } = useFiltered(query);

  const places = new Set<string>();
  for (const p of all) {
    const { city, area } = p.location;
    if (city) places.add(city);
    if (city && area) places.add(`${city}|${area}`);
  }
  const placeOptions = [...places].sort().map((value) => ({ value, label: value.replace('|', ' › ') }));
  const place = filters.area ? `${filters.city}|${filters.area}` : filters.city;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <Header
        title="Home"
        subtitle="My Property Catalog (Offline)"
        left={
          <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings')} style={styles.avatar}>
            {settings.name ? <Text style={styles.initial}>{settings.name.trim()[0]?.toUpperCase()}</Text> : <Settings size={22} color={colors.text} />}
          </Pressable>
        }
        right={<IconButton icon={Map} label="Open map" onPress={() => router.push('/map')} />}
      />
      <FlatList
        data={list}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PropertyCard property={item} compact={settings.listView} />}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: 170 }}
        ListHeaderComponent={
          <View style={{ gap: space.md }}>
            <SearchBar value={query} onChange={setQuery} placeholder="Search properties" onFilter={() => router.push('/filters')} filterCount={filterCount} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Select
                label="City and area"
                placeholder="All locations"
                icon={MapPin}
                value={place}
                options={placeOptions}
                onChange={(v) => {
                  const [city = '', area = ''] = v.split('|');
                  setFilters({ city, area });
                }}
              />
              <Chip label="Offline" dot={colors.success} />
              <IconButton
                icon={settings.listView ? Rows3 : LayoutList}
                label={settings.listView ? 'Show cards' : 'Show compact list'}
                onPress={() => updateSettings({ listView: !settings.listView })}
              />
            </View>
            <ChipRow scroll options={CATEGORIES} value={filters.type} onChange={(type) => setFilters({ type })} />
          </View>
        }
        ListEmptyComponent={
          all.length === 0 ? (
            <EmptyState icon={House} title="Your catalogue is empty" message="Add a property you found anywhere: a post, a message, an agent or a site visit." action="Add property" onAction={() => router.push('/property/form')} />
          ) : (
            <EmptyState icon={House} title="No matches" message="No property matches this search and these filters." action="Clear filters" onAction={() => { setQuery(''); resetFilters(); }} />
          )
        }
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add property"
        onPress={() => router.push('/property/form')}
        style={[styles.fab, { bottom: Math.max(insets.bottom - 8, 12) + 76 }]}>
        <Plus size={20} color={colors.onPrimary} />
        <Text style={{ color: colors.onPrimary, fontWeight: '700', fontSize: 15 }}>Add Property</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  initial: { color: colors.text, fontSize: 20, fontWeight: '700' },
  fab: {
    position: 'absolute', right: space.lg, flexDirection: 'row', alignItems: 'center', gap: 6, height: 50,
    paddingHorizontal: 20, borderRadius: 25, backgroundColor: colors.primary,
    shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
});
