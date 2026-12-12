import { Crosshair, ImagePlus, MapPin, Star, X } from 'lucide-react-native';
import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';
import { TYPE_ICONS } from '../../components/MapPin';
import { AreaPicker } from '../../components/AreaPicker';
import { DateField } from '../../components/DateField';
import { Button, Card, Chip, ChipRow, Section, Select } from '../../components/ui';
import {
  AMENITIES, CONDITIONS, CONTACT_TYPES, CURRENCIES, FURNISHINGS, PROPERTY_TYPES, PURPOSES, SOURCES,
  TRACKING_STATUSES, UTILITY_IDS, purposeLabel, typeLabel,
} from '../../data/constants';
import { AREA_UNITS, convertArea } from '../../lib/area';
import { formatArea, formatNumber, formatPrice, parseNumber } from '../../lib/format';
import { useAreas } from '../../services/areas';
import { currentPosition } from '../../services/location';
import { chooseMedia, isVideoFile, mediaUri } from '../../services/media';
import { useSettings } from '../../services/settings';
import { colors, radius, space, type } from '../../theme';
import { LocationPicker } from './LocationPicker';
import type { FormValues } from './model';
import { Bind, Input, MediaGrid, MoneyInput, Pair, Toggle } from './parts';

function useMedia() {
  const { watch, getValues, setValue } = useFormContext<FormValues>();
  const media = watch('media');
  const set = (next: FormValues['media']) => setValue('media', next, { shouldDirty: true });
  return {
    media,
    add: (files: string[], screenshot = false) =>
      set([
        ...getValues('media'),
        ...files.map((file) => ({ file, isCover: false, kind: screenshot ? ('screenshot' as const) : isVideoFile(file) ? ('video' as const) : ('photo' as const) })),
      ]),
    remove: (file: string) => set(getValues('media').filter((m) => m.file !== file)),
    cover: (file: string) => set(getValues('media').map((m) => ({ ...m, isCover: m.file === file }))),
  };
}

export function BasicStep() {
  const { media, add, remove, cover } = useMedia();
  return (
    <>
      <Input name="title" label="Property title" placeholder="e.g. Corner house near the park" />
      <Section title="Property type">
        <Bind name="type">
          {(value, onChange) => (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {PROPERTY_TYPES.map((t) => <Chip key={t.value} icon={TYPE_ICONS[t.value]} label={t.label} selected={value === t.value} onPress={() => onChange(t.value)} />)}
            </View>
          )}
        </Bind>
      </Section>
      <Section title="Listing purpose">
        <Bind name="purpose">{(value, onChange) => <ChipRow options={PURPOSES} value={value as never} onChange={onChange} />}</Bind>
      </Section>
      <Pair>
        <MoneyInput name="price" label="Asking price" />
        <View style={{ width: 110, paddingTop: 22 }}>
          <Bind name="currency">{(value, onChange) => <Select label="Currency" value={value} options={CURRENCIES} clearable={false} onChange={onChange} />}</Bind>
        </View>
      </Pair>
      <Bind name="negotiable">
        {(value, onChange) => (
          <ChipRow options={[{ value: 1, label: 'Negotiable' }, { value: 0, label: 'Fixed price' }]} value={value ? 1 : 0} onChange={(v) => onChange(v === 1)} />
        )}
      </Bind>
      <Pair>
        <Input name="bedrooms" label="Bedrooms" keyboardType="number-pad" />
        <Input name="bathrooms" label="Bathrooms" keyboardType="decimal-pad" />
      </Pair>
      <Pair>
        <Input name="floors" label="Floors" keyboardType="number-pad" />
        <Input name="yearBuilt" label="Year built" keyboardType="number-pad" />
      </Pair>
      <Section title="Photos & videos">
        <Text style={type.muted}>Tap a photo to make it the cover.</Text>
        <MediaGrid items={media.filter((m) => m.kind !== 'screenshot')} onAdd={() => chooseMedia(add)} onAddVideo={() => chooseMedia(add, 'videos')} onRemove={remove} onCover={cover} addLabel="Add photos" />
      </Section>
    </>
  );
}

