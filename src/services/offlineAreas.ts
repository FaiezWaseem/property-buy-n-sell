import { OfflineManager, type LngLatBounds } from '@maplibre/maplibre-react-native';
import { ONLINE_STYLE } from './maps';

export type SavedArea = { id: string; name: string; bytes: number; percentage: number };

// The tiles stop at zoom 14; MapLibre enlarges them beyond that.
const MIN_ZOOM = 10;
const MAX_ZOOM = 14;
/** Keeps one download to roughly a city, which is kind to a free tile server and to the phone. */
const MAX_SPAN_DEGREES = 0.5;

/** Downloads the streets inside `bounds` so they draw without a connection. */
export async function saveArea(bounds: LngLatBounds, name: string, onProgress: (percentage: number) => void): Promise<void> {
  const [west, south, east, north] = bounds;
  if (east - west > MAX_SPAN_DEGREES || north - south > MAX_SPAN_DEGREES) {
    throw new Error('This area is too large. Zoom in to about one city and try again.');
  }
  await new Promise<void>((resolve, reject) => {
    OfflineManager.createPack(
      { mapStyle: ONLINE_STYLE, bounds, minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM, metadata: { name } },
      (_, status) => {
        onProgress(Math.floor(status.percentage));
        if (status.state === 'complete') resolve();
      },
      (pack, error) => {
        // A failed pack would otherwise sit half-downloaded in the list.
        OfflineManager.deletePack(pack.id).catch(() => {});
        reject(new Error(error.message));
      },
    ).catch(reject);
  });
}

export async function listSavedAreas(): Promise<SavedArea[]> {
  const packs = await OfflineManager.getPacks();
  return Promise.all(
    packs.map(async (pack) => {
      const status = await pack.status();
      return {
        id: pack.id,
        name: String(pack.metadata.name ?? 'Saved area'),
        bytes: status.completedResourceSize,
        percentage: Math.floor(status.percentage),
      };
    }),
  );
}

export const deleteSavedArea = (id: string) => OfflineManager.deletePack(id);

export async function deleteAllSavedAreas() {
  for (const pack of await OfflineManager.getPacks()) await OfflineManager.deletePack(pack.id);
  await OfflineManager.clearAmbientCache();
}
