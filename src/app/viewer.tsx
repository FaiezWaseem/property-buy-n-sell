import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { X } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '../components/ui';
import { isVideoFile, mediaUri } from '../services/media';
import { type } from '../theme';

function VideoPage({ uri, active }: { uri: string; active: boolean }) {
  const player = useVideoPlayer(uri);
  if (!active) player.pause();
  return <VideoView player={player} style={{ flex: 1 }} contentFit="contain" />;
}

export default function Viewer() {
  const { files = '', index = '0' } = useLocalSearchParams<{ files: string; index: string }>();
  const list = files.split(',').filter(Boolean);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [current, setCurrent] = useState(Number(index) || 0);

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <FlatList
        horizontal
        pagingEnabled
        data={list}
        keyExtractor={(f, i) => `${i}-${f}`}
        initialScrollIndex={Math.min(current, Math.max(list.length - 1, 0))}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onMomentumScrollEnd={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))}
        showsHorizontalScrollIndicator={false}
        extraData={current}
        renderItem={({ item, index: i }) => (
          <View style={{ width, height }}>
            {isVideoFile(item) ? (
              <VideoPage uri={mediaUri(item)} active={i === current} />
            ) : (
              <ScrollView maximumZoomScale={4} minimumZoomScale={1} centerContent contentContainerStyle={{ width, height }}>
                <Image source={{ uri: mediaUri(item) }} style={{ width, height }} contentFit="contain" />
              </ScrollView>
            )}
          </View>
        )}
      />
      <View style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <IconButton icon={X} label="Close" glass onPress={() => router.back()} />
        <Text style={type.body}>{current + 1} / {list.length}</Text>
      </View>
    </View>
  );
}
