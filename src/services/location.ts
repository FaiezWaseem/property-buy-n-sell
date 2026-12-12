import * as Location from 'expo-location';
import { Alert } from 'react-native';

/** GPS works without a network; a first fix outdoors can take a while. */
export async function currentPosition(): Promise<{ lat: number; lng: number } | null> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Location is off', 'Allow location access in system Settings, or enter the coordinates by hand.');
      return null;
    }
    const fix = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    return { lat: fix.coords.latitude, lng: fix.coords.longitude };
  } catch {
    Alert.alert('No position yet', 'The device could not get a GPS fix. Try again with a clear view of the sky.');
    return null;
  }
}
