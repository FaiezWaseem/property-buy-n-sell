import { Marker, type LngLat } from '@maplibre/maplibre-react-native';
import { useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPinView } from '../../components/MapPin';
import { OfflineMap } from '../../components/OfflineMap';
import { Button } from '../../components/ui';
import { colors, space, type } from '../../theme';

export function LocationPicker({ initial, near, onDone, onClose }: {
  initial: LngLat | null; near?: LngLat; onDone: (at: LngLat) => void; onClose: () => void;
}) {
  const [at, setAt] = useState<LngLat | null>(initial);
  const insets = useSafeAreaInsets();
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
        <View style={{ padding: space.lg }}>
          <Text style={type.heading}>Drop a pin</Text>
          <Text style={type.muted}>{at ? `${at[1].toFixed(5)}, ${at[0].toFixed(5)}` : 'Tap the map where the property is.'}</Text>
        </View>
        <OfflineMap center={initial ?? near} onPress={setAt}>
          {at ? (
            <Marker key={at.join()} lngLat={at} anchor="bottom">
              <MapPinView type="house" selected />
            </Marker>
          ) : null}
        </OfflineMap>
        <View style={{ flexDirection: 'row', gap: space.md, padding: space.lg, paddingBottom: Math.max(insets.bottom, space.md) }}>
          <Button title="Cancel" onPress={onClose} style={{ flex: 1 }} />
          <Button title="Use this pin" variant="primary" disabled={!at} onPress={() => at && onDone(at)} style={{ flex: 1 }} />
        </View>
      </View>
    </Modal>
  );
}
