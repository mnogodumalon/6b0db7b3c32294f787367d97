/**
 * Buchung ändern — 6-Schritt-Wizard: Buchung umbuchen, Zeitraum/Stunden ändern, teilen.
 * Steps: 1) Buchung wählen → 2) Zeitraum & Stunden → 3) Person zuweisen (mit Konfliktprüfung)
 *        → 4) Teilbuchung für abgetrennten Zeitraum (optional) → 5) Tagesverteilung anpassen → 6) Prüfen & speichern.
 * Reads: buchungen, mitarbeitende, tagesverteilung. Writes: buchungen (update + optional create), tagesverteilung (update).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IconAlertTriangle } from '@tabler/icons-react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { Field } from '@/components/blocks/Field';
import { Combobox } from '@/components/Combobox';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldDate, fieldLookup, fieldNumber, fieldRef, fieldText, refFilter, useLiveList } from '@/lib/journey';
import { useBuchungAendernFlow } from '@/lib/journey/flows/BuchungAendern';
import { tx } from '@/i18n';

export default function BuchungAendernPage() {
  const [step, setStep] = useState(1);
  const flow = useBuchungAendernFlow({
    steps: {
      buchungen: 1, von: 2, bis: 2, gesamtstunden: 2, mitarbeiter: 3,
      projekt: 4, verbindlichkeit: 4, tagesverteilung: 5, tag: 5, stunden: 5,
    },
    items: {
      buchungen: (b, ctx) => ({
        id: b.id,
        title: tx`${ctx.ref('mitarbeiter') ?? ''} — ${ctx.ref('projekt') ?? ''}`,
        subtitle: tx`${fieldDate(b, 'von') ?? '?'} bis ${fieldDate(b, 'bis') ?? '?'} · ${fieldNumber(b, 'gesamtstunden') ?? '?'} Std.`,
        status: fieldLookup(b, 'verbindlichkeit') ?? undefined,
      }),
      tagesverteilung: t => ({
        id: t.id,
        title: fieldDate(t, 'tag') ?? '—',
        subtitle: tx`${fieldNumber(t, 'stunden') ?? 0} Std.`,
      }),
    },
  });

  // Konfliktprüfung: andere Buchungen der gewählten Person im gewählten Zeitraum.
  const personId = (flow.forms.buchungen.get('mitarbeiter') as string | undefined) ?? '';
  const von = (flow.forms.buchungen.get('von') as string | undefined) ?? '';
  const bis = (flow.forms.buchungen.get('bis') as string | undefined) ?? '';
  const ownId = flow.targets.buchungen?.record?.id;
  const others = useLiveList(flow.port, 'buchungen', {
    intervalMs: 0,
    enabled: Boolean(personId),
    list: { filter: personId ? refFilter('mitarbeiter', personId) : undefined },
  });
  const conflicts = !personId || !von || !bis ? [] : others.records.filter(r =>
    r.id !== ownId
    && fieldLookup(r, 'verbindlichkeit')?.key !== 'storniert'
    && (fieldDate(r, 'von') ?? '9999') <= bis
    && (fieldDate(r, 'bis') ?? '0000') >= von);
  const projekte = useLiveList(flow.port, 'projekte', { intervalMs: 0 });
  const conflictText =tx('Die Person ist im Zeitraum bereits gebucht. Es entsteht ein Konflikt.');

  const missing = (
    <StepNav onBack={() => setStep(1)} nextDisabled>
      {tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}
    </StepNav>
  );

  return (
    <IntentWizardShell
      title={tx('Buchung ändern')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Zeitraum, Stunden oder Person einer Buchung ändern oder die Buchung teilen.'),
        needs: [tx('Die betroffene Buchung'), tx('Neuer Zeitraum oder neue Person')],
      }}
    >
      <WizardStep label={tx('Buchung')} description={tx('Welche Buchung soll sich ändern?')}>
        <EntitySelectStep
          {...flow.picks.buchungen.select}
          {...flow.pick('buchungen')}
          create={false}
          searchPlaceholder={tx('Buchung suchen …')}
        />
      </WizardStep>

      <WizardStep label={tx('Zeitraum & Stunden')} description={tx('Neuen Zeitraum und die Gesamtstunden eintragen.')} needs={['von']}>
        <div className="space-y-4">
          <Bound form={flow.forms.buchungen} name="von" />
          <Bound form={flow.forms.buchungen} name="bis" />
          <Bound form={flow.forms.buchungen} name="gesamtstunden" />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Person')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Person')} description={tx('Wer übernimmt die Buchung?')} needs={['von']}>
        <div className="space-y-4">
          <EntitySelectStep
            {...flow.picks.mitarbeiter.select}
            {...flow.pick('mitarbeiter')}
            avatar="initials"
            searchPlaceholder={tx('Name suchen …')}
          />
          {conflicts.length > 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-100 p-3 text-sm text-amber-800">
              <IconAlertTriangle size={18} className="mt-0.5 shrink-0" />
              <div className="min-w-0">
                <p className="font-medium">{conflictText}</p>
                <ul className="mt-1 space-y-0.5">
                  {conflicts.slice(0, 3).map(c => (
                    <li key={c.id} className="truncate">
                      {tx`${fieldDate(c, 'von') ?? '?'} bis ${fieldDate(c, 'bis') ?? '?'} · ${fieldNumber(c, 'gesamtstunden') ?? '?'} Std.`}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
          <StepNav
            onBack={() => setStep(2)}
            onNext={() => (conflicts.length > 0 ? conflictText : flow.validateStep(3))}
            nextStepLabel={tx('Teilbuchung')}
          />
        </div>
      </WizardStep>

      <WizardStep
        label={tx('Teilbuchung')}
        description={tx('Nur wenn du teilst: den abgetrennten Zeitraum als neue Buchung anlegen. Sonst weiter.')}
        needs={['von']}
      >
        <div className="space-y-4">
          <EntitySelectStep
            {...flow.picks.buchungen2_mitarbeiter.select}
            selectedId={(flow.forms.buchungen2.get('mitarbeiter') as string | undefined) || null}
            onSelect={id => flow.forms.buchungen2.set('mitarbeiter', id, flow.picks.buchungen2_mitarbeiter.labelOf(id))}
            create={false}
            avatar="initials"
            searchPlaceholder={tx('Person für die Teilbuchung suchen …')}
          />
          <Field form={flow.forms.buchungen2} name="projekt">
            <Combobox
              {...flow.forms.buchungen2.record('projekt')}
              items={projekte.records.map(p => ({ id: p.id, label: fieldText(p, 'bezeichnung') }))}
              placeholder={tx('Projekt wählen')}
              searchPlaceholder={tx('Projekt suchen …')}
            />
          </Field>
          <Bound form={flow.forms.buchungen2} name="von" />
          <Bound form={flow.forms.buchungen2} name="bis" />
          <Bound form={flow.forms.buchungen2} name="gesamtstunden" />
          <Bound form={flow.forms.buchungen2} name="verbindlichkeit" />
          <StepNav
            onBack={() => setStep(3)}
            onNext={() => flow.validateStep(4)}
            nextStepLabel={tx('Tagesverteilung')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Tagesverteilung')} description={tx('Einen Tag wählen und seine Stunden anpassen — oder weiter.')} needs={['von']}>
        <div className="space-y-4">
          <EntitySelectStep
            {...flow.picks.tagesverteilung.select}
            {...flow.pick('tagesverteilung')}
            create={false}
            avatar="none"
            searchPlaceholder={tx('Tag suchen …')}
          />
          <Bound form={flow.forms.tagesverteilung} name="tag" />
          <Bound form={flow.forms.tagesverteilung} name="stunden" />
          <StepNav
            onBack={() => setStep(4)}
            onNext={() => flow.validateStep(5)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Die Buchung und, falls angegeben, die Teilbuchung und die Tagesverteilung werden gespeichert.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Weitere Buchung ändern'), onClick: () => { flow.reset(); setStep(1); } },
            { label: tx('Buchung bestätigen oder stornieren'), href: '#/intents/buchung-bestaetigen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          whatHappensNext={tx('Die geänderte Belegung gilt sofort in der Planung.')}
        />
      )}
    </IntentWizardShell>
  );
}
