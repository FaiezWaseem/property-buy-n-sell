import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Scale, X } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Chip, EmptyState, Header, Screen } from '../components/ui';
import { AMENITIES, purposeLabel, typeLabel } from '../data/constants';
import { unitLabel } from '../lib/area';
import { areaIn } from '../lib/filters';
import { purchaseCost } from '../lib/finance';
import { formatMoney, formatNumber, formatPrice } from '../lib/format';
import { mediaUri } from '../services/media';
import { coverOf, shortName, useProperties } from '../services/properties';
import { useSettings } from '../services/settings';
import type { PropertyFull } from '../services/types';
import { useStore } from '../store';
import { colors, radius, space, type } from '../theme';

const COLUMN = 156;

export default function Compare() {
  const router = useRouter();
  const ids = useStore((s) => s.compareIds);
  const toggle = useStore((s) => s.toggleCompare);
  const all = useProperties();
  const settings = useSettings();
  const list = ids.map((id) => all.find((p) => p.id === id)).filter((p): p is PropertyFull => !!p);
  const unit = settings.areaUnit;
  const area = (p: PropertyFull) => areaIn(p, unit, settings.marlaSqft);

  // Prices only rank against each other within one currency and one listing purpose.
  const comparable = new Set(list.map((p) => `${p.currency}/${p.purpose === 'rent'}`)).size === 1;
  const best = (values: (number | null)[], pick: (...n: number[]) => number) => {
    const known = values.filter((v): v is number => v != null && v > 0);
    return known.length > 1 ? pick(...known) : null;
  };
  const lowestPrice = comparable ? best(list.map((p) => p.price), Math.min) : null;
  const largest = best(list.map(area), Math.max);
  const topRating = best(list.map((p) => p.rating), Math.max);

  const total = (p: PropertyFull) =>
    p.price == null || p.purpose === 'rent'
      ? null
      : purchaseCost({ price: p.price, transferPct: settings.transferPct, commissionPct: settings.commissionPct, renovation: p.renovationCost ?? 0, other: p.otherCosts ?? 0 }).total;
  const money = (value: number | null, p: PropertyFull) => (value == null ? '—' : formatMoney(value, p.currency));

  const rows: [string, (p: PropertyFull) => string, ((p: PropertyFull) => boolean)?][] = [
    ['Asking price', (p) => formatPrice(p), (p) => p.price === lowestPrice],
    [`Price per ${unitLabel(unit)}`, (p) => money(p.price != null && area(p) ? p.price / area(p)! : null, p)],
    [`Size (${unitLabel(unit)})`, (p) => (area(p) == null ? '—' : formatNumber(area(p)!, 1)), (p) => area(p) === largest],
    ['Type', (p) => `${typeLabel(p.type)}, ${purposeLabel(p.purpose).toLowerCase()}`],
    ['Bedrooms', (p) => String(p.bedrooms ?? '—')],
    ['Bathrooms', (p) => String(p.bathrooms ?? '—')],
    ['Condition', (p) => p.condition || '—'],
    ['Location', (p) => [p.location.area, p.location.city].filter(Boolean).join(', ') || '—'],
    ['Amenities', (p) => AMENITIES.filter((a) => p.amenityIds.includes(a.id)).map((a) => a.name).join(', ') || '—'],
    ['My rating', (p) => (p.rating ? '★'.repeat(p.rating) : '—'), (p) => p.rating === topRating],
    ['Renovation', (p) => money(p.renovationCost, p)],
    ['Total to acquire', (p) => money(total(p), p)],
    ['Advantages', (p) => p.advantages || '—'],
    ['Disadvantages', (p) => p.disadvantages || '—'],
  ];

  return (
    <Screen header={<Header title="Compare" subtitle={`${list.length} properties`} back />}>
      {list.length < 2 ? (
        <EmptyState icon={Scale} title="Pick two or more" message="Select properties on the Saved tab, or use “Add to comparison” on a property." />
      ) : (
        <>
          {!comparable ? <Text style={type.muted}>Lowest price is not highlighted: these mix currencies or rentals with sales.</Text> : null}
          <ScrollView horizontal>
            <View style={{ gap: space.md }}>
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                {list.map((p) => {
                  const cover = coverOf(p);
                  return (
                    <View key={p.id} style={{ width: COLUMN, gap: space.xs }}>
                      <Pressable accessibilityLabel={`Open ${shortName(p)}`} onPress={() => router.push({ pathname: '/property/[id]', params: { id: p.id } })} style={styles.image}>
                        {cover ? <Image source={{ uri: mediaUri(cover.file) }} style={StyleSheet.absoluteFill} /> : null}
                      </Pressable>
                      <Text style={type.heading} numberOfLines={1}>{shortName(p)}</Text>
                      <Chip icon={X} label="Remove" onPress={() => toggle(p.id)} />
                    </View>
                  );
                })}
              </View>
              {rows.map(([label, value, winner]) => (
                <View key={label} style={{ gap: space.xs }}>
                  <Text style={type.muted}>{label}</Text>
                  <View style={{ flexDirection: 'row', gap: space.sm }}>
                    {list.map((p) => (
                      <View key={p.id} style={[styles.cell, winner?.(p) && styles.winner]}>
                        <Text style={type.body}>{value(p)}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
          <Text style={type.muted}>Total uses {settings.transferPct}% transfer and {settings.commissionPct}% commission from Calculators, plus each property’s renovation and other costs.</Text>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  image: { height: 100, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.card },
  cell: { width: COLUMN, padding: space.sm, borderRadius: radius.sm, backgroundColor: colors.card, borderWidth: 1, borderColor: 'transparent' },
  winner: { borderColor: colors.success, backgroundColor: 'rgba(52,199,89,0.14)' },
});
