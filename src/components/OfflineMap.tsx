import { Camera, Map, type CameraRef, type LngLat, type MapRef } from '@maplibre/maplibre-react-native';
import { useMemo, useState, type ReactNode, type Ref } from 'react';
import { activeMapPack, mapStyle, ONLINE_STYLE } from '../services/maps';
import { useSettings } from '../services/settings';

export const FALLBACK_CENTER: LngLat = [67.0305, 24.8138]; // Karachi

/** What the map is drawing: an imported file, free online streets, or the built-in grid. */
export function useMapSource() {
  const { offlineMap, onlineMap } = useSettings();
  const pack = useMemo(() => activeMapPack(offlineMap), [offlineMap]);
  return { pack, online: !pack && onlineMap };
}

type Props = {
  center?: LngLat; zoom?: number; cameraRef?: Ref<CameraRef>; mapRef?: Ref<MapRef>;
  onPress?: (at: LngLat) => void; children?: ReactNode;
};

export function OfflineMap({ center, zoom = 13.5, cameraRef, mapRef, onPress, children }: Props) {
  const { pack, online } = useMapSource();
  const [failed, setFailed] = useState(false);
  const start = center ?? pack?.center ?? FALLBACK_CENTER;
  const streets = online && !failed;
  // Rebuilding the style reloads the map, so only the source (not camera moves) may change it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const style = useMemo(() => (streets ? ONLINE_STYLE : mapStyle(pack, start)), [pack?.file, streets]);

  return (
    <Map
      ref={mapRef}
      style={{ flex: 1 }}
      mapStyle={style}
      logo={false}
      // OpenStreetMap data requires the credit to stay visible.
      attribution={streets}
      attributionPosition={{ bottom: 8, right: 8 }}
      compass={false}
      touchPitch={false}
      scaleBar
      scaleBarPosition={{ bottom: 12, left: 12 }}
      // Offline with nothing cached: fall back to the grid so the pins still have a background.
      onDidFailLoadingMap={streets ? () => setFailed(true) : undefined}
      onPress={onPress ? (e) => onPress(e.nativeEvent.lngLat) : undefined}>
      <Camera ref={cameraRef} initialViewState={{ center: start, zoom }} />
      {children}
    </Map>
  );
}
