import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { DateField } from '../../components/DateField';
import { Button, ChipRow, Field, Header, Screen, Section, Select } from '../../components/ui';
import { VISIT_STATUSES } from '../../data/constants';
import { shortName, updateProperty, useProperties } from '../../services/properties';
import { getSettings } from '../../services/settings';
import { listVisits, saveVisit } from '../../services/visits';
import { type } from '../../theme';

const REMINDERS = [
  { value: -1, label: 'None' }, { value: 30, label: '30 min' }, { value: 60, label: '1 hour' },
  { value: 180, label: '3 hours' }, { value: 1440, label: '1 day' },
];

function tomorrowMorning() {
  const d = new Date(Date.now() + 86_400_000);
  d.setHours(10, 0, 0, 0);
  return d.getTime();
}

/** Takes the day from one timestamp and the clock time from another. */
function combine(day: number, time: number) {
  const d = new Date(day);
  const t = new Date(time);
  d.setHours(t.getHours(), t.getMinutes(), 0, 0);
  return d.getTime();
}

export default function VisitForm() {
  const params = useLocalSearchParams<{ id?: string; propertyId?: string }>();
  const router = useRouter();
  const properties = useProperties();
  const [existing] = useState(() => listVisits().find((v) => v.id === params.id));
  const linked = properties.find((p) => p.id === (existing?.propertyId ?? params.propertyId));

  const [propertyId, setPropertyId] = useState(linked?.id ?? '');
  const [at, setAt] = useState(existing?.scheduledAt ?? tomorrowMorning);
  const [status, setStatus] = useState(existing?.status ?? 'Planned');
  const [contactName, setName] = useState(existing?.contactName ?? linked?.contact.name ?? '');
  const [contactPhone, setPhone] = useState(existing?.contactPhone ?? linked?.contact.phone ?? '');
  const [reminder, setReminder] = useState(existing ? (existing.reminderMinutes ?? -1) : 60);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const property = properties.find((p) => p.id === propertyId)!;
    setBusy(true);
    const moved = existing && existing.scheduledAt !== at && status === existing.status && status !== 'Completed';
    await saveVisit(
      {
        propertyId, scheduledAt: at, status: moved ? 'Rescheduled' : status, contactName, contactPhone,
        observations: existing?.observations ?? '', reminderMinutes: reminder < 0 ? null : reminder,
      },
      shortName(property),
      existing?.id,
    );
    if (!existing && ['Newly Added', 'Interested', 'Shortlisted', 'Contacted'].includes(property.status)) {
      updateProperty(propertyId, { status: 'Visit Scheduled' });
    }
    if (reminder >= 0 && !getSettings().notifications) Alert.alert('Reminders are off', 'Turn them on in Settings to be notified.');
    router.back();
  };

  return (
    <Screen
      header={<Header title={existing ? 'Edit Visit' : 'Schedule Visit'} back />}
      footer={<Button title="Save Visit" icon={Check} variant="primary" disabled={!propertyId || busy} onPress={save} style={{ flex: 1 }} />}>
      <Select label="Property" placeholder="Choose a property" clearable={false} value={propertyId} options={properties.map((p) => ({ value: p.id, label: shortName(p) }))} onChange={setPropertyId} />
      <DateField label="Date" value={at} onChange={(day) => setAt(combine(day, at))} />
      <DateField label="Time" mode="time" value={at} onChange={(time) => setAt(combine(at, time))} />
      <Section title="Status"><ChipRow options={VISIT_STATUSES.map((s) => ({ value: s, label: s }))} value={status} onChange={setStatus} /></Section>
      <Section title="Reminder"><ChipRow options={REMINDERS} value={reminder} onChange={setReminder} /></Section>
      <Text style={type.muted}>Reminders are local notifications and need no connection.</Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field label="Contact name" value={contactName} onChangeText={setName} />
        <Field label="Contact phone" value={contactPhone} onChangeText={setPhone} keyboardType="phone-pad" />
      </View>
    </Screen>
  );
}
