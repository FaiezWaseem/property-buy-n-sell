import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Archive, ArrowLeft, Bath, BedDouble, Calculator, CalendarDays, Copy, Ellipsis, ExternalLink, Heart, House,
  Image as ImageIcon, LandPlot, Map as MapIcon, MapPin, MessageCircle, Phone, Play, Scale, Scan, Share2, SquarePen, Star, Trash2,
} from 'lucide-react-native';
import { useState } from 'react';
import { Alert, FlatList, Linking, Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { amenityIcon } from '../../components/AmenityIcon';
import { statusColor } from '../../components/PropertyCard';
import { Button, Card, Chip, EmptyState, Glass, Header, IconButton, Row, Section, Select, Sheet } from '../../components/ui';
import { AMENITIES, TRACKING_STATUSES, purposeLabel, typeLabel } from '../../data/constants';
import { AREA_UNITS, convertArea, unitLabel } from '../../lib/area';
import { monthlyPayment } from '../../lib/finance';
import { formatArea, formatDate, formatMoney, formatNumber, formatPrice, formatVisitDate } from '../../lib/format';
import { primaryArea } from '../../lib/filters';
import { isVideoFile, mediaUri } from '../../services/media';
import { useNotes } from '../../services/notes';
import {
  addressOf, deleteProperty, duplicateProperty, listCollections, listPriceHistory, setMembership, shortName,
  toggleFavourite, updateProperty, useProperty,
} from '../../services/properties';
import { useSettings } from '../../services/settings';
import { useVisits } from '../../services/visits';
import { useData, useStore } from '../../store';
import { colors, radius, space, type } from '../../theme';

const openUrl = (url: string) => Linking.openURL(url).catch(() => Alert.alert('Could not open', url));

function Fact({ label, value }: { label: string; value: string | number | null | undefined }) {
  if (value == null || value === '') return null;
  return (
    <View style={styles.fact}>
      <Text style={type.muted}>{label}</Text>
      <Text style={[type.body, { flexShrink: 1, textAlign: 'right' }]}>{value}</Text>
    </View>
  );
}

export default function PropertyDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = useProperty(id);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const settings = useSettings();
  const [page, setPage] = useState(0);
  const [menu, setMenu] = useState(false);
  const [more, setMore] = useState(false);
  const notes = useNotes().filter((n) => n.propertyId === id);
  const visits = useVisits().filter((v) => v.propertyId === id);
  const history = useData(() => listPriceHistory(id), [id]);
  const collections = useData(listCollections);
  const compareIds = useStore((s) => s.compareIds);
  const toggleCompare = useStore((s) => s.toggleCompare);

  if (!p) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <Header title="Property" back />
        <EmptyState icon={House} title="Not found" message="This property was deleted." />
      </View>
    );
  }

  const gallery = p.media.filter((m) => m.kind !== 'screenshot');
  const screenshots = p.media.filter((m) => m.kind === 'screenshot');
  const openViewer = (files: string[], index: number) =>
    router.push({ pathname: '/viewer', params: { files: files.join(','), index: String(index) } });
  const galleryFiles = gallery.map((m) => m.file);
  const area = primaryArea(p);
  const address = addressOf(p);
  const l = p.location;
  const inCompare = compareIds.includes(p.id);
  const estimate = p.purpose === 'sale' && p.price ? monthlyPayment(p.price * 0.8, 6.5, 30) : null;
  const specs = [
    p.bedrooms != null && { icon: BedDouble, label: `${p.bedrooms} Bed` },
    p.bathrooms != null && { icon: Bath, label: `${p.bathrooms} Bath` },
    area != null && { icon: Scan, label: formatArea(area, p.areaUnit)! },
    p.plotArea != null && p.coveredArea != null && { icon: LandPlot, label: `${formatArea(p.plotArea, p.areaUnit)} plot` },
  ].filter((x) => !!x);

  const confirmDelete = () =>
    Alert.alert('Delete property?', 'Its visits and photos are deleted too. Notes are kept. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { router.back(); deleteProperty(p.id); } },
    ]);

  const act = (run: () => void) => () => { setMenu(false); run(); };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: space.xl }}>
        <View style={{ height: 340 }}>
          {gallery.length ? (
            <FlatList
              horizontal
              pagingEnabled
              data={gallery}
              keyExtractor={(m) => m.id}
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
              renderItem={({ item, index }) => (
                <Pressable accessibilityLabel={`Photo ${index + 1}`} onPress={() => openViewer(galleryFiles, index)} style={{ width, height: 340 }}>
                  {isVideoFile(item.file) ? (
                    <View style={styles.videoPage}><Play size={44} color={colors.text} /></View>
                  ) : (
                    <Image source={{ uri: mediaUri(item.file) }} style={{ width, height: 340 }} contentFit="cover" />
                  )}
                </Pressable>
              )}
            />
          ) : (
            <View style={styles.videoPage}><ImageIcon size={44} color={colors.border} /></View>
          )}
          <LinearGradient pointerEvents="none" colors={['rgba(10,13,18,0.55)', 'transparent']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 130 }} />
          <View style={[styles.topBar, { top: insets.top + 4 }]}>
            <IconButton icon={ArrowLeft} label="Back" glass onPress={() => router.back()} />
            <View style={{ flex: 1 }} />
            <IconButton icon={Heart} label={p.isFavourite ? 'Remove from saved' : 'Save'} glass color={p.isFavourite ? colors.favourite : undefined} filled={p.isFavourite} onPress={() => toggleFavourite(p)} />
            <IconButton icon={Share2} label="Share" glass onPress={() => Share.share({ message: [shortName(p), formatPrice(p), address, p.source.url].filter(Boolean).join('\n') })} />
            <IconButton icon={Ellipsis} label="More actions" glass onPress={() => setMenu(true)} />
          </View>
          <View pointerEvents="none" style={styles.bottomBar}>
            <Glass style={styles.pill}>
              <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: statusColor(p) }} />
              <Text style={styles.pillText}>{p.isDraft ? 'Draft' : purposeLabel(p.purpose)}</Text>
            </Glass>
            {gallery.length ? (
              <Glass style={styles.pill}>
                <ImageIcon size={14} color={colors.text} />
                <Text style={styles.pillText}>{page + 1}/{gallery.length}</Text>
              </Glass>
            ) : null}
          </View>
        </View>

        <View style={{ padding: space.lg, gap: space.lg }}>
          {gallery.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
              {gallery.map((m, i) => (
                <Pressable key={m.id} accessibilityLabel={`Open media ${i + 1}`} onPress={() => openViewer(galleryFiles, i)} style={[styles.thumb, i === page && { borderColor: colors.text }]}>
                  {isVideoFile(m.file) ? <Play size={20} color={colors.text} /> : <Image source={{ uri: mediaUri(m.file) }} style={StyleSheet.absoluteFill} />}
                </Pressable>
              ))}
            </ScrollView>
          ) : null}

          <View style={{ gap: space.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Text style={[type.price, { fontSize: 32, flex: 1 }]} adjustsFontSizeToFit numberOfLines={1}>{formatPrice(p)}</Text>
              {estimate ? <Text style={type.muted}>Est. {formatMoney(estimate, p.currency)}/mo</Text> : null}
              <IconButton icon={Calculator} label="Calculators" size={38} onPress={() => router.push({ pathname: '/calculators', params: { id: p.id } })} />
            </View>
            {p.price != null ? <Text style={type.muted}>{p.negotiable ? 'Negotiable' : 'Fixed price'}{estimate ? ' • estimate assumes 20% down, 6.5%, 30 years' : ''}</Text> : null}
            {p.title ? <Text style={type.heading}>{p.title}</Text> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <MapPin size={15} color={colors.muted} />
              <Text style={[type.muted, { flex: 1 }]}>{address || 'No address yet'}</Text>
            </View>
          </View>

          {specs.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {specs.map((s) => <Chip key={s.label} icon={s.icon} label={s.label} />)}
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', gap: space.md }}>
            <View style={styles.tile}>
              <House size={24} color={colors.text} />
              <View><Text style={type.muted}>Property type</Text><Text style={type.heading}>{typeLabel(p.type)}</Text></View>
            </View>
            <View style={styles.tile}>
              <CalendarDays size={24} color={colors.text} />
              <View><Text style={type.muted}>Year built</Text><Text style={type.heading}>{p.yearBuilt ?? '—'}</Text></View>
            </View>
          </View>

          {p.description ? (
            <Section title="Description" action={p.description.length > 140 ? (more ? 'Show less' : 'Read more') : undefined} onAction={() => setMore(!more)}>
              <Text style={type.body} numberOfLines={more ? undefined : 3}>{p.description}</Text>
            </Section>
          ) : null}

          {p.amenityIds.length ? (
            <Section title="Features & Amenities">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {AMENITIES.filter((a) => p.amenityIds.includes(a.id)).map((a) => <Chip key={a.id} icon={amenityIcon(a.id)} label={a.name} />)}
              </View>
            </Section>
          ) : null}

          <Section title="Tracking">
            <Select label="Status" value={p.status} clearable={false} options={[...TRACKING_STATUSES, ...settings.customStatuses]} onChange={(status) => updateProperty(p.id, { status })} />
            <Card>
              <View style={styles.fact}>
                <Text style={type.muted}>My rating</Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Pressable key={n} accessibilityLabel={`Rate ${n}`} hitSlop={6} onPress={() => updateProperty(p.id, { rating: p.rating === n ? 0 : n })}>
                      <Star size={22} color={n <= p.rating ? '#FFC94D' : colors.border} fill={n <= p.rating ? '#FFC94D' : 'transparent'} />
                    </Pressable>
                  ))}
                </View>
              </View>
              {collections.length ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                  {collections.map((c) => {
                    const member = p.collectionIds.includes(c.id);
                    return <Chip key={c.id} label={c.name} selected={member} onPress={() => setMembership(c.id, p.id, !member)} />;
                  })}
                </View>
              ) : (
                <Text style={type.muted}>Create collections on the Saved tab to group properties.</Text>
              )}
            </Card>
          </Section>

          <Section title="Details">
            <Card>
              <Fact label="Listing purpose" value={purposeLabel(p.purpose)} />
              <Fact label="Floors" value={p.floors} />
              <Fact label="Plot area" value={formatArea(p.plotArea, p.areaUnit)} />
              <Fact label="Covered area" value={formatArea(p.coveredArea, p.areaUnit)} />
              {area != null ? (
                <Fact
                  label="Also equals"
                  value={AREA_UNITS.filter((u) => u.value !== p.areaUnit && ['sqft', 'sqyd', 'sqm', 'marla'].includes(u.value))
                    .map((u) => `${formatNumber(convertArea(area, p.areaUnit, u.value, settings.marlaSqft), 1)} ${u.label}`)
                    .join(' • ')}
                />
              ) : null}
              {area && p.price ? <Fact label={`Price per ${unitLabel(p.areaUnit)}`} value={formatMoney(p.price / area, p.currency)} /> : null}
              <Fact label="Condition" value={p.condition} />
              <Fact label="Furnishing" value={p.furnishing} />
              <Fact label="Est. renovation" value={p.renovationCost == null ? null : formatMoney(p.renovationCost, p.currency)} />
              <Fact label="Advantages" value={p.advantages} />
              <Fact label="Disadvantages" value={p.disadvantages} />
              <Fact label="My notes" value={p.personalNotes} />
              <Fact label="Added" value={formatDate(p.createdAt)} />
              <Fact label="Last updated" value={formatDate(p.updatedAt)} />
            </Card>
          </Section>

          <Section title="Location">
            <Card>
              <Fact label="Country" value={l.country} />
              <Fact label="City" value={[l.city, l.state].filter(Boolean).join(', ')} />
              <Fact label="Neighbourhood" value={l.area} />
              <Fact label="Landmark" value={l.landmark} />
              {l.lat != null && l.lng != null ? (
                <>
                  <Fact label={l.isExact ? 'Exact pin' : 'Approximate pin'} value={`${l.lat.toFixed(5)}, ${l.lng.toFixed(5)}`} />
                  <Button title="View on map" icon={MapIcon} onPress={() => router.navigate({ pathname: '/map', params: { focus: p.id } })} />
                </>
              ) : (
                <Text style={type.muted}>No map location. Edit the property to add one.</Text>
              )}
            </Card>
          </Section>

          <Section title="Source">
            <Card>
              <Fact label="Platform" value={p.source.platform || 'Not recorded'} />
              <Fact label="Discovered" value={p.source.discoveredAt ? formatDate(p.source.discoveredAt) : null} />
              <Fact label="Source notes" value={p.source.notes} />
              {p.source.url ? (
                <Button title="Open original listing" icon={ExternalLink} onPress={() => openUrl(/^https?:\/\//i.test(p.source.url) ? p.source.url : `https://${p.source.url}`)} />
              ) : null}
              {screenshots.length ? (
                <ScrollView horizontal contentContainerStyle={{ gap: space.sm }}>
                  {screenshots.map((m, i) => (
                    <Pressable key={m.id} accessibilityLabel={`Screenshot ${i + 1}`} onPress={() => openViewer(screenshots.map((s) => s.file), i)} style={styles.thumb}>
                      <Image source={{ uri: mediaUri(m.file) }} style={StyleSheet.absoluteFill} />
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}
            </Card>
          </Section>

          <Section title="Owner / Agent">
            <Card>
              {Object.values(p.contact).some(Boolean) ? (
                <>
                  <Fact label="Name" value={p.contact.name} />
                  <Fact label="Role" value={p.contact.type} />
                  <Fact label="Agency" value={p.contact.agency} />
                  <Fact label="Phone" value={p.contact.phone} />
                  <Fact label="WhatsApp" value={p.contact.whatsapp} />
                  <Fact label="Notes" value={p.contact.notes} />
                  <View style={{ flexDirection: 'row', gap: space.md }}>
                    {p.contact.phone ? <Button style={{ flex: 1 }} title="Call" icon={Phone} onPress={() => openUrl(`tel:${p.contact.phone.replace(/[^\d+]/g, '')}`)} /> : null}
                    {p.contact.whatsapp ? <Button style={{ flex: 1 }} title="WhatsApp" icon={MessageCircle} onPress={() => openUrl(`https://wa.me/${p.contact.whatsapp.replace(/\D/g, '')}`)} /> : null}
                  </View>
                </>
              ) : (
                <Text style={type.muted}>No contact recorded.</Text>
              )}
            </Card>
          </Section>

          {history.length ? (
            <Section title="Price history">
              <Card>
                {history.map((h) => <Fact key={h.id} label={formatDate(h.recordedAt)} value={formatMoney(h.price, h.currency)} />)}
              </Card>
            </Section>
          ) : null}

          <Section title="Visits" action="Schedule" onAction={() => router.push({ pathname: '/visit/edit', params: { propertyId: p.id } })}>
            {visits.length ? (
              <Card>
                {visits.map((v) => (
                  <Row key={v.id} icon={CalendarDays} label={formatVisitDate(v.scheduledAt)} detail={v.status} onPress={() => router.push({ pathname: '/visit/[id]', params: { id: v.id } })} />
                ))}
              </Card>
            ) : (
              <Text style={type.muted}>No visits yet.</Text>
            )}
          </Section>

          <Section title="Notes" action="Add note" onAction={() => router.push({ pathname: '/note', params: { propertyId: p.id } })}>
            {notes.length ? (
              <Card>
                {notes.map((n) => (
                  <Row key={n.id} label={n.title || n.body || 'Untitled note'} detail={`${n.category} • ${formatDate(n.createdAt)}`} onPress={() => router.push({ pathname: '/note', params: { id: n.id } })} />
                ))}
              </Card>
            ) : (
              <Text style={type.muted}>No notes yet.</Text>
            )}
          </Section>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, space.md) }]}>
        <Button style={{ flex: 1 }} title="Add Note" icon={SquarePen} onPress={() => router.push({ pathname: '/note', params: { propertyId: p.id } })} />
        <Button style={{ flex: 1 }} variant="primary" title="Schedule Visit" icon={CalendarDays} onPress={() => router.push({ pathname: '/visit/edit', params: { propertyId: p.id } })} />
      </View>

      <Sheet visible={menu} title={shortName(p)} onClose={() => setMenu(false)}>
        <Row icon={SquarePen} label="Edit property" onPress={act(() => router.push({ pathname: '/property/form', params: { id: p.id } }))} />
        <Row icon={Copy} label="Duplicate" onPress={act(() => router.replace({ pathname: '/property/[id]', params: { id: duplicateProperty(p) } }))} />
        <Row icon={Scale} label={inCompare ? 'Remove from comparison' : 'Add to comparison'} onPress={act(() => toggleCompare(p.id))} />
        {compareIds.length >= 2 ? <Row icon={Scale} label={`Compare ${compareIds.length} properties`} onPress={act(() => router.push('/compare'))} /> : null}
        <Row icon={Archive} label={p.isArchived ? 'Restore from archive' : 'Archive'} onPress={act(() => updateProperty(p.id, { isArchived: !p.isArchived }))} />
        <Row icon={Trash2} label="Delete property" danger onPress={act(confirmDelete)} />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  videoPage: { flex: 1, height: 340, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  topBar: { position: 'absolute', left: space.lg, right: space.lg, flexDirection: 'row', gap: space.sm },
  bottomBar: { position: 'absolute', left: space.lg, right: space.lg, bottom: space.md, flexDirection: 'row', justifyContent: 'space-between' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9 },
  pillText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  thumb: {
    width: 82, height: 62, borderRadius: radius.sm, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent',
    backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center',
  },
  tile: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.border,
  },
  fact: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.lg },
  footer: { flexDirection: 'row', gap: space.md, paddingHorizontal: space.lg, paddingTop: space.md, borderTopWidth: 1, borderColor: colors.card },
});