export function LocationStep() {
  const { watch, setValue } = useFormContext<FormValues>();
  const { media, add, remove } = useMedia();
  const [picking, setPicking] = useState(false);
  const [locating, setLocating] = useState(false);
  const lat = parseNumber(watch('lat'));
  const lng = parseNumber(watch('lng'));
  const at: [number, number] | null = lat != null && lng != null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lng, lat] : null;
  const city = watch('city');
  const areaName = watch('area');
  const area = useAreas(city).find((a) => a.name === areaName);
  const areaCentre: [number, number] | undefined = area?.lat != null && area.lng != null ? [area.lng, area.lat] : undefined;

  const setPin = (la: string, ln: string, exact: boolean) => {
    setValue('lat', la, { shouldDirty: true, shouldValidate: true });
    setValue('lng', ln, { shouldDirty: true, shouldValidate: true });
    setValue('isExact', exact, { shouldDirty: true });
  };

  return (
    <>
      <Pair><Input name="country" label="Country" /><Input name="state" label="Province / State" /></Pair>
      <Pair><Input name="city" label="City" /></Pair>
      <Bind name="area">{(value, onChange) => <AreaPicker label="Area / Neighbourhood" value={value} city={city} onChange={onChange} />}</Bind>
      <Pair><Input name="society" label="Society / Project" /><Input name="block" label="Block / Sector" /></Pair>
      <Pair><Input name="houseNo" label="House / Plot no." /><Input name="street" label="Street address" /></Pair>
      <Pair><Input name="landmark" label="Nearby landmark" /><Input name="postalCode" label="Postal code" /></Pair>

      <Section title="Map location (optional)">
        <Pair>
          <Input name="lat" label="Latitude" keyboardType="numbers-and-punctuation" />
          <Input name="lng" label="Longitude" keyboardType="numbers-and-punctuation" />
        </Pair>
        {!at && areaCentre ? (
          <Button title="Pin approximately at this area" icon={MapPin} onPress={() => setPin(areaCentre[1].toFixed(6), areaCentre[0].toFixed(6), false)} />
        ) : null}
        <Button title={at ? 'Move pin on map' : 'Set pin on map'} icon={MapPin} onPress={() => setPicking(true)} />
        <Button
          title={locating ? 'Getting position…' : 'Use current location'}
          icon={Crosshair}
          disabled={locating}
          onPress={async () => {
            setLocating(true);
            const fix = await currentPosition();
            setLocating(false);
            if (fix) setPin(fix.lat.toFixed(6), fix.lng.toFixed(6), true);
          }}
        />
        {at ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            <Bind name="isExact">
              {(value, onChange) => <ChipRow options={[{ value: 1, label: 'Exact' }, { value: 0, label: 'Approximate' }]} value={value ? 1 : 0} onChange={(v) => onChange(v === 1)} />}
            </Bind>
            <Chip icon={X} label="Remove pin" onPress={() => setPin('', '', false)} />
          </View>
        ) : null}
        {picking ? (
          <LocationPicker
            initial={at}
            near={areaCentre}
            onClose={() => setPicking(false)}
            onDone={([ln, la]) => { setPin(la.toFixed(6), ln.toFixed(6), false); setPicking(false); }}
          />
        ) : null}
      </Section>

      <Section title="Listing source">
        <Bind name="platform">
          {(value, onChange) => (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {SOURCES.map((s) => <Chip key={s} label={s} selected={value === s} onPress={() => onChange(value === s ? '' : s)} />)}
            </View>
          )}
        </Bind>
        <Input name="url" label="Original listing URL" keyboardType="url" autoCapitalize="none" autoCorrect={false} />
        <Bind name="discoveredAt">{(value, onChange) => <DateField label="Date discovered" value={value} onChange={onChange} />}</Bind>
        <Input name="sourceNotes" label="Source notes" multiline />
        <Text style={type.muted}>Screenshots of the original listing</Text>
        <MediaGrid items={media.filter((m) => m.kind === 'screenshot')} onAdd={() => chooseMedia((f) => add(f, true))} onRemove={remove} addLabel="Add screenshot" />
      </Section>

      <Section title="Seller / Agent">
        <Pair>
          <Input name="contactName" label="Name" />
          <View style={{ flex: 1, paddingTop: 22 }}>
            <Bind name="contactType">{(value, onChange) => <Select label="Role" placeholder="Not set" value={value} options={CONTACT_TYPES} onChange={onChange} />}</Bind>
          </View>
        </Pair>
        <Pair>
          <Input name="contactPhone" label="Contact number" keyboardType="phone-pad" />
          <Input name="contactWhatsapp" label="WhatsApp number" keyboardType="phone-pad" />
        </Pair>
        <Input name="agency" label="Agency name" />
        <Input name="contactNotes" label="Contact notes" multiline />
      </Section>
    </>
  );
}

