/**
 * Planstand festhalten — 3-Schritt-Wizard mit Prüfen.
 * Steps: 1) Stichtag und Bezeichnung → 2) Person, Projekt und Zeitraum → 3) Plan-Stunden und Plan-Betrag (mehrere Planstände sammeln) → 4) Prüfen & festhalten.
 * Reads: mitarbeitende, projekte, buchungen (feste Buchungen der Person im Projekt, über flow.port). Writes: planstaende (mehrere pro Lauf).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, AvailabilityRangePicker, ListEntries, StepNav, SummaryStep, SuccessStep.
 */
import { useEffect, useState } from 'react';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { IconCalendarStats, IconClock, IconCoin } from '@tabler/icons-react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { AvailabilityRangePicker } from '@/components/blocks/AvailabilityRangePicker';
import { ListEntries } from '@/components/blocks/ListEntries';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import {
  combineFilters, refFilter, fieldText, fieldNumber, fieldDate, fieldLookup,
  type JourneyRecord,
} from '@/lib/journey';
import { usePlanstandFesthaltenFlow } from '@/lib/journey/flows/PlanstandFesthalten';
import type { PlanstandFesthaltenForms } from '@/lib/journey/flows/PlanstandFesthalten';
import { tx } from '@/i18n';

const nf = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });

/** Anteil der Buchung (in Kalendertagen), der in den Zeitraum fällt. */
function overlapShare(b: JourneyRecord, from: string, to: string): number {
  const bv = fieldDate(b, 'von');
  const bb = fieldDate(b, 'bis');
  if (!bv || !bb) return 0;
  const bStart = parseISO(bv);
  const bEnd = parseISO(bb);
  const total = differenceInCalendarDays(bEnd, bStart) + 1;
  if (total <= 0) return 0;
  const s = parseISO(from) > bStart ? parseISO(from) : bStart;
  const e = parseISO(to) < bEnd ? parseISO(to) : bEnd;
  const days = differenceInCalendarDays(e, s) + 1;
  return days > 0 ? days / total : 0;
}

