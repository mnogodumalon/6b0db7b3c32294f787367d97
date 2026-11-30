/**
 * Buchung bestätigen oder stornieren — 3-Schritt-Wizard.
 * Steps: 1) Vorläufige Buchung wählen → 2) Auswirkung auf Auslastung ansehen → 3) Auf fest stellen oder stornieren (Prüfen).
 * Reads: buchungen (Pick + andere Buchungen der Person). Writes: buchungen.verbindlichkeit (update, via Flow-Hook).
 * Composes: IntentWizardShell, EntitySelectStep, StepNav, SummaryStep, SuccessStep, StatusBadge.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { StatusBadge } from '@/components/blocks/StatusBadge';
import { fieldText, fieldDate, fieldNumber, fieldLookup, fieldRef, refFilter, useLiveList } from '@/lib/journey';
import { useBuchungBestaetigenFlow } from '@/lib/journey/flows/BuchungBestaetigen';
import { tx } from '@/i18n';

function dayLabel(iso: string | null): string {
  if (!iso) return '?';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}.${m}.${y}`;
}

export default function BuchungBestaetigenPage() {
  const [step, setStep] = useState(1);
  const flow = useBuchungBestaetigenFlow({
    steps: { buchungen: 1 },
    where: { buchungen: r => fieldLookup(r, 'verbindlichkeit')?.key === 'vorlaeufig' },
    items: {
      buchungen: (b, ctx) => ({
        id: b.id,
        title: `${ctx.ref('mitarbeiter') ?? tx('Ohne Person')} · ${ctx.ref('projekt') ?? tx('Ohne Projekt')}`,
        subtitle: `${dayLabel(fieldDate(b, 'von'))} – ${dayLabel(fieldDate(b, 'bis'))} · ${fieldNumber(b, 'gesamtstunden') ?? '?'} ${tx('Std.')}`,
      }),
    },
  });

  const picked = flow.targets.buchungen.record;
  const personId = picked ? fieldRef(picked, 'mitarbeiter') : null;
  const von = picked ? fieldDate(picked, 'von') : null;
  const bis = picked ? fieldDate(picked, 'bis') : null;

  const others = useLiveList(flow.port, 'buchungen', {
    intervalMs: 0,
    enabled: Boolean(personId),
    list: personId ? { filter: refFilter('mitarbeiter', personId), limit: 200 } : undefined,
  });

  const overlapping = others.records.filter(r => {
    if (picked && r.id === picked.id) return false;
    if (fieldLookup(r, 'verbindlichkeit')?.key === 'storniert') return false;
    const a = fieldDate(r, 'von');
    const b = fieldDate(r, 'bis');
    if (!a || !b || !von || !bis) return false;
    return a <= bis && b >= von;
  });
  const festHours = overlapping
    .filter(r => fieldLookup(r, 'verbindlichkeit')?.key === 'fest')
    .reduce((s, r) => s + (fieldNumber(r, 'gesamtstunden') ?? 0), 0);
  const ownHours = picked ? fieldNumber(picked, 'gesamtstunden') ?? 0 : 0;

  return (
    <IntentWizardShell
      title={tx('Buchung bestätigen oder stornieren')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{ description: tx('Eine vorläufige Buchung nach der Zusage des Kunden fest stellen oder stornieren.'), needs: [tx('Die vorläufige Buchung')] }}
    >
      <WizardStep label={tx('Buchung')} description={tx('Welche vorläufige Buchung soll entschieden werden?')}>
        <EntitySelectStep
          {...flow.picks.buchungen.select}
          {...flow.pick('buchungen')}
          searchPlaceholder={tx('Person oder Projekt suchen …')}
          emptyText={tx('Es gibt keine vorläufige Buchung.')}
        />
      </WizardStep>
      <WizardStep label={tx('Auslastung')} description={tx('So wirkt sich die Entscheidung auf die Planung aus.')} needs={['buchungen']}>
        <div className="space-y-4">
          {picked && (
            <div className="rounded-2xl border border-border bg-card p-4 space-y-2 overflow-hidden">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium min-w-0 truncate">{flow.picks.buchungen.labelOf(picked.id) ?? fieldText(picked, 'bemerkung')}</span>
                <StatusBadge statusKey={fieldLookup(picked, 'verbindlichkeit')?.key} label={fieldLookup(picked, 'verbindlichkeit')?.label} />
              </div>
              <p className="text-sm text-muted-foreground">
                {dayLabel(von)} – {dayLabel(bis)} · {ownHours} {tx('Std.')}
              </p>
            </div>
          )}
          <div className="rounded-2xl border border-border bg-card p-4 space-y-2 overflow-hidden">
            {others.loading && !others.loaded ? (
              <p className="text-sm text-muted-foreground">{tx('Auslastung wird geladen …')}</p>
            ) : (
              <>
                <p className="text-sm">
                  {tx`Im selben Zeitraum hat die Person ${overlapping.length} weitere Buchung(en), davon ${festHours} Std. fest.`}
                </p>
                <p className="text-sm text-muted-foreground">
                  {tx`Wird die Buchung fest, sind ${festHours + ownHours} Std. verbindlich gebunden. Bei Storno wird die Kapazität wieder frei.`}
                </p>
                {overlapping.length > 0 && (
                  <ul className="text-sm divide-y divide-border">
                    {overlapping.map(r => (
                      <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                        <span className="min-w-0 truncate">
                          {dayLabel(fieldDate(r, 'von'))} – {dayLabel(fieldDate(r, 'bis'))} · {fieldNumber(r, 'gesamtstunden') ?? '?'} {tx('Std.')}
                        </span>
                        <StatusBadge statusKey={fieldLookup(r, 'verbindlichkeit')?.key} label={fieldLookup(r, 'verbindlichkeit')?.label} />
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
          <StepNav onBack={() => setStep(1)} nextStepLabel={tx('Entscheiden')} />
        </div>
      </WizardStep>
      <WizardStep label={tx('Entscheiden')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            variants={flow.actions}
            whatHappensNext={tx('Nur die Verbindlichkeit der Buchung ändert sich — alles andere bleibt unverändert.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          actions={{ copy: false, print: false }}
          next={[
            { label: tx('Weitere Buchung entscheiden'), onClick: () => { flow.reset(); setStep(1); } },
            { label: tx('Buchung ändern, teilen oder umbuchen'), href: '#/intents/buchung-aendern' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
