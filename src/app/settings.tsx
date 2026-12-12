import { useFocusEffect, useRouter } from 'expo-router';
import { Calculator, Database, Download, FileJson, FileSpreadsheet, FlaskConical, Map as MapIcon, Trash2, Upload, X } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { Button, Card, Chip, ChipRow, Field, Header, Row, Screen, Section, Select } from '../components/ui';
import { CURRENCIES, TRACKING_STATUSES } from '../data/constants';
import { hasSampleData, removeSampleData } from '../data/seed';
import { AREA_UNITS, MARLA_SIZES } from '../lib/area';
import { formatNumber } from '../lib/format';
import { deleteAllData, exportBackup, exportCsv, exportJson, restoreBackup, storageUsage } from '../services/backup';
import { importMapPack, listMapPacks } from '../services/maps';
import { addArea, builtInCount, removeArea } from '../services/areas';
import { pickDocument } from '../services/media';
import { deleteSavedArea, listSavedAreas, type SavedArea } from '../services/offlineAreas';
import { cancelAllReminders } from '../services/notifications';
import { updateSettings, useSettings } from '../services/settings';
import { invalidate, useData } from '../store';
import { colors, space, type } from '../theme';

const size = (bytes: number) => (bytes < 1e6 ? `${formatNumber(bytes / 1e3, 0)} KB` : `${formatNumber(bytes / 1e6, 1)} MB`);

