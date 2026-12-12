import { useRouter } from 'expo-router';
import { LayoutGrid, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { amenityIcon } from '../components/AmenityIcon';
import { AmountField } from '../components/AmountField';
import { AreaPicker } from '../components/AreaPicker';
import { TYPE_ICONS } from '../components/MapPin';
import { Button, Chip, ChipRow, Field, Header, IconButton, Screen, Section, Select } from '../components/ui';
import { AMENITIES, CONDITIONS, PROPERTY_TYPES, PURPOSES, SOURCES, TRACKING_STATUSES } from '../data/constants';
import { useFiltered } from '../hooks';
import { unitLabel } from '../lib/area';
import { SORTS } from '../lib/filters';
import { parseNumber } from '../lib/format';
import { useSettings } from '../services/settings';
import { useStore } from '../store';
import { colors, radius, space, type } from '../theme';

/** Keeps the typed text so partial input such as "1." is not rewritten mid-entry. */
function NumberField({ label, value, onChange }: { label: string; value: number | null; onChange: (v: number | null) => void }) {
  const [text, setText] = useState(value == null ? '' : String(value));
  if (value == null && parseNumber(text) != null) setText('');
  return <Field label={label} value={text} keyboardType="decimal-pad" placeholder="Any" onChangeText={(t) => { setText(t); onChange(parseNumber(t)); }} />;
}

const atLeast = (max: number) => [{ value: 0, label: 'Any' }, ...Array.from({ length: max }, (_, i) => ({ value: i + 1, label: `${i + 1}+` }))];

export default function Filters() {
  const router = useRouter();
  const { list, filters: f } = useFiltered('');
  const setFilters = useStore((s) => s.setFilters);
  const resetFilters = useStore((s) => s.resetFilters);
  const settings = useSettings();
  const types = [{ value: '', label: 'Any', icon: LayoutGrid }, ...PROPERTY_TYPES.map((t) => ({ value: t.value as string, label: t.label as string, icon: TYPE_ICONS[t.value] }))];

  return (
    <Screen
      header={<Header title="Filters" left={<IconButton icon={X} label="Close" onPress={() => router.back()} />} right={<Chip label="Reset" onPress={resetFilters} />} />}
      footer={<Button variant="primary" title={`Apply Filters (${list.length})`} onPress={() => router.back()} style={{ flex: 1 }} />}>
      <ChipRow options={[{ value: '', label: 'Any' }, ...PURPOSES]} value={f.purpose as never} onChange={(purpose) => setFilters({ purpose })} />

      <Section title="Property type">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {types.map(({ value, label, icon: Icon }) => (
            <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: f.type === value }} onPress={() => setFilters({ type: value })} style={[styles.tile, f.type === value && { borderColor: colors.text }]}>
              <Icon size={22} color={colors.text} />
              <Text style={[type.muted, { color: colors.text }]} numberOfLines={1}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </Section>

      <Section title="Price">
        <View style={styles.pair}>
          <AmountField key={`min-${settings.currency}`} label="Minimum" placeholder="Any" currency={settings.currency} value={f.minPrice == null ? '' : String(f.minPrice)} onChange={(v) => setFilters({ minPrice: parseNumber(v) })} />
          <AmountField key={`max-${settings.currency}`} label="Maximum" placeholder="Any" currency={settings.currency} value={f.maxPrice == null ? '' : String(f.maxPrice)} onChange={(v) => setFilters({ maxPrice: parseNumber(v) })} />
        </View>
      </Section>
      <Section title={`Area (${unitLabel(settings.areaUnit)})`}>
        <View style={styles.pair}>
          <NumberField label="Minimum" value={f.minArea} onChange={(minArea) => setFilters({ minArea })} />
          <NumberField label="Maximum" value={f.maxArea} onChange={(maxArea) => setFilters({ maxArea })} />
        </View>
      </Section>
      <Section title="Location">
        <View style={styles.pair}>
          <Field label="Country" value={f.country} onChangeText={(country) => setFilters({ country })} placeholder="Any" />
          <Field label="City" value={f.city} onChangeText={(city) => setFilters({ city })} placeholder="Any" />
        </View>
        <AreaPicker label="Area" placeholder="Any" value={f.area} city={f.city || settings.city} onChange={(area) => setFilters({ area })} />
      </Section>
      <Section title="Bedrooms"><ChipRow scroll options={atLeast(5)} value={f.beds} onChange={(beds) => setFilters({ beds })} /></Section>
      <Section title="Bathrooms"><ChipRow scroll options={atLeast(5)} value={f.baths} onChange={(baths) => setFilters({ baths })} /></Section>
      <Section title="Floors"><ChipRow scroll options={atLeast(4)} value={f.floors} onChange={(floors) => setFilters({ floors })} /></Section>

      <View style={styles.pair}>
        <Select label="Condition" value={f.condition} options={CONDITIONS} onChange={(condition) => setFilters({ condition })} />
        <Select label="Listing source" value={f.platform} options={SOURCES} onChange={(platform) => setFilters({ platform })} />
      </View>
      <Select label="Tracking status" value={f.status} options={[...TRACKING_STATUSES, ...settings.customStatuses]} onChange={(status) => setFilters({ status })} />

      <Section title="Amenities">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {AMENITIES.map((a) => (
            <Chip key={a.id} label={a.name} icon={amenityIcon(a.id)} selected={f.amenityIds.includes(a.id)} onPress={() => setFilters({ amenityIds: f.amenityIds.includes(a.id) ? f.amenityIds.filter((x) => x !== a.id) : [...f.amenityIds, a.id] })} />
          ))}
        </View>
      </Section>
      <Section title="Personal rating"><ChipRow scroll options={atLeast(5)} value={f.rating} onChange={(rating) => setFilters({ rating })} /></Section>
      <Section title="Date added">
        <ChipRow scroll options={[{ value: 0, label: 'Any time' }, { value: 7, label: 'Past week' }, { value: 30, label: 'Past month' }, { value: 90, label: 'Past 3 months' }]} value={f.addedWithinDays} onChange={(addedWithinDays) => setFilters({ addedWithinDays })} />
      </Section>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label="Has map location" selected={f.hasLocation} onPress={() => setFilters({ hasLocation: !f.hasLocation })} />
        <Chip label="Has photos" selected={f.hasPhotos} onPress={() => setFilters({ hasPhotos: !f.hasPhotos })} />
        <Chip label="Show archived" selected={f.showArchived} onPress={() => setFilters({ showArchived: !f.showArchived })} />
      </View>
      <Section title="Sort by">
        <View style={{ borderRadius: radius.md }}>
          <ChipRow options={SORTS} value={f.sort} onChange={(sort) => setFilters({ sort })} />
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: space.md },
  tile: { width: '31.5%', alignItems: 'center', gap: 6, paddingVertical: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg2 },
});