export function DetailsStep() {
  const { watch } = useFormContext<FormValues>();
  const settings = useSettings();
  const v = watch();
  const area = parseNumber(v.coveredArea) ?? parseNumber(v.plotArea);
  const cover = v.media.find((m) => m.isCover) ?? v.media.find((m) => m.kind === 'photo');
  const amenities = (utility: boolean) => (
    <Bind name="amenityIds">
      {(value, onChange) => (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {AMENITIES.filter((a) => UTILITY_IDS.includes(a.id) === utility).map((a) => (
            <Toggle key={a.id} label={a.name} checked={value.includes(a.id)} onPress={() => onChange(value.includes(a.id) ? value.filter((x) => x !== a.id) : [...value, a.id])} />
          ))}
        </View>
      )}
    </Bind>
  );

  return (
    <>
      <Pair>
        <Input name="plotArea" label="Plot area" keyboardType="decimal-pad" />
        <Input name="coveredArea" label="Covered area" keyboardType="decimal-pad" />
      </Pair>
      <Bind name="areaUnit">{(value, onChange) => <ChipRow scroll options={AREA_UNITS} value={value as never} onChange={onChange} />}</Bind>
      {area != null && v.areaUnit !== 'sqft' ? (
        <Text style={type.muted}>= {formatNumber(convertArea(area, v.areaUnit, 'sqft', settings.marlaSqft))} Sqft (1 Marla = {settings.marlaSqft} sqft)</Text>
      ) : null}
      <Pair>
        <Bind name="condition">{(value, onChange) => <Select label="Condition" placeholder="Not set" value={value} options={CONDITIONS} onChange={onChange} />}</Bind>
        <Bind name="furnishing">{(value, onChange) => <Select label="Furnishing" placeholder="Not set" value={value} options={FURNISHINGS} onChange={onChange} />}</Bind>
      </Pair>
      <Section title="Features & Amenities">{amenities(false)}</Section>
      <Section title="Utilities">{amenities(true)}</Section>
      <View style={{ gap: space.xs }}>
        <Input name="description" label="Description" multiline maxLength={1000} />
        <Text style={[type.muted, { textAlign: 'right' }]}>{v.description.length} / 1000</Text>
      </View>
      <Input name="personalNotes" label="Personal notes" multiline />
      <Pair><Input name="advantages" label="Advantages" multiline /><Input name="disadvantages" label="Disadvantages" multiline /></Pair>
      <Pair>
        <MoneyInput name="renovationCost" label="Est. renovation cost" />
        <MoneyInput name="otherCosts" label="Other purchase costs" />
      </Pair>
      <Section title="My rating">
        <Bind name="rating">
          {(value, onChange) => (
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable key={n} accessibilityLabel={`Rate ${n}`} hitSlop={6} onPress={() => onChange(value === n ? 0 : n)}>
                  <Star size={30} color={n <= value ? '#FFC94D' : colors.border} fill={n <= value ? '#FFC94D' : 'transparent'} />
                </Pressable>
              ))}
            </View>
          )}
        </Bind>
      </Section>
      <Bind name="status">{(value, onChange) => <Select label="Tracking status" value={value} clearable={false} options={[...TRACKING_STATUSES, ...settings.customStatuses]} onChange={onChange} />}</Bind>

      <Section title="Review">
        <Card>
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <View style={{ width: 92, height: 72, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: colors.bg2, alignItems: 'center', justifyContent: 'center' }}>
              {cover ? <Image source={{ uri: mediaUri(cover.file) }} style={{ width: 92, height: 72 }} /> : <ImagePlus size={22} color={colors.muted} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={type.muted}>{typeLabel(v.type)} • {purposeLabel(v.purpose)}</Text>
              <Text style={type.heading}>{formatPrice({ price: parseNumber(v.price), currency: v.currency, purpose: v.purpose })}</Text>
              <Text style={type.muted} numberOfLines={2}>{[v.houseNo, v.street, v.area, v.city].filter(Boolean).join(', ') || 'No address'}</Text>
            </View>
          </View>
          <Text style={type.muted}>
            {[v.bedrooms && `${v.bedrooms} Bed`, v.bathrooms && `${v.bathrooms} Bath`, formatArea(area, v.areaUnit), v.platform,
              `${v.media.length} file${v.media.length === 1 ? '' : 's'}`, v.lat && v.lng ? 'Pinned on map' : 'No map pin']
              .filter(Boolean)
              .join(' • ')}
          </Text>
        </Card>
      </Section>
    </>
  );
}
