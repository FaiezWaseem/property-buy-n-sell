import { StyleSheet } from 'react-native';

export const colors = {
  bg: '#191E26',
  bg2: '#222831',
  card: '#292F39',
  text: '#FFFFFF',
  muted: '#A1A6B0',
  border: '#414751',
  primary: '#FFFFFF',
  onPrimary: '#171B22',
  success: '#34C759',
  accent: '#8B7CF6',
  favourite: '#FF4567',
  glass: 'rgba(41,47,57,0.55)',
};

export const radius = { sm: 12, md: 16, lg: 24, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export const type = StyleSheet.create({
  title: { color: colors.text, fontSize: 24, fontWeight: '700' },
  heading: { color: colors.text, fontSize: 17, fontWeight: '700' },
  body: { color: colors.text, fontSize: 15, lineHeight: 21 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  price: { color: colors.text, fontSize: 28, fontWeight: '800' },
});
