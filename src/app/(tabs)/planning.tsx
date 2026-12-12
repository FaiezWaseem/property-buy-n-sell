import { useRouter } from 'expo-router';
import { CalendarDays, ChevronLeft, ChevronRight, Circle, CircleCheck, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, ChipRow, Header, IconButton, Row, Screen, Section } from '../../components/ui';
import { DECISION_STEPS } from '../../data/constants';
import { formatPrice, formatVisitDate, monthTitle } from '../../lib/format';
import { shortName, useProperties } from '../../services/properties';
import { updateSettings, useSettings } from '../../services/settings';
import type { Visit } from '../../services/types';
import { isUpcoming, useVisits } from '../../services/visits';
import { colors, space, type } from '../../theme';

const dayKey = (ms: number) => new Date(ms).toDateString();

function Calendar({ visits, selected, onSelect }: { visits: Visit[]; selected: string; onSelect: (day: string) => void }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const marked = new Set(visits.map((v) => dayKey(v.scheduledAt)));
  const year = month.getFullYear();
  const m = month.getMonth();
  const cells: (number | null)[] = [...Array(month.getDay()).fill(null), ...Array.from({ length: new Date(year, m + 1, 0).getDate() }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const shift = (by: number) => setMonth(new Date(year, m + by, 1));

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon={ChevronLeft} label="Previous month" size={34} onPress={() => shift(-1)} />
        <Text style={type.heading}>{monthTitle(year, m)}</Text>
        <IconButton icon={ChevronRight} label="Next month" size={34} onPress={() => shift(1)} />
      </View>
      <View style={styles.grid}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <Text key={i} style={[type.muted, styles.cell, { textAlign: 'center' }]}>{d}</Text>)}
        {cells.map((d, i) => {
          if (!d) return <View key={i} style={styles.cell} />;
          const key = new Date(year, m, d).toDateString();
          const isSelected = key === selected;
          return (
            <Pressable key={i} accessibilityLabel={key} accessibilityState={{ selected: isSelected }} onPress={() => onSelect(isSelected ? '' : key)} style={styles.cell}>
              <View style={[styles.day, key === new Date().toDateString() && { borderWidth: 1, borderColor: colors.muted }, isSelected && { backgroundColor: colors.primary }]}>
                <Text style={{ color: isSelected ? colors.onPrimary : colors.text }}>{d}</Text>
                {marked.has(key) ? <View style={styles.mark} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

export default function Planning() {
  const router = useRouter();
  const [tab, setTab] = useState<'shortlist' | 'schedule'>('shortlist');
  const [day, setDay] = useState('');
  const visits = useVisits();
  const properties = useProperties();
  const { decisionDone } = useSettings();
  const byId = new Map(properties.map((p) => [p.id, p]));
  const shortlist = properties.filter((p) => !p.isArchived && (p.isFavourite || p.status === 'Shortlisted'));
  const upcoming = visits.filter(isUpcoming);
  const past = visits.filter((v) => !isUpcoming(v)).reverse();

  const visitRows = (list: Visit[]) => (
    <Card>
      {list.map((v) => {
        const p = byId.get(v.propertyId);
        return (
          <Row key={v.id} icon={CalendarDays} label={formatVisitDate(v.scheduledAt)} detail={`${p ? shortName(p) : 'Property'} • ${v.status}`} onPress={() => router.push({ pathname: '/visit/[id]', params: { id: v.id } })} />
        );
      })}
    </Card>
  );

  return (
    <Screen tabbed header={<Header title="My Planning" subtitle="Visits, checklist & shortlist" right={<IconButton icon={Plus} label="Schedule a visit" onPress={() => router.push('/visit/edit')} />} />}>
      <ChipRow options={[{ value: 'shortlist', label: `My Shortlist (${shortlist.length})` }, { value: 'schedule', label: 'Schedule' }]} value={tab} onChange={setTab} />

      {tab === 'shortlist' ? (
        <>
          <Section title="Upcoming Visits" action="View All" onAction={() => setTab('schedule')}>
            {upcoming.length ? visitRows(upcoming.slice(0, 3)) : <Text style={type.muted}>No visits planned.</Text>}
          </Section>
          <Section title="Shortlist">
            {shortlist.length ? (
              <Card>
                {shortlist.map((p) => <Row key={p.id} label={shortName(p)} detail={`${formatPrice(p)} • ${p.status}`} onPress={() => router.push({ pathname: '/property/[id]', params: { id: p.id } })} />)}
              </Card>
            ) : (
              <Text style={type.muted}>Save a property to shortlist it.</Text>
            )}
          </Section>
          <Section title={`My Checklist  ${decisionDone.length} of ${DECISION_STEPS.length}`}>
            <Card>
              {DECISION_STEPS.map((step) => {
                const done = decisionDone.includes(step);
                const Icon = done ? CircleCheck : Circle;
                return (
                  <Pressable key={step} accessibilityRole="checkbox" accessibilityState={{ checked: done }} onPress={() => updateSettings({ decisionDone: done ? decisionDone.filter((s) => s !== step) : [...decisionDone, step] })} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', minHeight: 32 }}>
                    <Icon size={20} color={done ? colors.success : colors.muted} />
                    <Text style={[type.body, done && { color: colors.muted, textDecorationLine: 'line-through' }]}>{step}</Text>
                  </Pressable>
                );
              })}
            </Card>
          </Section>
        </>
      ) : (
        <>
          <Calendar visits={visits} selected={day} onSelect={setDay} />
          {day ? (
            <Section title={day} action="Show all" onAction={() => setDay('')}>
              {visits.some((v) => dayKey(v.scheduledAt) === day) ? visitRows(visits.filter((v) => dayKey(v.scheduledAt) === day)) : <Text style={type.muted}>Nothing on this day.</Text>}
            </Section>
          ) : (
            <>
              <Section title="Upcoming">{upcoming.length ? visitRows(upcoming) : <Text style={type.muted}>No visits planned.</Text>}</Section>
              <Section title="History">{past.length ? visitRows(past) : <Text style={type.muted}>No past visits.</Text>}</Section>
            </>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: 40, alignItems: 'center', justifyContent: 'center' },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  mark: { position: 'absolute', bottom: 3, width: 5, height: 5, borderRadius: 3, backgroundColor: colors.success },
});
