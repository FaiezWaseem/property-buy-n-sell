import { Directory, File, Paths } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';
import { newId } from './id';

export const mediaDir = new Directory(Paths.document, 'media');
export const mapsDir = new Directory(Paths.document, 'maps');

export function ensureDirs() {
  for (const dir of [mediaDir, mapsDir]) if (!dir.exists) dir.create({ intermediates: true });
}

/** The database stores bare file names: the app container path changes between installs. */
export const mediaUri = (file: string) => new File(mediaDir, file).uri;

export const isVideoFile = (file: string) => /\.(mp4|mov|m4v|webm|3gp)$/i.test(file);

export function importFile(uri: string, fallbackExt = 'jpg'): string {
  ensureDirs();
  const ext = /\.([a-z0-9]{2,5})$/i.exec(uri.split('?')[0])?.[1]?.toLowerCase() ?? fallbackExt;
  const name = `${newId()}.${ext}`;
  new File(uri).copy(new File(mediaDir, name));
  return name;
}

export type PickSource = 'library' | 'camera';

/** Returns stored file names, or an empty list when the user cancels or denies access. */
export async function pickMedia(source: PickSource, kind: 'images' | 'videos' | 'both' = 'images'): Promise<string[]> {
  const mediaTypes: ImagePicker.MediaType[] = kind === 'both' ? ['images', 'videos'] : [kind];
  try {
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Camera access is off', 'Allow camera access in system Settings to take photos.');
        return [];
      }
    }
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes,
      quality: 0.8,
      // iOS: the default "passthrough" reads videos from the photo library itself and asks for access
      // to all of it. A 1080p H.264 copy needs no permission, is smaller to back up and plays on Android.
      videoExportPreset: ImagePicker.VideoExportPreset.H264_1920x1080,
    };
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync({ ...options, allowsMultipleSelection: true });
    if (result.canceled) return [];
    return result.assets.map((a) => importFile(a.uri, a.type === 'video' ? 'mp4' : 'jpg'));
  } catch (error) {
    Alert.alert('Could not add media', error instanceof Error ? error.message : String(error));
    return [];
  }
}

export function chooseMedia(onPicked: (files: string[]) => void, kind: 'images' | 'videos' | 'both' = 'images') {
  const run = async (source: PickSource) => {
    const files = await pickMedia(source, kind);
    if (files.length) onPicked(files);
  };
  // Android's camera records video only when asked for videos alone, so listings ask for each kind separately.
  const title = kind === 'videos' ? 'Add video' : kind === 'images' ? 'Add photos' : 'Add media';
  Alert.alert(title, undefined, [
    { text: 'Choose from library', onPress: () => run('library') },
    { text: kind === 'videos' ? 'Record video' : 'Take photo', onPress: () => run('camera') },
    { text: 'Cancel', style: 'cancel' },
  ]);
}

export async function pickDocument(): Promise<{ uri: string; name: string } | null> {
  const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
  return result.canceled ? null : result.assets[0];
}

export function directorySize(dir: Directory): number {
  if (!dir.exists) return 0;
  return dir.list().reduce((sum, item) => sum + (item instanceof File ? (item.size ?? 0) : directorySize(item)), 0);
}
