import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarDays, Camera, House, Phone, SquarePen, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import { Button, Card, Chip, ChipRow, EmptyState, Field, Header, IconButton, Row, Screen, Section } from '../../components/ui';
import { INSPECTION_ITEMS, VISIT_STATUSES } from '../../data/constants';
import { formatVisitDate } from '../../lib/format';
import { chooseMedia, mediaUri } from '../../services/media';
import { shortName, updateProperty, useProperty } from '../../services/properties';
import type { Visit } from '../../services/types';
import { addVisitFiles, deleteVisit, listChecklist, listVisitFiles, removeVisitFile, saveVisit, setChecklist, useVisits } from '../../services/visits';
import { useData } from '../../store';
import { colors, radius, space, type } from '../../theme';

const SCORES = [{ value: 1, label: 'Poor' }, { value: 2, label: 'OK' }, { value: 3, label: 'Good' }];

export default function VisitDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const visit = useVisits().find((v) => v.id === id);
  return visit ? (
    <Loaded visit={visit} />
  ) : (
    <Screen header={<Header title="Visit" back />}>
      <EmptyState icon={CalendarDays} title="Not found" message="This visit was deleted." />
    </Screen>
  );
}

function Loaded({ visit }: { visit: Visit }) {
  const router = useRouter();
  const property = useProperty(visit.propertyId);
  const name = property ? shortName(property) : 'Property';
  const files = useData(() => listVisitFiles(visit.id), [visit.id]);
  const checklist = useData(() => listChecklist(visit.id), [visit.id]);
  const [observations, setObservations] = useState(visit.observations);

  const update = (patch: Partial<Visit>) => {
    const { propertyId, scheduledAt, status, contactName, contactPhone, reminderMinutes } = { ...visit, ...patch };
    return saveVisit({ propertyId, scheduledAt, status, contactName, contactPhone, reminderMinutes, observations, ...patch }, name, visit.id);
  };
  const setStatus = async (status: string) => {
    await update({ status });
    if (status === 'Completed' && property?.status === 'Visit Scheduled') updateProperty(property.id, { status: 'Visited' });
  };
  const remove = () =>
    Alert.alert('Delete visit?', 'Its observations, photos and checklist are deleted.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { router.back(); await deleteVisit(visit); } },
    ]);

  return (
    <Screen header={<Header title="Property Visit" subtitle={formatVisitDate(visit.scheduledAt)} back right={<IconButton icon={SquarePen} label="Edit visit" onPress={() => router.push({ pathname: '/visit/edit', params: { id: visit.id } })} />} />}>
      <Card>
        <Row icon={House} label={name} detail="Open property" onPress={() => router.push({ pathname: '/property/[id]', params: { id: visit.propertyId } })} />
        {visit.contactName || visit.contactPhone ? (
          <Row icon={Phone} label={visit.contactName || visit.contactPhone} detail={visit.contactPhone} onPress={() => Linking.openURL(`tel:${visit.contactPhone.replace(/[^\d+]/g, '')}`).catch(() => {})} />
        ) : null}
      </Card>
      <Section title="Status"><ChipRow options={VISIT_STATUSES.map((s) => ({ value: s, label: s }))} value={visit.status} onChange={setStatus} /></Section>
      <Section title="Observations">
        <Field label="What did you see?" value={observations} onChangeText={setObservations} multiline onBlur={() => update({})} />
        {observations !== visit.observations ? <Button title="Save observations" onPress={() => update({})} /> : null}
      </Section>
      <Section title="Visit photos">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {files.map((f, i) => (
            <Pressable key={f.id} accessibilityLabel="Open photo" onPress={() => router.push({ pathname: '/viewer', params: { files: files.map((x) => x.file).join(','), index: String(i) } })}>
              <Image source={{ uri: mediaUri(f.file) }} style={{ width: 104, height: 92, borderRadius: radius.md }} />
              <View style={{ position: 'absolute', top: 2, right: 2 }}>
                <IconButton icon={X} label="Remove photo" size={28} glass onPress={() => removeVisitFile(f.id)} />
              </View>
            </Pressable>
          ))}
        </View>
        <Button title="Add photos" icon={Camera} onPress={() => chooseMedia((added) => addVisitFiles(visit.id, added), 'both')} />
      </Section>
      <Section title={`Inspection checklist  ${checklist.filter((c) => c.score > 0).length} of ${INSPECTION_ITEMS.length}`}>
        <Card>
          {INSPECTION_ITEMS.map((item) => {
            const score = checklist.find((c) => c.item === item)?.score ?? 0;
            return (
              <View key={item} style={{ gap: space.sm }}>
                <Text style={[type.body, { color: score ? colors.text : colors.muted }]}>{item}</Text>
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  {SCORES.map((s) => <Chip key={s.value} label={s.label} selected={score === s.value} onPress={() => setChecklist(visit.id, item, score === s.value ? 0 : s.value, '')} />)}
                </View>
              </View>
            );
          })}
        </Card>
      </Section>
      <Button title="Delete visit" icon={Trash2} variant="danger" onPress={remove} />
    </Screen>
  );
}
