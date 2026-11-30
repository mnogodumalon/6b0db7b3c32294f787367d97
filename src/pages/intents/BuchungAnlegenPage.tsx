/**
 * Buchung anlegen — 6-Schritt-Wizard (vorläufig oder fest, Gesamtkontingent wird auf Arbeitstage verteilt).
 * Steps: 1) Person wählen → 2) Projekt wählen → 3) Zeitraum & Gesamtstunden → 4) Verbindlichkeit & Leistungsart
 *        → 5) Tagesverteilung prüfen/ändern → 6) Auswirkung ansehen & speichern.
 * Reads: mitarbeitende, projekte (Picks), arbeitszeitkalender, feiertage, abwesenheiten, buchungen (Auslastung, nur lesend).
 * Writes: buchungen + tagesverteilung (je Arbeitstag ein Eintrag) über useBuchungAnlegenFlow.
 * Composes: IntentWizardShell, EntitySelectStep, Bound, ListEntries, BudgetTracker, StepNav, SummaryStep, SuccessStep.
 * Hinweis: `tag` der Tagesverteilung wird der Reihe nach aus den Arbeitstagen des Zeitraums vergeben.
 */
import { useMemo, useRef, useState } from 'react';
import { addDays, eachDayOfInterval, format, getDay, parseISO } from 'date-fns';
import { IconCalendarEvent, IconAlertTriangle, IconWand } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { ListEntries } from '@/components/blocks/ListEntries';
import { BudgetTracker } from '@/components/blocks/BudgetTracker';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldDate, fieldNumber, fieldLookup, fieldRef, useLiveList } from '@/lib/journey';
import type { JourneyRecord } from '@/lib/journey';
import { useBuchungAnlegenFlow } from '@/lib/journey/flows/BuchungAnlegen';
import { tx } from '@/i18n';

const WEEKDAY_FIELDS = [
  'stunden_sonntag', 'stunden_montag', 'stunden_dienstag', 'stunden_mittwoch',
  'stunden_donnerstag', 'stunden_freitag', 'stunden_samstag',
];

interface WorkDay { day: string; hours: number }

const round = (n: number) => Math.round(n * 100) / 100;
const quarter = (n: number) => Math.round(n * 4) / 4;
const asIso = (v: unknown): string => (typeof v === 'string' && v ? v.slice(0, 10) : '');

/** Verfügbare Stunden je Tag: Kalender der Person, ohne Feiertage und Abwesenheiten. */
function workDays(
  from: string, to: string, person: string,
  kalender: JourneyRecord[], feiertage: JourneyRecord[], abwesenheiten: JourneyRecord[],
): WorkDay[] {
  if (!from || !to || to < from) return [];
  const cal = kalender
    .filter(k => fieldRef(k, 'mitarbeiter') === person)
    .sort((a, b) => (fieldDate(a, 'gueltig_ab') ?? '').localeCompare(fieldDate(b, 'gueltig_ab') ?? ''));
  const holidays = new Set(feiertage.map(f => fieldDate(f, 'datum') ?? ''));
  const absences = abwesenheiten.filter(a => fieldRef(a, 'mitarbeiter') === person);
  const days = eachDayOfInterval({ start: parseISO(from), end: parseISO(to) });
  const out: WorkDay[] = [];
  for (const d of days) {
    const iso = format(d, 'yyyy-MM-dd');
    if (holidays.has(iso)) continue;
    const wd = getDay(d);
    const valid = cal.filter(k => (fieldDate(k, 'gueltig_ab') ?? '') <= iso);
    const entry = valid.length ? valid[valid.length - 1] : null;
    let hours = entry ? fieldNumber(entry, WEEKDAY_FIELDS[wd]) ?? 0 : wd >= 1 && wd <= 5 ? 8 : 0;
    for (const a of absences) {
      if ((fieldDate(a, 'von') ?? '') <= iso && iso <= (fieldDate(a, 'bis') ?? '')) {
        const part = fieldNumber(a, 'stunden_pro_tag');
        hours = part && part > 0 ? Math.max(0, hours - part) : 0;
      }
    }
    if (hours > 0) out.push({ day: iso, hours });
  }
  return out;
}

/** Gesamtstunden anteilig zur Tageskapazität verteilen (auf Viertelstunden gerundet, Rest auf den letzten Tag). */
function distribute(total: number, days: WorkDay[]): number[] {
  const cap = days.reduce((s, d) => s + d.hours, 0);
  if (!days.length || cap <= 0 || total <= 0) return [];
  const parts = days.map(d => quarter((total * d.hours) / cap));
  const rest = round(total - parts.reduce((s, p) => s + p, 0));
  parts[parts.length - 1] = Math.max(0, round(parts[parts.length - 1] + rest));
  return parts;
}

