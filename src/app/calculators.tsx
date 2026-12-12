import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { AmountField } from '../components/AmountField';
import { Card, ChipRow, Field, Header, Screen, Section } from '../components/ui';
import { AREA_UNITS, convertArea } from '../lib/area';
import { primaryArea } from '../lib/filters';
import { monthlyPayment, purchaseCost, rentalYield } from '../lib/finance';
import { formatMoney, formatNumber, parseNumber } from '../lib/format';
import { listProperties, shortName } from '../services/properties';
import { getSettings, updateSettings, useSettings } from '../services/settings';
import { space, type } from '../theme';

function Result({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
      <Text style={type.muted}>{label}</Text>
      <Text style={type.heading}>{value}</Text>
    </View>
  );
}

const Pair = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', gap: space.md }}>{children}</View>;

export default function Calculators() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const settings = useSettings();
  const [property] = useState(() => (id ? listProperties().find((p) => p.id === id) : undefined));
  const currency = property?.currency ?? settings.currency;
  const sale = property?.purpose !== 'rent';

  const [price, setPrice] = useState(String((sale && property?.price) || ''));
  const [size, setSize] = useState(String((property && primaryArea(property)) ?? ''));
  const [unit, setUnit] = useState(property?.areaUnit ?? getSettings().areaUnit);
  const [renovation, setRenovation] = useState(String(property?.renovationCost ?? ''));
  const [other, setOther] = useState(String(property?.otherCosts ?? ''));
  const [transfer, setTransfer] = useState(String(settings.transferPct));
  const [commission, setCommission] = useState(String(settings.commissionPct));
  const [rent, setRent] = useState(String((!sale && property?.price) || ''));
  const [expenses, setExpenses] = useState('');
  const [down, setDown] = useState('20');
  const [rate, setRate] = useState('6.5');
  const [years, setYears] = useState('30');

  const n = (s: string) => parseNumber(s) ?? 0;
  const money = (v: number) => formatMoney(v, currency);
  const cost = purchaseCost({ price: n(price), transferPct: n(transfer), commissionPct: n(commission), renovation: n(renovation), other: n(other) });
  const yields = rentalYield(cost.total, n(rent), n(expenses));
  const principal = Math.max(0, n(price) * (1 - n(down) / 100));
  const payment = monthlyPayment(principal, n(rate), n(years));
  const months = Math.round(n(years) * 12);
  const num = { keyboardType: 'decimal-pad' as const };

  const saveRate = (set: (s: string) => void, key: 'transferPct' | 'commissionPct') => (text: string) => {
    set(text);
    const value = parseNumber(text);
    if (value != null) updateSettings({ [key]: value });
  };

  return (
    <Screen header={<Header title="Calculators" subtitle={property ? shortName(property) : `Amounts in ${currency}`} back />}>
      <AmountField label="Property price" currency={currency} value={price} onChange={setPrice} />

      <Section title="Area & price per unit">
        <Card>
          <Field label="Area" value={size} onChangeText={setSize} {...num} />
          <ChipRow scroll options={AREA_UNITS} value={unit as never} onChange={setUnit} />
          {n(size) > 0 ? (
            <>
              {AREA_UNITS.map((u) => <Result key={u.value} label={u.label} value={formatNumber(convertArea(n(size), unit, u.value, settings.marlaSqft), u.value === 'acre' || u.value === 'kanal' ? 4 : 2)} />)}
              {n(price) > 0 ? <Result label={`Price per ${AREA_UNITS.find((u) => u.value === unit)?.label}`} value={money(n(price) / n(size))} /> : null}
            </>
          ) : null}
        </Card>
      </Section>

      <Section title="Total purchase cost">
        <Card>
          <Pair>
            <Field label="Transfer & registration %" value={transfer} onChangeText={saveRate(setTransfer, 'transferPct')} {...num} />
            <Field label="Agent commission %" value={commission} onChangeText={saveRate(setCommission, 'commissionPct')} {...num} />
          </Pair>
          <Pair>
            <AmountField label="Renovation" currency={currency} value={renovation} onChange={setRenovation} />
            <AmountField label="Other costs" currency={currency} value={other} onChange={setOther} />
          </Pair>
          <Result label="Transfer & registration" value={money(cost.transfer)} />
          <Result label="Commission" value={money(cost.commission)} />
          <Result label="Total" value={money(cost.total)} />
        </Card>
      </Section>

      <Section title="Rental yield">
        <Card>
          <Pair>
            <AmountField label="Monthly rent" currency={currency} value={rent} onChange={setRent} />
            <AmountField label="Yearly expenses" currency={currency} value={expenses} onChange={setExpenses} />
          </Pair>
          <Result label="Gross yield on total cost" value={`${yields.gross.toFixed(2)}%`} />
          <Result label="Net yield" value={`${yields.net.toFixed(2)}%`} />
        </Card>
      </Section>

      <Section title="Mortgage / instalments">
        <Card>
          <Pair>
            <Field label="Down payment %" value={down} onChangeText={setDown} {...num} />
            <Field label="Rate % / year" value={rate} onChangeText={setRate} {...num} />
            <Field label="Years" value={years} onChangeText={setYears} {...num} />
          </Pair>
          <Result label="Loan amount" value={money(principal)} />
          <Result label="Monthly payment" value={money(payment)} />
          <Result label="Total interest" value={money(Math.max(0, payment * months - principal))} />
        </Card>
      </Section>
      <Text style={type.muted}>These are your own assumptions, not quotes. Check real rates and fees locally.</Text>
    </Screen>
  );
}
