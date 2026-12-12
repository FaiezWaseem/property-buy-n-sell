import { Marker, type CameraRef, type MapRef } from '@maplibre/maplibre-react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowRight, Download, Layers, LocateFixed, MapPin, Minus, Plus } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPinView } from '../../components/MapPin';
import { OfflineMap, useMapSource } from '../../components/OfflineMap';
import { Card, ChipRow, Header, IconButton } from '../../components/ui';
import { PROPERTY_TYPES } from '../../data/constants';
import { distanceKm, formatPrice } from '../../lib/format';
import { currentPosition } from '../../services/location';
import { mediaUri } from '../../services/media';
import { useNotes } from '../../services/notes';
import { saveArea } from '../../services/offlineAreas';
import { coverOf, shortName, useProperties } from '../../services/properties';
import type { PropertyFull } from '../../services/types';
import { colors, radius, space, type } from '../../theme';

const CATEGORIES = [{ value: '', label: 'All' }, ...PROPERTY_TYPES.map((t) => ({ value: t.value as string, label: t.plural as string }))];
const NEARBY_KM = 1.5;

type Pinned = PropertyFull & { at: [number, number] };

export default function MapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const camera = useRef<CameraRef>(null);
  const zoom = useRef(13.5);
  const [category, setCategory] = useState('');
  const [selectedId, setSelectedId] = useState<string | undefined>(focus);
  const [me, setMe] = useState<[number, number] | null>(null);
  const { pack, online } = useMapSource();
  const map = useRef<MapRef>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const notes = useNotes();
  const all = useProperties();

  const pins: Pinned[] = all
    .filter((p) => !p.isArchived && p.location.lat != null && p.location.lng != null && (!category || p.type === category))
    .map((p) => ({ ...p, at: [p.location.lng!, p.location.lat!] }));
  const selected = pins.find((p) => p.id === selectedId) ?? pins[0];
  const unmapped = all.filter((p) => !p.isArchived && p.location.lat == null).length;

  const flyTo = (center: [number, number]) => camera.current?.easeTo({ center, zoom: zoom.current, duration: 500 });
  const zoomBy = (delta: number) => {
    zoom.current = Math.min(19, Math.max(3, zoom.current + delta));
    camera.current?.zoomTo(zoom.current, { duration: 250 });
  };

  const download = async () => {
    const bounds = await map.current?.getBounds();
    if (!bounds) return;
    setProgress(0);
    try {
      await saveArea(bounds, `${selected?.location.city || 'Map'} area`, setProgress);
      Alert.alert('Area saved', 'These streets now show without a connection. Manage saved areas in Settings.');
    } catch (e) {
      Alert.alert('Could not save this area', e instanceof Error ? e.message : String(e));
    } finally {
      setProgress(null);
    }
  };

  useEffect(() => {
    const target = pins.find((p) => p.id === focus);
    if (!target) return;
    setSelectedId(focus);
    flyTo(target.at);
    // Only react to a new "View on map" request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);

  const nearby = selected
    ? notes.filter((n) => {
        const owner = pins.find((p) => p.id === n.propertyId);
        return owner && distanceKm(selected.location as never, owner.location as never) <= NEARBY_KM;
      })
    : [];
  const cover = selected && coverOf(selected);
  const bottom = Math.max(insets.bottom - 8, 12) + 72;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <Header
        title="Explore Area"
        subtitle={`${selected?.location.city || 'Your properties'} • ${pack ? 'Offline map' : online ? 'Street map' : 'Grid'}`}
        right={<IconButton icon={Layers} label="Map settings" onPress={() => router.push('/settings')} />}
      />
      <View style={{ paddingHorizontal: space.lg, paddingBottom: space.sm }}>
        <ChipRow scroll options={CATEGORIES} value={category} onChange={setCategory} />
      </View>
      <View style={{ flex: 1 }}>
        <OfflineMap cameraRef={camera} mapRef={map} center={selected?.at}>
          {pins.map((p) => (
            // The key includes the selected state so the native marker view redraws.
            <Marker key={`${p.id}-${p.id === selected?.id}`} id={p.id} lngLat={p.at} anchor="bottom" onPress={() => { setSelectedId(p.id); flyTo(p.at); }}>
              <Pressable accessibilityLabel={shortName(p)} onPress={() => { setSelectedId(p.id); flyTo(p.at); }}>
                <MapPinView type={p.type} selected={p.id === selected?.id} />
              </Pressable>
            </Marker>
          ))}
          {me ? (
            <Marker id="me" lngLat={me}>
              <View style={styles.me} />
            </Marker>
          ) : null}
        </OfflineMap>
        <View style={styles.controls}>
          <IconButton icon={Plus} label="Zoom in" glass onPress={() => zoomBy(1)} />
          <IconButton icon={Minus} label="Zoom out" glass onPress={() => zoomBy(-1)} />
          <IconButton
            icon={LocateFixed}
            label="Current location"
            glass
            onPress={async () => {
              const fix = await currentPosition();
              if (!fix) return;
              setMe([fix.lng, fix.lat]);
              flyTo([fix.lng, fix.lat]);
            }}
          />
        </View>
        {online ? (
          <Pressable accessibilityRole="button" disabled={progress != null} onPress={download} style={styles.hint}>
            <Download size={13} color={colors.text} />
            <Text style={styles.hintText}>{progress == null ? 'Save this area for offline' : `Saving… ${progress}%`}</Text>
          </Pressable>
        ) : !pack ? (
          <Pressable onPress={() => router.push('/settings')} style={styles.hint}>
            <Text style={styles.hintText}>Grid only. Turn on the street map in Settings.</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView style={{ maxHeight: 210, flexGrow: 0, marginBottom: bottom }} contentContainerStyle={{ padding: space.md, gap: space.sm }}>
        {selected ? (
          <>
            <Pressable accessibilityLabel={`Open ${shortName(selected)}`} onPress={() => router.push({ pathname: '/property/[id]', params: { id: selected.id } })} style={styles.preview}>
              <View style={styles.thumb}>{cover ? <Image source={{ uri: mediaUri(cover.file) }} style={StyleSheet.absoluteFill} /> : null}</View>
              <View style={{ flex: 1 }}>
                <Text style={type.heading} numberOfLines={1}>{shortName(selected)}</Text>
                <Text style={type.muted}>
                  {[selected.isFavourite && 'Saved', me && `${distanceKm({ lat: me[1], lng: me[0] }, selected.location as never).toFixed(1)} km`, selected.status].filter(Boolean).join(' • ')}
                </Text>
                <Text style={type.heading}>{formatPrice(selected)}</Text>
              </View>
              <ArrowRight size={20} color={colors.text} />
            </Pressable>
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={type.heading}>Nearby Notes</Text>
                <Text style={type.muted} onPress={() => router.push({ pathname: '/note', params: { propertyId: selected.id } })}>Add</Text>
              </View>
              {nearby.length ? (
                nearby.map((n) => (
                  <Pressable key={n.id} onPress={() => router.push({ pathname: '/note', params: { id: n.id } })} style={{ flexDirection: 'row', gap: space.sm }}>
                    <MapPin size={16} color={colors.muted} />
                    <Text style={[type.muted, { flex: 1, color: colors.text }]}>{n.body || n.title}</Text>
                  </Pressable>
                ))
              ) : (
                <Text style={type.muted}>No notes within {NEARBY_KM} km.</Text>
              )}
            </Card>
          </>
        ) : (
          <Card>
            <Text style={type.muted}>No pins{category ? ' in this category' : ''}. Add a map location to a property to see it here.</Text>
          </Card>
        )}
        {unmapped ? <Text style={[type.muted, { textAlign: 'center' }]}>{unmapped} without coordinates are not shown.</Text> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: { position: 'absolute', right: space.md, top: space.md, gap: space.sm },
  hintText: { color: colors.text, fontSize: 12, fontWeight: '600' },
  // Android draws the scale bar in the top corner, so the button sits below it.
  hint: { position: 'absolute', left: space.md, top: Platform.OS === 'android' ? 34 : space.md, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: 'rgba(25,30,38,0.85)' },
  me: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.accent, borderWidth: 3, borderColor: colors.text },
  preview: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  thumb: { width: 92, height: 68, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.bg2 },
});