export default function BuchungAnlegenPage() {
  const [step, setStep] = useState(1);
  const daysRef = useRef<WorkDay[]>([]);
  const countRef = useRef(0);
  const cursorRef = useRef(0);

  const flow = useBuchungAnlegenFlow({
    steps: {
      mitarbeiter: 1, projekt: 2, von: 3, bis: 3, gesamtstunden: 3,
      verbindlichkeit: 4, leistungsart: 4, bemerkung: 4, stunden: 5,
    },
    items: {
      mitarbeiter: (m, ctx) => ({
        id: m.id,
        title: `${fieldText(m, 'vorname')} ${fieldText(m, 'nachname')}`.trim(),
        subtitle: [ctx.ref('team'), fieldLookup(m, 'erfahrungsstufe')?.label].filter(Boolean).join(' · '),
      }),
      projekt: (p, ctx) => {
        const von = fieldDate(p, 'laufzeit_von');
        const bis = fieldDate(p, 'laufzeit_bis');
        return {
          id: p.id,
          title: fieldText(p, 'bezeichnung'),
          subtitle: [ctx.ref('kunde'), fieldLookup(p, 'projektart')?.label, von && bis ? `${von} – ${bis}` : '']
            .filter(Boolean).join(' · '),
        };
      },
    },
    // Der Reihe nach über die Arbeitstage des Zeitraums (ein Eintrag je Tag).
    compute: {
      tag: () => {
        const days = daysRef.current;
        if (!days.length) return null;
        const n = Math.max(1, countRef.current);
        const i = cursorRef.current % n;
        cursorRef.current += 1;
        return days[Math.min(i, days.length - 1)].day;
      },
    },
  });

  const buchung = flow.forms.buchungen;
  const verteilung = flow.forms.tagesverteilung;
  const personId = typeof buchung.get('mitarbeiter') === 'string' ? (buchung.get('mitarbeiter') as string) : '';
  const projektId = typeof buchung.get('projekt') === 'string' ? (buchung.get('projekt') as string) : '';
  const von = asIso(buchung.get('von'));
  const bis = asIso(buchung.get('bis'));
  const gesamt = Number(buchung.get('gesamtstunden')) || 0;

  const kalender = useLiveList(flow.port, 'arbeitszeitkalender', { intervalMs: 0 });
  const feiertage = useLiveList(flow.port, 'feiertage', { intervalMs: 0 });
  const abwesenheiten = useLiveList(flow.port, 'abwesenheiten', { intervalMs: 0 });
  const buchungen = useLiveList(flow.port, 'buchungen', { intervalMs: 0 });

  const days = useMemo(
    () => (personId ? workDays(von, bis, personId, kalender.records, feiertage.records, abwesenheiten.records) : []),
    [personId, von, bis, kalender.records, feiertage.records, abwesenheiten.records],
  );
  daysRef.current = days;
  const entries = flow.lists.tagesverteilung.entries;
  countRef.current = entries.length;

  const capacity = round(days.reduce((s, d) => s + d.hours, 0));
  const entrySum = round(entries.reduce((s, e) => s + (Number(e.values.stunden) || 0), 0));

  // Bereits geplante Stunden der Person im Zeitraum (anteilig nach überlappenden Werktagen)
  const alreadyBooked = useMemo(() => {
    if (!personId || !von || !bis) return 0;
    let sum = 0;
    for (const b of buchungen.records) {
      if (fieldRef(b, 'mitarbeiter') !== personId) continue;
      if (fieldLookup(b, 'verbindlichkeit')?.key === 'storniert') continue;
      const bv = fieldDate(b, 'von');
      const bb = fieldDate(b, 'bis');
      const hours = fieldNumber(b, 'gesamtstunden') ?? 0;
      if (!bv || !bb || bb < von || bv > bis) continue;
      const wd = (a: string, z: string) =>
        eachDayOfInterval({ start: parseISO(a), end: parseISO(z) }).filter(d => getDay(d) % 6 !== 0).length;
      const total = wd(bv, bb);
      const overlap = wd(bv > von ? bv : von, bb < bis ? bb : bis);
      if (total > 0) sum += (hours * overlap) / total;
    }
    return round(sum);
  }, [buchungen.records, personId, von, bis]);

  const projekt = projektId ? flow.picks.projekt.recordOf(projektId) : undefined;
  const pVon = projekt ? fieldDate(projekt, 'laufzeit_von') : null;
  const pBis = projekt ? fieldDate(projekt, 'laufzeit_bis') : null;
  const outsideProject = Boolean((pVon && von && von < pVon) || (pBis && bis && bis > pBis));

  const fill = () => {
    const parts = distribute(gesamt, days);
    entries.forEach(e => flow.lists.tagesverteilung.remove(e.id));
    cursorRef.current = 0;
    countRef.current = parts.length;
    parts.forEach(h => {
      verteilung.set('stunden', h);
      flow.lists.tagesverteilung.add();
    });
  };

  const bookedAfter = round(alreadyBooked + gesamt);
  const rest = round(capacity - bookedAfter);

  return (
    <IntentWizardShell
      title={tx('Buchung anlegen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eine Person vorläufig oder fest auf ein Projekt buchen.'),
        needs: [tx('Person und Projekt'), tx('Zeitraum und Gesamtstunden')],
      }}
    >
      <WizardStep label={tx('Person')} description={tx('Wen möchtest du buchen? Team und Erfahrungsstufe stehen auf der Karte.')}>
        <EntitySelectStep
          {...flow.picks.mitarbeiter.select}
          {...flow.pick('mitarbeiter')}
          searchPlaceholder={tx('Name suchen …')}
          avatar="initials"
        />
      </WizardStep>

      <WizardStep label={tx('Projekt')} description={tx('Auf welches Projekt wird gebucht?')} needs={['mitarbeiter']}>
        <EntitySelectStep
          {...flow.picks.projekt.select}
          {...flow.pick('projekt')}
          searchPlaceholder={tx('Projekt suchen …')}
        />
      </WizardStep>

      <WizardStep label={tx('Zeitraum')} description={tx('Von wann bis wann und wie viele Stunden insgesamt?')} needs={['mitarbeiter', 'projekt']}>
        <div className="space-y-4">
          <Bound form={buchung} name="von" />
          <Bound form={buchung} name="bis" />
          <Bound form={buchung} name="gesamtstunden" hint={tx('Gesamtkontingent für den ganzen Zeitraum')} />
          {outsideProject && (
            <p className="flex items-start gap-2 rounded-xl bg-amber-100 p-3 text-sm text-amber-800">
              <IconAlertTriangle size={16} className="mt-0.5 shrink-0" />
              <span>{tx`Der Zeitraum liegt außerhalb der Projektlaufzeit (${pVon ?? '…'} – ${pBis ?? '…'}).`}</span>
            </p>
          )}
          {von && bis && bis >= von && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <IconCalendarEvent size={16} className="shrink-0" />
              <span>{tx`${days.length} Arbeitstage · ${capacity} verfügbare Stunden`}</span>
            </p>
          )}
          <StepNav
            onBack={() => setStep(2)}
            onNext={() => {
              if (!flow.validateStep(3)) return false;
              if (bis < von) return tx('Das Ende liegt vor dem Beginn.');
              if (days.length === 0) return tx('Im Zeitraum gibt es keinen Arbeitstag für diese Person.');
            }}
            nextStepLabel={tx('Verbindlichkeit')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Verbindlichkeit')} description={tx('Vorläufig oder fest — und um welche Leistung geht es?')} needs={['von', 'bis', 'gesamtstunden']}>
        <div className="space-y-4">
          <Bound form={buchung} name="verbindlichkeit" />
          <Bound form={buchung} name="leistungsart" allowClear />
          <Bound form={buchung} name="bemerkung" rows={3} />
          <StepNav
            onBack={() => setStep(3)}
            onNext={() => flow.validateStep(4)}
            nextStepLabel={tx('Tagesverteilung')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Verteilung')} description={tx('So verteilen sich die Stunden auf die Arbeitstage. Passe sie an, falls nötig.')} needs={['von', 'bis', 'gesamtstunden']}>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" onClick={fill} disabled={days.length === 0 || gesamt <= 0}>
              <IconWand size={16} className="mr-2 shrink-0" />
              {entries.length ? tx('Neu gleichmäßig verteilen') : tx('Gleichmäßig auf Arbeitstage verteilen')}
            </Button>
            <span className="text-sm text-muted-foreground">{tx`${days.length} Arbeitstage im Zeitraum`}</span>
          </div>
          <BudgetTracker
            format="count"
            unit={tx('Stunden')}
            budget={gesamt}
            booked={entrySum}
            label={tx('Verteilt von Gesamtstunden')}
          />
          {entries.length > 0 && entries.length !== days.length && (
            <p className="flex items-start gap-2 rounded-xl bg-amber-100 p-3 text-sm text-amber-800">
              <IconAlertTriangle size={16} className="mt-0.5 shrink-0" />
              <span>{tx`${entries.length} Einträge für ${days.length} Arbeitstage — die Tage werden der Reihe nach vergeben.`}</span>
            </p>
          )}
          <ListEntries list={flow.lists.tagesverteilung}>
            <Bound form={verteilung} name="stunden" />
          </ListEntries>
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
            variants={flow.actions}
            whatHappensNext={tx('Die Buchung und ihre Tagesverteilung erscheinen sofort in der Plantafel.')}
            items={[
              { key: 'arbeitstage', label: tx('Arbeitstage'), value: String(entries.length) },
              { key: 'verteilt', label: tx('Verteilte Stunden'), value: String(entrySum) },
            ]}
          >
            <div className="space-y-2">
              <BudgetTracker
                format="count"
                unit={tx('Stunden')}
                budget={capacity}
                booked={bookedAfter}
                label={tx('Auslastung im Zeitraum')}
              />
              <p className="text-sm text-muted-foreground">
                {rest >= 0
                  ? tx`Reststunden nach dieser Buchung: ${rest} (bereits geplant: ${alreadyBooked})`
                  : tx`Überbucht um ${Math.abs(rest)} Stunden (bereits geplant: ${alreadyBooked})`}
              </p>
            </div>
          </SummaryStep>
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Buchung bestätigen'), href: '#/intents/buchung-bestaetigen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
          whatHappensNext={tx('Vorläufige Buchungen kannst du später bestätigen oder stornieren.')}
        />
      )}
    </IntentWizardShell>
  );
}
