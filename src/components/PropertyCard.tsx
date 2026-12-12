import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ArrowRight, Bath, BedDouble, Check, Heart, Image as ImageIcon, MapPin, Scan } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { purposeLabel } from '../data/constants';
import { formatArea, formatPrice } from '../lib/format';
import { primaryArea } from '../lib/filters';
import { mediaUri } from '../services/media';
import { addressOf, coverOf, shortName, toggleFavourite } from '../services/properties';
import type { PropertyFull } from '../services/types';
import { colors, radius, space, type } from '../theme';
import { Glass, IconButton } from './ui';

export const statusColor = (p: PropertyFull) =>
  p.purpose === 'rent' ? colors.accent : p.purpose === 'sold' ? colors.muted : colors.success;

export function Specs({ p }: { p: PropertyFull }) {
  const items = [
    p.bedrooms != null && { icon: BedDouble, label: `${p.bedrooms} Bd` },
    p.bathrooms != null && { icon: Bath, label: `${p.bathrooms} Ba` },
    primaryArea(p) != null && { icon: Scan, label: formatArea(primaryArea(p), p.areaUnit)! },
  ].filter((x) => !!x);
  return (
    <View style={styles.specs}>
      {items.map(({ icon: Icon, label }) => (
        <Glass key={label} style={styles.spec}>
          <Icon size={14} color={colors.text} />
          <Text style={styles.specText}>{label}</Text>
        </Glass>
      ))}
    </View>
  );
}

function Cover({ p }: { p: PropertyFull }) {
  const cover = coverOf(p);
  return cover ? (
    <Image source={{ uri: mediaUri(cover.file) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} recyclingKey={cover.file} />
  ) : (
    <View style={[StyleSheet.absoluteFill, styles.placeholder]}><ImageIcon size={34} color={colors.border} /></View>
  );
}

type Props = { property: PropertyFull; compact?: boolean; selecting?: boolean; selected?: boolean; onToggleSelect?: () => void };

export const PropertyCard = memo(function PropertyCard({ property: p, compact, selecting, selected, onToggleSelect }: Props) {
  const router = useRouter();
  const open = () => (selecting ? onToggleSelect?.() : router.push({ pathname: '/property/[id]', params: { id: p.id } }));
  const label = `${shortName(p)}, ${formatPrice(p)}`;
  const heart = (
    <IconButton
      icon={selecting ? Check : Heart}
      label={selecting ? 'Select for comparison' : p.isFavourite ? 'Remove from saved' : 'Save'}
      glass
      active={selecting && selected}
      color={!selecting && p.isFavourite ? colors.favourite : undefined}
      filled={!selecting && p.isFavourite}
      onPress={selecting ? onToggleSelect : () => toggleFavourite(p)}
      size={40}
    />
  );

  if (compact) {
    return (
      <Pressable accessibilityLabel={label} onPress={open} style={[styles.compact, selected && { borderColor: colors.accent }]}>
        <View style={styles.thumb}><Cover p={p} /></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={type.heading} numberOfLines={1}>{formatPrice(p)}</Text>
          <Text style={type.muted} numberOfLines={1}>{addressOf(p) || shortName(p)}</Text>
          <Text style={type.muted} numberOfLines={1}>
            {[p.bedrooms != null && `${p.bedrooms} Bd`, p.bathrooms != null && `${p.bathrooms} Ba`, formatArea(primaryArea(p), p.areaUnit)]
              .filter(Boolean)
              .join(' • ')}
          </Text>
        </View>
        {heart}
      </Pressable>
    );
  }

  return (
    <Pressable accessibilityLabel={label} onPress={open} style={[styles.card, selected && { borderColor: colors.accent, borderWidth: 2 }]}>
      <Cover p={p} />
      <LinearGradient colors={['transparent', 'rgba(16,20,26,0.35)', 'rgba(16,20,26,0.94)']} locations={[0.35, 0.6, 1]} style={StyleSheet.absoluteFill} />
      <View style={styles.top}>
        <Glass style={styles.badge}>
          <View style={[styles.dot, { backgroundColor: statusColor(p) }]} />
          <Text style={styles.specText}>{p.isDraft ? 'Draft' : purposeLabel(p.purpose)}</Text>
        </Glass>
        {heart}
      </View>
      <View style={{ padding: space.md, gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={type.price} numberOfLines={1}>{formatPrice(p)}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <MapPin size={13} color={colors.text} />
              <Text style={[styles.specText, { flexShrink: 1 }]} numberOfLines={1}>{addressOf(p) || shortName(p)}</Text>
            </View>
          </View>
          <IconButton icon={ArrowRight} label="Open details" glass onPress={open} size={40} />
        </View>
        <Specs p={p} />
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    height: 268, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.card,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', justifyContent: 'space-between',
  },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: space.md },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  specs: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  spec: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7 },
  specText: { color: colors.text, fontSize: 12, fontWeight: '500' },
  placeholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  compact: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm,
    backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border,
  },
  thumb: { width: 86, height: 76, borderRadius: radius.md, overflow: 'hidden' },
});
