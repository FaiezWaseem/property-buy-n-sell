import { useState } from 'react';
import { Text, View } from 'react-native';
import { AMOUNT_UNITS, fromUnitText, toUnitText, unitFor } from '../lib/amount';
import { formatMoney, parseNumber } from '../lib/format';
import { space, type } from '../theme';
import { Chip, Field } from './ui';

type Props = {
  label: string; value: string; onChange: (full: string) => void; currency: string;
  error?: string; placeholder?: string; onBlur?: () => void;
};

const same = (a: string, b: string) => parseNumber(a) === parseNumber(b) && !a.trim() === !b.trim();

/**
 * A money input. `value` is always the full figure; for PKR it can be typed in Lac, Cr or Arab.
 * Give it `key={currency}` so a currency change starts it afresh.
 */
export function AmountField({ label, value, onChange, currency, error, placeholder = '0', onBlur }: Props) {
  const units = currency === 'PKR';
  const initial = () => {
    const unit = units ? unitFor(parseNumber(value) ?? 0) : '';
    return { unit, text: toUnitText(value, unit), seen: value };
  };
  const [state, setState] = useState(initial);

  // A value changed from outside (reset, restored draft) replaces what was typed.
  if (value !== state.seen) {
    setState(same(fromUnitText(state.text, state.unit), value) ? { ...state, seen: value } : initial());
  }

  const update = (text: string, unit: string) => {
    setState({ ...state, text, unit });
    onChange(fromUnitText(text, unit));
  };
  const amount = parseNumber(value);

  return (
    <View style={{ flex: 1, gap: space.sm }}>
      <View style={{ flexDirection: 'row' }}>
        <Field label={label} value={state.text} onChangeText={(text) => update(text, state.unit)} onBlur={onBlur} error={error} placeholder={placeholder} keyboardType="decimal-pad" />
      </View>
      {units ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
          {AMOUNT_UNITS.map((u) => <Chip key={u.label} label={u.label} selected={state.unit === u.value} onPress={() => update(state.text, u.value)} />)}
        </View>
      ) : null}
      {units && amount != null && amount >= 100_000 ? <Text style={type.muted}>= {formatMoney(amount, currency)}</Text> : null}
    </View>
  );
}
