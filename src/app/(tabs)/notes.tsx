import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pin, Plus, SquarePen } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SearchBar } from '../../components/SearchBar';
import { Card, ChipRow, EmptyState, Header, IconButton, Screen } from '../../components/ui';
import { NOTE_CATEGORIES } from '../../data/constants';
import { formatDate, formatTime } from '../../lib/format';
import { mediaUri } from '../../services/media';
import { useNotes } from '../../services/notes';
import { shortName, useProperties } from '../../services/properties';
import { colors, radius, space, type } from '../../theme';

export default function Notes() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const notes = useNotes();
  const byId = new Map(useProperties().map((p) => [p.id, p]));
  const nameOf = (id: string | null) => (id && byId.get(id) ? shortName(byId.get(id)!) : '');
  const q = query.trim().toLowerCase();
  const list = notes.filter((n) => (!category || n.category === category) && `${n.title} ${n.body} ${nameOf(n.propertyId)}`.toLowerCase().includes(q));

  return (
    <Screen tabbed header={<Header title="Notes" subtitle={`${notes.length} on this device`} right={<IconButton icon={Plus} label="New note" onPress={() => router.push('/note')} />} />}>
      <SearchBar value={query} onChange={setQuery} placeholder="Search notes" />
      <ChipRow scroll options={[{ value: '', label: 'All' }, ...NOTE_CATEGORIES.map((c) => ({ value: c, label: c }))]} value={category} onChange={setCategory} />
      {list.map((n) => (
        <Pressable key={n.id} onPress={() => router.push({ pathname: '/note', params: { id: n.id } })}>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Text style={[type.heading, { flex: 1 }]} numberOfLines={1}>{n.title || nameOf(n.propertyId) || 'Note'}</Text>
              {n.pinned ? <Pin size={16} color={colors.accent} fill={colors.accent} /> : null}
            </View>
            {n.body ? <Text style={type.body} numberOfLines={4}>{n.body}</Text> : null}
            {n.files.length ? (
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                {n.files.slice(0, 4).map((f) => <Image key={f} source={{ uri: mediaUri(f) }} style={{ width: 62, height: 52, borderRadius: radius.sm }} />)}
              </View>
            ) : null}
            <Text style={type.muted}>{[n.category, nameOf(n.propertyId), `${formatDate(n.createdAt)} ${formatTime(n.createdAt)}`].filter(Boolean).join(' • ')}</Text>
          </Card>
        </Pressable>
      ))}
      {!list.length ? <EmptyState icon={SquarePen} title={notes.length ? 'No matches' : 'No notes yet'} message="Record pros, cons, negotiation details and observations." action="New note" onAction={() => router.push('/note')} /> : null}
    </Screen>
  );
}