export default function PlanstandFesthaltenPage() {
  const [step, setStep] = useState(1);
  const [buchungen, setBuchungen] = useState<JourneyRecord[]>([]);
  const [projekt, setProjekt] = useState<JourneyRecord | null>(null);

  // Rechenregel: feste Buchungsstunden der Person im Projekt und Zeitraum (anteilig nach Tagen),
  // Betrag = Plan-Stunden × zum Stichtag gültiger Projektstundensatz.
  const calc = (forms: PlanstandFesthaltenForms) => {
    const f = forms.planstaende;
    const von = f.get('zeitraum_von') as string | undefined;
    const bis = f.get('zeitraum_bis') as string | undefined;
    const stichtag = f.get('stichtag') as string | undefined;
    if (!f.get('mitarbeiter') || !f.get('projekt') || !von || !bis) return { stunden: null, betrag: null, satz: null as number | null };
    const stunden = buchungen
      .filter(b => fieldLookup(b, 'verbindlichkeit')?.key === 'fest')
      .reduce((sum, b) => sum + (fieldNumber(b, 'gesamtstunden') ?? 0) * overlapShare(b, von, bis), 0);
    const gueltigAb = projekt ? fieldDate(projekt, 'satz_gueltig_ab') : null;
    const satzRaw = projekt ? fieldNumber(projekt, 'stundensatz') : null;
    const satz = satzRaw != null && (!gueltigAb || !stichtag || gueltigAb <= stichtag) ? satzRaw : null;
    const rounded = Math.round(stunden * 100) / 100;
    return { stunden: rounded, betrag: satz != null ? Math.round(rounded * satz * 100) / 100 : null, satz };
  };

  const flow = usePlanstandFesthaltenFlow({
    steps: { stichtag: 1, bezeichnung: 1, mitarbeiter: 2, projekt: 2, zeitraum_von: 2, zeitraum_bis: 2 },
    items: {
      mitarbeiter: m => ({
        id: m.id,
        title: `${fieldText(m, 'vorname')} ${fieldText(m, 'nachname')}`.trim(),
      }),
      projekt: p => ({
        id: p.id,
        title: fieldText(p, 'bezeichnung'),
        subtitle: fieldText(p, 'waehrung'),
      }),
    },
    messages: {
      mitarbeiter: tx('Bitte eine Person wählen.'),
      projekt: tx('Bitte ein Projekt wählen.'),
      zeitraum_von: tx('Bitte den Zeitraum wählen.'),
      zeitraum_bis: tx('Bitte den Zeitraum wählen.'),
    },
    compute: {
      plan_stunden: forms => calc(forms).stunden,
      plan_betrag: forms => calc(forms).betrag,
    },
  });

  const f = flow.forms.planstaende;
  const mid = f.get('mitarbeiter') as string | undefined;
  const pid = f.get('projekt') as string | undefined;

  useEffect(() => {
    let alive = true;
    if (!mid || !pid) {
      setBuchungen([]);
      setProjekt(null);
      return;
    }
    flow.port
      .list('buchungen', { filter: combineFilters(refFilter('mitarbeiter', mid), refFilter('projekt', pid)), limit: 500 })
      .then(r => { if (alive) setBuchungen(r); })
      .catch(() => { if (alive) setBuchungen([]); });
    flow.port
      .get('projekte', pid)
      .then(r => { if (alive) setProjekt(r); })
      .catch(() => { if (alive) setProjekt(null); });
    return () => { alive = false; };
  }, [mid, pid, flow.port]);

  const result = calc(flow.forms);
  const waehrung = projekt ? fieldText(projekt, 'waehrung') : '';

  return (
    <IntentWizardShell
      title={tx('Planstand festhalten')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Halte den Plan zum Stichtag je Person und Projekt fest.'),
        needs: [tx('Stichtag'), tx('Person und Projekt'), tx('Zeitraum')],
      }}
    >
      <WizardStep label={tx('Stichtag')} description={tx('Zu welchem Datum wird der Plan eingefroren?')}>
        <div className="space-y-4">
          <Bound form={f} name="stichtag" />
          <Bound form={f} name="bezeichnung" hint={tx('z. B. „Forecast Q1“')} />
          <StepNav onNext={() => flow.validateStep(1)} nextStepLabel={tx('Person und Projekt')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Person & Projekt')} description={tx('Wähle Person, Projekt und den Zeitraum des Plans.')}>
        <div className="space-y-6">
          <section className="space-y-2">
            <h3 className="text-sm font-medium text-foreground">{tx('Person')}</h3>
            <EntitySelectStep
              {...flow.picks.mitarbeiter.select}
              {...flow.pick('mitarbeiter')}
              searchPlaceholder={tx('Name suchen …')}
            />
          </section>
          <section className="space-y-2">
            <h3 className="text-sm font-medium text-foreground">{tx('Projekt')}</h3>
            <EntitySelectStep
              {...flow.picks.projekt.select}
              {...flow.pick('projekt')}
              searchPlaceholder={tx('Projekt suchen …')}
            />
          </section>
          <AvailabilityRangePicker
            unit="days"
            {...f.range('zeitraum_von', 'zeitraum_bis', { blocked: [], unit: 'days' })}
          />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Plan-Werte')}
          />
        </div>
      </WizardStep>

      <WizardStep
        label={tx('Plan-Werte')}
        description={tx('Stunden und Betrag werden aus festen Buchungen berechnet. Füge weitere Planstände hinzu oder gehe weiter.')}
        needs={['mitarbeiter', 'projekt', 'zeitraum_von', 'zeitraum_bis']}
      >
        <ListEntries list={flow.lists.planstaende} addLabel={tx('Planstand hinzufügen')}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <IconClock size={16} className="shrink-0" />
                <span className="truncate">{tx('Plan-Stunden')}</span>
              </div>
              <div className="mt-1 truncate text-xl font-semibold text-foreground">
                {result.stunden != null ? `${nf.format(result.stunden)} h` : '—'}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{tx('Summe der festen Buchungen im Zeitraum')}</p>
            </div>
            <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <IconCoin size={16} className="shrink-0" />
                <span className="truncate">{tx('Plan-Betrag')}</span>
              </div>
              <div className="mt-1 truncate text-xl font-semibold text-foreground">
                {result.betrag != null ? `${nf.format(result.betrag)} ${waehrung}`.trim() : '—'}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {result.satz != null
                  ? tx`${nf.format(result.satz)} ${waehrung} pro Stunde`
                  : tx('Kein gültiger Stundensatz am Projekt hinterlegt')}
              </p>
            </div>
            <div className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <IconCalendarStats size={16} className="shrink-0" />
                <span className="truncate">{tx('Währung')}</span>
              </div>
              <div className="mt-1 truncate text-xl font-semibold text-foreground">{waehrung || '—'}</div>
              <p className="mt-1 text-xs text-muted-foreground">{tx('Übernommen aus dem Projekt')}</p>
            </div>
          </div>
        </ListEntries>
        <StepNav
          onBack={() => setStep(2)}
          onNext={() => flow.validateStep(3)}
          nextStepLabel={tx('Prüfen')}
        />
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Die Planstände werden als Momentaufnahme gespeichert — spätere Umplanungen verändern sie nicht.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          whatHappensNext={tx('Der Vergleich mit späteren Umplanungen bleibt dadurch stabil.')}
          next={[
            { label: tx('Buchung anlegen'), href: '#/intents/buchung-anlegen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
