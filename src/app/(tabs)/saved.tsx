import { useRouter } from 'expo-router';
import { ArrowUpDown, Bookmark, FolderPlus, ListChecks, Scale, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PropertyCard } from '../../components/PropertyCard';
import { SearchBar } from '../../components/SearchBar';
import { Button, Chip, ChipRow, EmptyState, Field, Header, IconButton, Row, Sheet } from '../../components/ui';
import { PROPERTY_TYPES } from '../../data/constants';
import { useFiltered } from '../../hooks';
import { SORTS, emptyFilters, type SortKey } from '../../lib/filters';
import { createCollection, deleteCollection, listCollections } from '../../services/properties';
import { useSettings } from '../../services/settings';
import { useData, useStore } from '../../store';
import { colors, space } from '../../theme';

const CATEGORIES = [{ value: '', label: 'All' }, ...PROPERTY_TYPES.map((t) => ({ value: t.value as string, label: t.plural as string }))];

export default function Saved() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const settings = useSettings();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [collectionId, setCollectionId] = useState('');
  const [sort, setSort] = useState<SortKey>('recent');
  const [sheet, setSheet] = useState<'sort' | 'collection' | null>(null);
  const [name, setName] = useState('');
  const [selecting, setSelecting] = useState(false);
  const compareIds = useStore((s) => s.compareIds);
  const toggleCompare = useStore((s) => s.toggleCompare);
  const collections = useData(listCollections);

  // The Saved tab has its own controls, so the Home filters do not apply here.
  const { all, list } = useFiltered(
    query,
    (p) => (collectionId ? p.collectionIds.includes(collectionId) : p.isFavourite),
    { ...emptyFilters, type: category, sort },
  );
  const savedCount = all.filter((p) => p.isFavourite && !p.isArchived).length;

  const removeCollection = (id: string, title: string) =>
    Alert.alert(`Delete “${title}”?`, 'The properties in it are kept.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { deleteCollection(id); setCollectionId(''); } },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}>
      <Header
        title="Saved"
        subtitle={`${savedCount} saved ${savedCount === 1 ? 'property' : 'properties'}`}
        right={
          <>
            <IconButton icon={ArrowUpDown} label="Sort" onPress={() => setSheet('sort')} />
            <IconButton icon={ListChecks} label="Select to compare" active={selecting} onPress={() => setSelecting(!selecting)} />
          </>
        }
      />
      <FlatList
        data={list}
        extraData={[selecting, compareIds]}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: 180 }}
        renderItem={({ item }) => (
          <PropertyCard
            property={item}
            compact={settings.listView}
            selecting={selecting}
            selected={selecting && compareIds.includes(item.id)}
            onToggleSelect={() => toggleCompare(item.id)}
          />
        )}
        ListHeaderComponent={
          <View style={{ gap: space.md }}>
            <SearchBar value={query} onChange={setQuery} placeholder="Search saved" />
            <ChipRow scroll options={CATEGORIES} value={category} onChange={setCategory} />
            <ChipRow
              scroll
              value={collectionId}
              onChange={setCollectionId}
              options={[{ value: '', label: 'Favourites' }, ...collections.map((c) => ({ value: c.id, label: c.name }))]}
            />
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Chip label="New collection" icon={FolderPlus} onPress={() => setSheet('collection')} />
              {collectionId ? (
                <Chip label="Delete collection" icon={Trash2} onPress={() => removeCollection(collectionId, collections.find((c) => c.id === collectionId)?.name ?? '')} />
              ) : null}
            </View>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon={Bookmark}
            title={collectionId ? 'This collection is empty' : 'Nothing saved here'}
            message={collectionId ? 'Open a property and add it to this collection.' : 'Tap the heart on a property to shortlist it.'}
          />
        }
      />
      {selecting || compareIds.length >= 2 ? (
        <View style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: Math.max(insets.bottom - 8, 12) + 76 }}>
          <Button
            variant="primary"
            icon={Scale}
            title={`Compare Selected (${compareIds.length})`}
            disabled={compareIds.length < 2}
            onPress={() => { setSelecting(false); router.push('/compare'); }}
          />
        </View>
      ) : null}
      <Sheet visible={sheet === 'sort'} title="Sort by" onClose={() => setSheet(null)}>
        {SORTS.map((s) => (
          <Row key={s.value} label={s.label} selected={s.value === sort} onPress={() => { setSort(s.value); setSheet(null); }} />
        ))}
      </Sheet>
      <Sheet visible={sheet === 'collection'} title="New collection" onClose={() => setSheet(null)}>
        <Field label="Name" value={name} onChangeText={setName} autoFocus />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {['Potential Home', 'Investment Opportunities', 'Under Budget', 'Best Locations', 'Properties to Visit']
            .filter((n) => !collections.some((c) => c.name === n))
            .map((n) => <Chip key={n} label={n} onPress={() => setName(n)} />)}
        </View>
        <Button
          variant="primary"
          title="Create"
          disabled={!name.trim()}
          onPress={() => { setCollectionId(createCollection(name.trim())); setName(''); setSheet(null); }}
        />
      </Sheet>
    </View>
  );
}
