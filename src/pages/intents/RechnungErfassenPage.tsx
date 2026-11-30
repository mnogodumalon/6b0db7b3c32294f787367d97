/**
 * Rechnung erfassen — 4-Schritt-Wizard.
 * Steps: 1) Projekt & Kunde wählen → 2) Rechnungsdaten → 3) Zahlungseingänge (optional) → 4) Prüfen & anlegen.
 * Reads: projekte, kunden. Writes: rechnungen, zahlungseingaenge (via useRechnungErfassenFlow).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, ListEntries, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { ListEntries } from '@/components/blocks/ListEntries';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText } from '@/lib/journey';
import { useRechnungErfassenFlow } from '@/lib/journey/flows/RechnungErfassen';
import { tx } from '@/i18n';

export default function RechnungErfassenPage() {
  const [step, setStep] = useState(1);
  const flow = useRechnungErfassenFlow({
    steps: {
      projekt: 1, kunde: 1,
      rechnungsnummer: 2, rechnungsdatum: 2, faelligkeitsdatum: 2, betrag: 2, waehrung: 2,
      zahlungsdatum: 3,
    },
    items: {
      projekt: (p, ctx) => ({ id: p.id, title: fieldText(p, 'bezeichnung'), subtitle: ctx.ref('kunde') }),
      kunde: k => ({ id: k.id, title: fieldText(k, 'firmenname'), subtitle: fieldText(k, 'email') }),
    },
  });

  const zahlungen = flow.lists.zahlungseingaenge;

  return (
    <IntentWizardShell
      title={tx('Rechnung erfassen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Rechnung zu einem Projekt anlegen und Zahlungseingänge direkt mit erfassen.'),
        needs: [tx('Rechnungsnummer'), tx('Betrag und Fälligkeit'), tx('Zahlungseingänge, falls vorhanden')],
      }}
    >
      <WizardStep label={tx('Projekt')} description={tx('Zu welchem Projekt gehört die Rechnung? Wähle auch den Kunden.')}>
        <div className="space-y-6">
          <EntitySelectStep {...flow.picks.projekt.select} {...flow.pick('projekt')} searchPlaceholder={tx('Projekt suchen …')} />
          <EntitySelectStep {...flow.picks.kunde.select} {...flow.pick('kunde')} searchPlaceholder={tx('Kunde suchen …')} />
          <StepNav hideBack onNext={() => flow.validateStep(1)} nextStepLabel={tx('Rechnungsdaten')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Rechnungsdaten')} description={tx('Nummer, Datum, Fälligkeit und Betrag eingeben.')} needs={['projekt']}>
        <div className="space-y-4">
          <Bound form={flow.forms.rechnungen} name="rechnungsnummer" />
          <Bound form={flow.forms.rechnungen} name="rechnungsdatum" />
          <Bound form={flow.forms.rechnungen} name="faelligkeitsdatum" />
          <Bound form={flow.forms.rechnungen} name="betrag" />
          <Bound form={flow.forms.rechnungen} name="waehrung" />
          <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Zahlungseingänge')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Zahlungen')} description={tx('Optional: bereits eingegangene Zahlungen mit Datum und Betrag erfassen.')}>
        <div className="space-y-4">
          <ListEntries list={zahlungen}>
            <Bound form={flow.forms.zahlungseingaenge} name="zahlungsdatum" />
            <Bound form={flow.forms.zahlungseingaenge} name="betrag" />
            <Bound form={flow.forms.zahlungseingaenge} name="waehrung" />
          </ListEntries>
          <StepNav
            onBack={() => setStep(2)}
            onNext={() => (zahlungen.count > 0 ? flow.validateStep(3) : true)}
            nextStepLabel={tx('Prüfen')}
          >
            <p className="text-xs text-muted-foreground">{tx('Keine Zahlung eingegangen? Dann einfach weiter.')}</p>
          </StepNav>
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Die Rechnung wird angelegt, der Status ergibt sich aus den erfassten Zahlungen.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[{ label: tx('Zum Dashboard'), href: '#/' }]}
        />
      )}
    </IntentWizardShell>
  );
}
