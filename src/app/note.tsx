import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, ImagePlus, Pin, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { Button, Chip, ChipRow, Field, Header, IconButton, Screen, Select } from '../components/ui';
import { NOTE_CATEGORIES } from '../data/constants';
import { chooseMedia, mediaUri } from '../services/media';
import { deleteNote, listNotes, saveNote } from '../services/notes';
import { shortName, useProperties } from '../services/properties';
import { colors, radius, space } from '../theme';

export default function NoteEditor() {
  const params = useLocalSearchParams<{ id?: string; propertyId?: string }>();
  const router = useRouter();
  const properties = useProperties();
  const [existing] = useState(() => listNotes().find((n) => n.id === params.id));
  const [title, setTitle] = useState(existing?.title ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const [category, setCategory] = useState(existing?.category ?? 'General');
  const [pinned, setPinned] = useState(existing?.pinned ?? false);
  const [propertyId, setPropertyId] = useState(existing?.propertyId ?? params.propertyId ?? '');
  const [files, setFiles] = useState(existing?.files ?? []);
  const empty = !title.trim() && !body.trim() && !files.length;

  const save = () => {
    saveNote({ title: title.trim(), body: body.trim(), category, pinned, propertyId: propertyId || null, files }, existing?.id);
    router.back();
  };
  const remove = () =>
    Alert.alert('Delete note?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { deleteNote(existing!.id); router.back(); } },
    ]);

  return (
    <Screen
      header={<Header title={existing ? 'Edit Note' : 'New Note'} back right={existing ? <IconButton icon={Trash2} label="Delete note" color={colors.favourite} onPress={remove} /> : undefined} />}
      footer={<Button title="Save Note" icon={Check} variant="primary" disabled={empty} onPress={save} style={{ flex: 1 }} />}>
      <Field label="Title" value={title} onChangeText={setTitle} />
      <Field label="Note" value={body} onChangeText={setBody} multiline style={{ minHeight: 160 }} />
      <ChipRow options={NOTE_CATEGORIES.map((c) => ({ value: c, label: c }))} value={category} onChange={setCategory} />
      <Select label="Linked property" placeholder="Not linked" value={propertyId} options={properties.map((p) => ({ value: p.id, label: shortName(p) }))} onChange={setPropertyId} />
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Chip icon={Pin} label={pinned ? 'Pinned' : 'Pin note'} selected={pinned} onPress={() => setPinned(!pinned)} />
        <Chip icon={ImagePlus} label="Attach photo" onPress={() => chooseMedia((added) => setFiles((f) => [...f, ...added]))} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {files.map((f, i) => (
          <Pressable key={f} accessibilityLabel="Open photo" onPress={() => router.push({ pathname: '/viewer', params: { files: files.join(','), index: String(i) } })}>
            <Image source={{ uri: mediaUri(f) }} style={{ width: 104, height: 92, borderRadius: radius.md }} />
            <View style={{ position: 'absolute', top: 2, right: 2 }}>
              <IconButton icon={X} label="Remove photo" size={28} glass onPress={() => setFiles(files.filter((x) => x !== f))} />
            </View>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