export default function SettingsScreen() {
  const router = useRouter();
  const settings = useSettings();
  const usage = useData(storageUsage);
  const packs = useData(listMapPacks);
  const samples = useData(hasSampleData);
  const [status, setStatus] = useState('');
  const [newArea, setNewArea] = useState('');
  const [busy, setBusy] = useState('');
  const [areas, setAreas] = useState<SavedArea[]>([]);
  const loadAreas = useCallback(() => { listSavedAreas().then(setAreas).catch(() => setAreas([])); }, []);
  useFocusEffect(loadAreas);

  const run = async (label: string, task: () => Promise<void>) => {
    setBusy(label);
    try {
      await task();
    } catch (e) {
      Alert.alert(`${label} failed`, e instanceof Error ? e.message : String(e));
    } finally {
      setBusy('');
    }
  };
  const confirm = (title: string, message: string, action: string, onPress: () => void) =>
    Alert.alert(title, message, [{ text: 'Cancel', style: 'cancel' }, { text: action, style: 'destructive', onPress }]);

  const restore = () =>
    run('Restore', async () => {
      const file = await pickDocument();
      if (!file) return;
      confirm('Replace all data?', `Everything on this device is replaced by “${file.name}”.`, 'Restore', () =>
        run('Restore', async () => {
          await restoreBackup(file.uri);
          Alert.alert('Restored', 'Your catalogue has been restored.');
        }),
      );
    });

  const importMap = () =>
    run('Map import', async () => {
      const file = await pickDocument();
      if (!file) return;
      const pack = importMapPack(file.uri, file.name);
      updateSettings({ offlineMap: pack.file });
    });

  const addStatus = () => {
    const name = status.trim();
    if (!name || [...TRACKING_STATUSES, ...settings.customStatuses].includes(name)) return;
    updateSettings({ customStatuses: [...settings.customStatuses, name] });
    setStatus('');
  };

  const saveArea = () => {
    if (!newArea.trim()) return;
    addArea(newArea, settings.city);
    setNewArea('');
  };

  return (
    <Screen header={<Header title="Settings" subtitle={busy ? `${busy} in progress…` : 'Stored only on this device'} back />}>
      <Section title="Preferences">
        <Field label="Your name" defaultValue={settings.name} onChangeText={(name) => updateSettings({ name })} />
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Field label="Default country" defaultValue={settings.country} onChangeText={(country) => updateSettings({ country })} />
          <Field label="Default city" defaultValue={settings.city} onChangeText={(city) => updateSettings({ city })} />
        </View>
        <Select label="Default currency" clearable={false} value={settings.currency} options={CURRENCIES} onChange={(currency) => updateSettings({ currency })} />
        <Text style={type.muted}>Preferred area unit</Text>
        <ChipRow scroll options={AREA_UNITS} value={settings.areaUnit as never} onChange={(areaUnit) => updateSettings({ areaUnit })} />
        <Text style={type.muted}>Square feet in one Marla (regional)</Text>
        <ChipRow options={MARLA_SIZES.map((v) => ({ value: v, label: String(v) }))} value={settings.marlaSqft} onChange={(marlaSqft) => updateSettings({ marlaSqft })} />
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={type.body}>Visit reminders</Text>
            <Switch
              value={settings.notifications}
              trackColor={{ true: colors.accent }}
              onValueChange={(notifications) => {
                updateSettings({ notifications });
                if (!notifications) cancelAllReminders();
              }}
            />
          </View>
          <Row icon={Calculator} label="Financial calculators" onPress={() => router.push('/calculators')} />
        </Card>
      </Section>

      <Section title="Areas">
        <Text style={type.muted}>{builtInCount} Karachi areas are built in. Add your own here, or while choosing an area for a property.</Text>
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-end' }}>
          <Field label={`New area in ${settings.city || 'your city'}`} value={newArea} onChangeText={setNewArea} onSubmitEditing={saveArea} />
          <Button title="Add" onPress={saveArea} disabled={!newArea.trim()} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {settings.customAreas.map((a) => (
            <Chip key={`${a.city}-${a.name}`} icon={X} label={a.city === settings.city ? a.name : `${a.name} (${a.city})`} onPress={() => confirm('Remove area?', `“${a.name}” leaves the list. Properties that use it keep it.`, 'Remove', () => removeArea(a))} />
          ))}
        </View>
      </Section>

      <Section title="Custom tracking statuses">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {settings.customStatuses.map((s) => (
            <Chip key={s} icon={X} label={s} onPress={() => updateSettings({ customStatuses: settings.customStatuses.filter((x) => x !== s) })} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-end' }}>
          <Field label="New status" value={status} onChangeText={setStatus} onSubmitEditing={addStatus} />
          <Button title="Add" onPress={addStatus} disabled={!status.trim()} />
        </View>
      </Section>

      <Section title="Maps">
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={type.body}>Street map (OpenFreeMap)</Text>
            <Switch value={settings.onlineMap} trackColor={{ true: colors.accent }} onValueChange={(onlineMap) => updateSettings({ onlineMap })} />
          </View>
          <Text style={type.muted}>Free OpenStreetMap streets, no account needed. It uses the internet and the tile server sees which area you view. Your property data is never sent.</Text>
          {areas.map((area) => (
            <Row
              key={area.id}
              label={area.name}
              detail={`${size(area.bytes)} • ${area.percentage}% saved • tap to delete`}
              onPress={() => confirm('Delete saved area?', 'Its streets will need a connection again.', 'Delete', () => run('Delete', async () => { await deleteSavedArea(area.id); loadAreas(); }))}
            />
          ))}
          <Text style={type.muted}>Or import an MBTiles file to use instead.</Text>
          <Row label="No map file" selected={!settings.offlineMap} onPress={() => updateSettings({ offlineMap: '' })} />
          {packs.map((pack) => (
            <Row
              key={pack.name}
              label={pack.name}
              detail={`${size(pack.size ?? 0)} • tap for options`}
              selected={settings.offlineMap === pack.name}
              onPress={() =>
                Alert.alert(pack.name, undefined, [
                  { text: 'Use this map', onPress: () => updateSettings({ offlineMap: pack.name }) },
                  { text: 'Delete', style: 'destructive', onPress: () => { pack.delete(); updateSettings({ offlineMap: '' }); invalidate(); } },
                  { text: 'Cancel', style: 'cancel' },
                ])
              }
            />
          ))}
          <Button title="Import MBTiles" icon={MapIcon} onPress={importMap} disabled={!!busy} />
        </Card>
      </Section>

      <Section title="Storage">
        <Card>
          <Row icon={Database} label={`Database ${size(usage.database)}`} detail={`Photos & videos ${size(usage.media)} • Maps ${size(usage.maps)}`} onPress={invalidate} />
        </Card>
      </Section>

      <Section title="Backup & restore">
        <Button title="Create ZIP backup" icon={Upload} disabled={!!busy} onPress={() => run('Backup', exportBackup)} />
        <Button title="Restore from backup" icon={Download} disabled={!!busy} onPress={restore} />
        <Button title="Export CSV" icon={FileSpreadsheet} disabled={!!busy} onPress={() => run('CSV export', exportCsv)} />
        <Button title="Export JSON" icon={FileJson} disabled={!!busy} onPress={() => run('JSON export', exportJson)} />
        <Text style={type.muted}>A ZIP backup holds records, photos, videos and attachments. Map packs are not included. It is not encrypted, so keep it somewhere you trust.</Text>
      </Section>

      <Section title="Data">
        {samples ? (
          <Button title="Remove sample data" icon={FlaskConical} onPress={() => confirm('Remove sample data?', 'The five example properties, their visits and notes are deleted.', 'Remove', removeSampleData)} />
        ) : null}
        <Button
          title="Delete all local data"
          icon={Trash2}
          variant="danger"
          disabled={!!busy}
          onPress={() =>
            confirm('Delete all data?', 'All properties, photos, notes, visits, map packs and settings are permanently deleted.', 'Continue', () =>
              confirm('This cannot be undone', 'Create a backup first if you may need this data again.', 'Delete everything', () => run('Delete', deleteAllData)),
            )
          }
        />
      </Section>
    </Screen>
  );
}
