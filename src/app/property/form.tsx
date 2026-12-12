import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, Check, FileText, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Alert, BackHandler, ScrollView, Text, View } from 'react-native';
import { Button, Chip, Header, IconButton, Screen } from '../../components/ui';
import { STEP_FIELDS, emptyForm, formSchema, fromForm, toForm, type FormValues } from '../../features/form/model';
import { Progress } from '../../features/form/parts';
import { BasicStep, DetailsStep, LocationStep } from '../../features/form/Steps';
import { listProperties, saveProperty, toInput } from '../../services/properties';
import { getSettings, readRaw, writeRaw } from '../../services/settings';
import { space, type } from '../../theme';

const DRAFT_KEY = 'formDraft';
const STEP_COMPONENTS = [BasicStep, LocationStep, DetailsStep];
const NEXT = ['Next: Location', 'Next: Details'];

function initialValues(id: string | undefined): { values: FormValues; resumed: boolean } {
  const blank = emptyForm(getSettings());
  if (id) {
    const property = listProperties().find((p) => p.id === id);
    return { values: property ? toForm(toInput(property)) : blank, resumed: false };
  }
  try {
    const stored = readRaw(DRAFT_KEY);
    if (stored) return { values: { ...blank, ...JSON.parse(stored) }, resumed: true };
  } catch {
    writeRaw(DRAFT_KEY, null);
  }
  return { values: blank, resumed: false };
}

export default function PropertyForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const [initial] = useState(() => initialValues(id));
  const [resumed, setResumed] = useState(initial.resumed);
  const [step, setStep] = useState(0);
  const scroll = useRef<ScrollView>(null);
  const saved = useRef(false);
  const methods = useForm<FormValues>({ resolver: zodResolver(formSchema), defaultValues: initial.values, mode: 'onBlur' });
  const { watch, trigger, getValues, reset, handleSubmit, formState } = methods;
  const { isDirty } = formState;

  // A new listing survives the app being closed: keep its draft on disk as it is typed.
  useEffect(() => {
    if (id) return;
    let timer: ReturnType<typeof setTimeout>;
    const write = () => !saved.current && writeRaw(DRAFT_KEY, JSON.stringify(getValues()));
    const subscription = watch((_, { name }) => {
      if (!name) return; // a reset, not typing: "Start over" must not leave a blank draft
      clearTimeout(timer);
      timer = setTimeout(write, 400);
    });
    return () => {
      subscription.unsubscribe();
      clearTimeout(timer);
    };
  }, [id, watch, getValues]);

  const close = () => {
    if (!id) {
      if (isDirty) writeRaw(DRAFT_KEY, JSON.stringify(getValues()));
      router.back();
    } else if (isDirty) {
      Alert.alert('Discard changes?', 'Your edits have not been saved.', [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: () => router.back() },
      ]);
    } else router.back();
  };

  const goTo = (next: number) => {
    setStep(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const back = () => (step > 0 ? goTo(step - 1) : close());

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => subscription.remove();
  });

  const next = async () => {
    if (await trigger(STEP_FIELDS[step])) goTo(step + 1);
  };

  const save = (isDraft: boolean) =>
    handleSubmit(
      (values) => {
        saved.current = true;
        const savedId = saveProperty(fromForm(values, isDraft), id);
        if (!id) writeRaw(DRAFT_KEY, null);
        if (id) router.back();
        else router.replace({ pathname: '/property/[id]', params: { id: savedId } });
      },
      (errors) => {
        const first = STEP_FIELDS.findIndex((fields) => fields.some((f) => f in errors));
        if (first >= 0) goTo(first);
        Alert.alert('Check the highlighted fields', Object.values(errors)[0]?.message as string | undefined);
      },
    )();

  const Step = STEP_COMPONENTS[step];

  return (
    <FormProvider {...methods}>
      <Screen
        scroll={false}
        header={
          <>
            <Header
              title={id ? 'Edit Listing' : 'Add Listing'}
              subtitle={id ? 'Update this property' : 'Saved only on this device'}
              left={<IconButton icon={X} label="Close" onPress={close} />}
              right={<Chip icon={FileText} label="Save Draft" onPress={() => save(true)} />}
            />
            <Progress step={step} onJump={goTo} />
          </>
        }
        footer={
          <>
            {step > 0 ? <Button title="Back" icon={ArrowLeft} onPress={back} style={{ flex: 1 }} /> : null}
            {step < 2 ? (
              <Button title={NEXT[step]} icon={ArrowRight} variant="primary" onPress={next} style={{ flex: 2 }} />
            ) : (
              <Button title="Save Property" icon={Check} variant="primary" onPress={() => save(false)} style={{ flex: 2 }} />
            )}
          </>
        }>
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
          {resumed ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Text style={[type.muted, { flex: 1 }]}>Picked up your unfinished listing.</Text>
              <Chip label="Start over" onPress={() => { writeRaw(DRAFT_KEY, null); reset(emptyForm(getSettings())); setResumed(false); goTo(0); }} />
            </View>
          ) : null}
          <Step />
        </ScrollView>
      </Screen>
    </FormProvider>
  );
}
