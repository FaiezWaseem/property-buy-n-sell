import { ChevronDown, MapPin, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { sameArea, searchAreas } from '../lib/areas';
import { addArea, useAreas } from '../services/areas';
import { colors, type } from '../theme';
import { Field, Row, Sheet, styles } from './ui';

export function AreaPicker({ label, value, city, onChange, placeholder = 'Choose or add an area' }: {
  label: string; value: string; city: string; onChange: (name: string) => void; placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const areas = useAreas(city);
  const matches = searchAreas(areas, query);
  const canAdd = !!query.trim() && !areas.some((a) => sameArea(a.name, query));

  const choose = (name: string) => {
    onChange(name);
    setOpen(false);
    setQuery('');
  };

  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value || placeholder}`} onPress={() => setOpen(true)} style={styles.select}>
        <MapPin size={18} color={colors.text} />
        <View style={{ flex: 1 }}>
          <Text style={[type.muted, { fontSize: 11 }]}>{label}</Text>
          <Text style={{ color: value ? colors.text : colors.muted, fontSize: 15 }} numberOfLines={1}>{value || placeholder}</Text>
        </View>
        <ChevronDown size={16} color={colors.muted} />
      </Pressable>
      <Sheet
        visible={open}
        tall
        title={label}
        onClose={() => { setOpen(false); setQuery(''); }}
        header={
          <View style={{ flexDirection: 'row' }}>
            <Field label="Search or type a new area" value={query} onChangeText={setQuery} autoCorrect={false} />
          </View>
        }>
        {value ? <Row label="Clear area" onPress={() => choose('')} /> : null}
        {matches.map((a) => <Row key={`${a.city}-${a.name}`} label={a.name} selected={a.name === value} onPress={() => choose(a.name)} />)}
        {canAdd ? <Row icon={Plus} label={`Add “${query.trim()}” as a new area`} onPress={() => choose(addArea(query, city))} /> : null}
      </Sheet>
    </View>
  );
}
