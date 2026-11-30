/**
 * Abwesenheit erfassen — 4-Schritt-Wizard.
 * Steps: 1) Person wählen → 2) Art und Zeitraum (bestehende Buchungen im Zeitraum als Konflikt) → 3) Stunden pro Tag bei Teilabwesenheit → 4) Prüfen & speichern.
 * Reads: mitarbeitende (Auswahl), buchungen (nur lesend, Konfliktanzeige). Writes: abwesenheiten.
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IconAlertTriangle, IconCircleCheck } from '@tabler/icons-react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { StatusBadge } from '@/components/blocks/StatusBadge';
import { fieldText, fieldDate, fieldNumber, fieldLookup, refFilter, useLiveList } from '@/lib/journey';
import { useAbwesenheitErfassenFlow } from '@/lib/journey/flows/AbwesenheitErfassen';
import { tx } from '@/i18n';

function shortDate(iso: string | null): string {
  if (!iso) return '—';
  try {
    return format(parseISO(iso), 'dd.MM.yyyy');
  } catch {
    return iso;
  }
}

export default function AbwesenheitErfassenPage() {
  const [step, setStep] = useState(1);
  const flow = useAbwesenheitErfassenFlow({
    steps: { mitarbeiter: 1, art: 2, von: 2, bis: 2, bemerkung: 2, stunden_pro_tag: 3 },
    items: {
      mitarbeiter: (m, ctx) => ({
        id: m.id,
        title: `${fieldText(m, 'vorname')} ${fieldText(m, 'nachname')}`.trim(),
        subtitle: ctx.ref('team'),
      }),
    },
  });
  const form = flow.forms.abwesenheiten;

  const personId = (form.get('mitarbeiter') as string | undefined) || null;
  const von = (form.get('von') as string | undefined) || null;
  const bis = (form.get('bis') as string | undefined) || null;

  const bookings = useLiveList(flow.port, 'buchungen', {
    intervalMs: 0,
    enabled: Boolean(personId),
    list: personId ? { filter: refFilter('mitarbeiter', personId), limit: 200 } : undefined,
  });

  const conflicts =
    personId && von && bis
      ? bookings.records.filter(b => {
          const bv = fieldDate(b, 'von');
          const bb = fieldDate(b, 'bis');
          if (!bv || !bb) return false;
          if (fieldLookup(b, 'verbindlichkeit')?.key === 'storniert') return false;
          return bv <= bis && bb >= von;
        })
      : [];

  const conflictBox = personId && von && bis ? (
    conflicts.length > 0 ? (
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900 space-y-2 overflow-hidden">
        <div className="flex items-center gap-2 font-medium">
          <IconAlertTriangle size={18} className="shrink-0" />
          <span>{tx`${conflicts.length} bestehende Buchungen im Zeitraum`}</span>
        </div>
        <ul className="space-y-1 text-sm">
          {conflicts.map(b => (
            <li key={b.id} className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="font-medium">{shortDate(fieldDate(b, 'von'))} – {shortDate(fieldDate(b, 'bis'))}</span>
              <span>{tx`${fieldNumber(b, 'gesamtstunden') ?? 0} Std.`}</span>
              <StatusBadge statusKey={fieldLookup(b, 'verbindlichkeit')?.key} label={fieldLookup(b, 'verbindlichkeit')?.label} />
            </li>
          ))}
        </ul>
        <p className="text-xs">{tx('Du kannst die Abwesenheit trotzdem speichern — die Buchungen solltest du danach prüfen oder umbuchen.')}</p>
      </div>
    ) : (
      <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800 flex items-center gap-2">
        <IconCircleCheck size={18} className="shrink-0" />
        <span>{bookings.loading ? tx('Buchungen werden geprüft …') : tx('Keine Buchungen im Zeitraum — kein Konflikt.')}</span>
      </div>
    )
  ) : null;

  return (
    <IntentWizardShell
      title={tx('Abwesenheit erfassen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Urlaub, Krankheit oder Schulung einer Person eintragen.'),
        needs: [tx('Name der Person'), tx('Zeitraum der Abwesenheit')],
      }}
    >
      <WizardStep label={tx('Person')} description={tx('Wer ist abwesend?')}>
        <EntitySelectStep
          {...flow.picks.mitarbeiter.select}
          {...flow.pick('mitarbeiter')}
          searchPlaceholder={tx('Name suchen …')}
        />
      </WizardStep>

      <WizardStep label={tx('Zeitraum')} description={tx('Art und Zeitraum der Abwesenheit festlegen.')} needs={['mitarbeiter']}>
        <div className="space-y-4">
          <Bound form={form} name="art" />
          <Bound form={form} name="von" />
          <Bound form={form} name="bis" />
          <Bound form={form} name="bemerkung" rows={3} />
          {conflictBox}
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Stunden pro Tag')}
          />
        </div>
      </WizardStep>

      <WizardStep
        label={tx('Stunden')}
        description={tx('Nur bei Teilabwesenheit: wie viele Stunden pro Tag fehlt die Person?')}
        needs={['von', 'bis']}
      >
        <div className="space-y-4">
          <Bound form={form} name="stunden_pro_tag" hint={tx('Leer lassen bei ganztägiger Abwesenheit')} />
          {conflictBox}
          <StepNav
            onBack={() => setStep(2)}
            onNext={() => flow.validateStep(3)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={
              conflicts.length > 0
                ? tx`Die Abwesenheit wird gespeichert. ${conflicts.length} bestehende Buchungen liegen im Zeitraum und bleiben unverändert.`
                : tx('Die Abwesenheit wird gespeichert und ist sofort in der Planung sichtbar.')
            }
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Weitere Abwesenheit erfassen'), onClick: () => { flow.reset(); setStep(1); } },
            { label: tx('Buchung ändern oder umbuchen'), href: '#/intents/buchung-aendern' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
