import type { StyleSpecification } from '@maplibre/maplibre-react-native';
import { File } from 'expo-file-system';
import { openDatabaseSync } from 'expo-sqlite';
import { ensureDirs, mapsDir } from './media';

/** OpenStreetMap streets from OpenFreeMap: free, with no account or API key. */
export const ONLINE_STYLE = 'https://tiles.openfreemap.org/styles/fiord';

export type MapPack = {
  file: string;
  format: string; // png, jpg, webp or pbf
  minZoom: number;
  maxZoom: number;
  center: [number, number] | null;
};

const fsPath = (uri: string) => decodeURI(uri.replace(/^file:\/\//, ''));

/** Reads an MBTiles header; throws when the file is not one. */
export function readMapPack(file: string): MapPack {
  const database = openDatabaseSync(file, { useNewConnection: true }, fsPath(mapsDir.uri).replace(/\/$/, ''));
  try {
    const meta = new Map(database.getAllSync<{ name: string; value: string }>('SELECT name, value FROM metadata').map((r) => [r.name, r.value]));
    database.getFirstSync('SELECT zoom_level FROM tiles LIMIT 1');
    const numbers = (key: string) => (meta.get(key) ?? '').split(',').map(Number).filter(Number.isFinite);
    const center = numbers('center');
    const bounds = numbers('bounds');
    return {
      file,
      format: (meta.get('format') ?? 'png').toLowerCase(),
      minZoom: Number(meta.get('minzoom') ?? 0),
      maxZoom: Number(meta.get('maxzoom') ?? 14),
      center:
        center.length >= 2 ? [center[0], center[1]]
        : bounds.length === 4 ? [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2]
        : null,
    };
  } finally {
    database.closeSync();
  }
}

export function activeMapPack(file: string): MapPack | null {
  if (!file || !new File(mapsDir, file).exists) return null;
  try {
    return readMapPack(file);
  } catch {
    return null;
  }
}

export function importMapPack(uri: string, name: string): MapPack {
  ensureDirs();
  const safe = name.replace(/[^A-Za-z0-9_.-]/g, '-').replace(/^\.+/, '') || 'map.mbtiles';
  if (!/\.mbtiles$/i.test(safe)) throw new Error('Choose a .mbtiles file.');
  const target = new File(mapsDir, safe);
  if (target.exists) target.delete();
  new File(uri).copy(target);
  try {
    return readMapPack(safe);
  } catch {
    target.delete();
    throw new Error('That file is not a readable MBTiles map.');
  }
}

export const listMapPacks = () => {
  ensureDirs();
  return mapsDir.list().filter((f): f is File => f instanceof File && /\.mbtiles$/i.test(f.name));
};

/** Reference grid drawn locally, used under the pins when no map pack is installed. */
function grid([lng, lat]: [number, number]) {
  const features = [];
  const step = 0.005;
  const half = 60;
  const x0 = Math.round(lng / step) * step;
  const y0 = Math.round(lat / step) * step;
  for (let i = -half; i <= half; i++) {
    const major = i % 4 === 0;
    for (const coordinates of [
      [[x0 + i * step, y0 - half * step], [x0 + i * step, y0 + half * step]],
      [[x0 - half * step, y0 + i * step], [x0 + half * step, y0 + i * step]],
    ]) {
      features.push({ type: 'Feature' as const, properties: { major }, geometry: { type: 'LineString' as const, coordinates } });
    }
  }
  return { type: 'FeatureCollection' as const, features };
}

/** Built entirely from local data: no glyph, sprite or tile URL points at the network. */
export function mapStyle(pack: MapPack | null, center: [number, number]): StyleSpecification {
  const background = { id: 'background', type: 'background' as const, paint: { 'background-color': '#17221f' } };
  if (!pack) {
    return {
      version: 8,
      sources: { grid: { type: 'geojson', data: grid(center) } },
      layers: [
        background,
        { id: 'grid', type: 'line', source: 'grid', paint: { 'line-color': '#2b3b37', 'line-width': ['case', ['get', 'major'], 2.5, 1] } },
      ],
    };
  }
  const url = `mbtiles://${fsPath(mapsDir.uri).replace(/\/$/, '')}/${pack.file}`;
  if (pack.format !== 'pbf') {
    return {
      version: 8,
      sources: { pack: { type: 'raster', url, tileSize: 256, minzoom: pack.minZoom, maxzoom: pack.maxZoom } },
      layers: [background, { id: 'pack', type: 'raster', source: 'pack', paint: { 'raster-brightness-max': 0.7, 'raster-saturation': -0.2 } }],
    };
  }
  // Vector packs are expected to follow the OpenMapTiles layer names.
  const fill = (id: string, sourceLayer: string, color: string) => ({
    id, type: 'fill' as const, source: 'pack', 'source-layer': sourceLayer, paint: { 'fill-color': color },
  });
  return {
    version: 8,
    sources: { pack: { type: 'vector', url, minzoom: pack.minZoom, maxzoom: pack.maxZoom } },
    layers: [
      background,
      fill('landcover', 'landcover', '#1d3326'),
      fill('landuse', 'landuse', '#1c2628'),
      fill('park', 'park', '#22402a'),
      fill('water', 'water', '#0d3340'),
      { id: 'waterway', type: 'line', source: 'pack', 'source-layer': 'waterway', paint: { 'line-color': '#0d3340', 'line-width': 1.5 } },
      { id: 'roads', type: 'line', source: 'pack', 'source-layer': 'transportation', paint: { 'line-color': '#55606a', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.5, 16, 5] } },
      fill('building', 'building', '#343d46'),
    ],
  };
}
