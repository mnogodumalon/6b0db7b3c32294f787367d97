/**
 * useBuchungAendernFlow — the plumbing of the flow « Buchung ändern, teilen oder umbuchen », generated from the plan.
 *
 * Changes `buchungen`: the record to change is picked (`flow.pick('buchungen')`), the form is prefilled with its values; asks `mitarbeiter`, `von`, `bis`, `gesamtstunden`.
Writes `buchungen` (only when the person fills it): asks `mitarbeiter`, `projekt`, `von`, `bis`, `gesamtstunden`, `verbindlichkeit`.
Changes `tagesverteilung` (only when the person fills it): the record to change is picked (`flow.pick('tagesverteilung')`), the form is prefilled with its values; asks `tag`, `stunden`.
 * The hook OWNS: the form(s) with exactly these fields and the plan's required
 * ingredients, one record search per picked field (columns and filter from
 * the plan), and the submit plan with its fixed and derived values. A page
 * that only calls `flow.submit.run()` cannot write a field the plan does not
 * know — there is no way to spell it.
 *
 * YOU decide what a person notices, through the options:
 *   steps     which wizard step asks which field (default: one step per pick,
 *             then one for the typed fields, then "Prüfen" = step 6)
 *   items     how a search hit is displayed per pick (title, subtitle, status …)
 *   initial   prefills for typed fields
 *   messages  the sentence for an empty required field, per field
 *
 *   const flow = useBuchungAendernFlow({
 *     steps: { buchungen: 1, tagesverteilung: 2, mitarbeiter: 4, von: 5, bis: 5, gesamtstunden: 5, projekt: 5, verbindlichkeit: 5, tag: 5, stunden: 5 },
 *     items: { mitarbeiter: r => ({ id: r.id, title: fieldText(r, 'vorname') }) },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     <EntitySelectStep {...flow.picks.mitarbeiter.select} {...flow.pick('mitarbeiter')} />
 *     // the record this flow changes: <EntitySelectStep {...flow.picks.buchungen.select} {...flow.pick('buchungen')} />
 *     <EntitySelectStep {...flow.picks.buchungen2_mitarbeiter.select} {...flow.pick('mitarbeiter')} />
 *     // the record this flow changes: <EntitySelectStep {...flow.picks.tagesverteilung.select} {...flow.pick('tagesverteilung')} />
 *     <Bound form={flow.forms.buchungen} name="von" />
 *     <Bound form={flow.forms.buchungen} name="bis" />
 *     <Bound form={flow.forms.buchungen} name="gesamtstunden" />
 *     <Bound form={flow.forms.buchungen2} name="projekt" />
 *     <Bound form={flow.forms.buchungen2} name="von" />
 *     <Bound form={flow.forms.buchungen2} name="bis" />
 *     <Bound form={flow.forms.buchungen2} name="gesamtstunden" />
 *     <Bound form={flow.forms.buchungen2} name="verbindlichkeit" />
 *     <Bound form={flow.forms.tagesverteilung} name="tag" />
 *     <Bound form={flow.forms.tagesverteilung} name="stunden" />
 *     <StepNav onNext={() => flow.validateStep(n)} />
 *     {!flow.submit.done && <SummaryStep forms={flow.formList} submit={flow.submit} />}
 *     {flow.submit.result && <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit} />}
 *   </IntentWizardShell>
 */
import { useEffect, useRef, useState } from 'react';
import { readJourneyExtra, writeJourneyExtra } from '@/lib/journey/draft';
import { DOOR_PARENTS, nounOne } from '@/config/plan';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import {
  useStepForm, useJourneySubmit, useRecordSearch,
  fieldText, fieldLookup, fieldLookups, fieldNumber, fieldDate, fieldRef,
  todayIso, nowIso, isEmptyValue, policyFixedValue, withPickPolicy, usePolicyVersion, refFilter, combineFilters,  type StepForm, type JourneyRecord, type RefContext, type SelectItemLike, type FormValues, type PlanStep,} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { readOnly } from '@/lib/journey/port';
import { requestWizardStep } from '@/lib/journey/useStepForm';
import { reportReadFailure } from '@/lib/journey/readFailures';
import { pickHint, whereSentence, type PickWhere } from '@/lib/journey/policy';
import { labelOf, optionsOf, type EntityKey } from '@/lib/journey/rules';
import { entityLabel } from '@/lib/journey/rules';

export type BuchungAendernFieldKey = 'bis' | 'buchungen' | 'gesamtstunden' | 'mitarbeiter' | 'projekt' | 'stunden' | 'tag' | 'tagesverteilung' | 'verbindlichkeit' | 'von';

export interface BuchungAendernForms {
  buchungen: StepForm<'buchungen'>;
  buchungen2: StepForm<'buchungen'>;
  tagesverteilung: StepForm<'tagesverteilung'>;
}

// Alias so the option generics stay readable.
type Key = BuchungAendernFieldKey;

export interface BuchungAendernFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
  /** How a search hit reads — the card's title/subtitle/status per pick. */
  items?: {
    mitarbeiter?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
    buchungen?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
    buchungen2_mitarbeiter?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
    tagesverteilung?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
  };
  /** A page-side narrowing per pick, on top of the plan's filter (J-3): the
   *  questions of the picked event, the open ones — `r => fieldRef(r, 'veranstaltung') === eventId`. */
  where?: {
    mitarbeiter?: (record: JourneyRecord) => boolean;
    buchungen?: (record: JourneyRecord) => boolean;
    buchungen2_mitarbeiter?: (record: JourneyRecord) => boolean;
    tagesverteilung?: (record: JourneyRecord) => boolean;
  };
}

const DEFAULT_STEPS: Record<string, number> = {"bis": 5, "buchungen": 1, "gesamtstunden": 5, "mitarbeiter": 4, "projekt": 5, "stunden": 5, "tag": 5, "tagesverteilung": 2, "verbindlichkeit": 5, "von": 5};
/** The door a page of this flow reads through — one stable object, no write on it. */
const flowReadPort = readOnly(servicePort);

export const BUCHUNGAENDERN_REVIEW_STEP = 6;

function fromPick<T>(pick: { recordOf(id: string): JourneyRecord | undefined }, form: StepForm, field: string, read: (r: JourneyRecord) => T): T | undefined {
  const id = form.get(field);
  const rec = typeof id === 'string' && id ? pick.recordOf(id) : undefined;
  return rec ? read(rec) : undefined;
}
// local calendar day — the ISO-string of a Date is UTC and flips the date in the evening (J-7)
function isoDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Returns T, not Partial<T>: a Record's index signature is already "maybe
// absent", and Partial<Record<string, string>> does not assign to the
// Record<string, string> useStepForm wants (tsc, live 23.09.2026 — eight
// errors, one per hook, caught only in the sandbox build).
function only<T extends Record<string, unknown>>(obj: T | undefined, keys: string[]): T | undefined {
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in obj) out[k] = obj[k];
  return out as T;
}

function hasValues(form: StepForm): boolean {
  return form.keys.some(k => !isEmptyValue(form.values[k]));
}
// The picked record as `?record=<id>` in the address — a reload or a shared
// address opens the flow on the same record (J-8). replaceState: no navigation.
function mirrorRecordParam(id: string | null): void {
  try {
    const [base, query = ''] = window.location.hash.split('?');
    const q = new URLSearchParams(query);
    if (id) q.set('record', id); else q.delete('record');
    const qs = q.toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${base}${qs ? `?${qs}` : ''}`);
  } catch {
    /* ignore */
  }
}

export function useBuchungAendernFlow(options: BuchungAendernFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const [buchungenTargetId, setBuchungenTargetId] = useState<string | null>(null);
  const [tagesverteilungTargetId, setTagesverteilungTargetId] = useState<string | null>(null);
  const buchungen = useStepForm('buchungen', {
    fields: ["mitarbeiter", "von", "bis", "gesamtstunden"],
    steps: only(steps, ["mitarbeiter", "von", "bis", "gesamtstunden"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["mitarbeiter", "von", "bis", "gesamtstunden"]),
    messages: only(options.messages as Record<string, string> | undefined, ["mitarbeiter", "von", "bis", "gesamtstunden"]),
  });
  const buchungen2 = useStepForm('buchungen', {
    fields: ["mitarbeiter", "projekt", "von", "bis", "gesamtstunden", "verbindlichkeit"],
    steps: only(steps, ["mitarbeiter", "projekt", "von", "bis", "gesamtstunden", "verbindlichkeit"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["mitarbeiter", "projekt", "von", "bis", "gesamtstunden", "verbindlichkeit"]),
    messages: only(options.messages as Record<string, string> | undefined, ["mitarbeiter", "projekt", "von", "bis", "gesamtstunden", "verbindlichkeit"]),
  });
  const tagesverteilung = useStepForm('tagesverteilung', {
    fields: ["tag", "stunden"],
    steps: only(steps, ["tag", "stunden"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["tag", "stunden"]),
    messages: only(options.messages as Record<string, string> | undefined, ["tag", "stunden"]),
  });
  const forms: BuchungAendernForms = { buchungen, buchungen2, tagesverteilung };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [buchungen, buchungen2, tagesverteilung];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  // a pick that belongs to another pick's record (A9): server filter + its client twin
  const dependsOn = (dep: unknown, field: string) => (typeof dep === 'string' && /^[a-f0-9]{24}$/i.test(dep) ? refFilter(field, dep) : undefined);
  const dependsWhere = (r: JourneyRecord, field: string, dep: unknown) => typeof dep !== 'string' || dep === '' || fieldRef(r, field) === dep;
  const searches = {
    mitarbeiter: useRecordSearch(servicePort, 'mitarbeitende', withPickPolicy('mitarbeiter', {
      searchFields: ["vorname", "nachname"] as never,
      filter: "r.v_aktiv == True",
      where: (r: JourneyRecord) => (r.fields["aktiv"] === true) && (options.where?.mitarbeiter?.(r) ?? true),
      toItem: options.items?.mitarbeiter as never,
      claim: 'buchungen.mitarbeiter',
    })),
    buchungen: useRecordSearch(servicePort, 'buchungen', withPickPolicy('buchungen', {
      searchFields: ["bemerkung"] as never,
      // only the buchungen of the mitarbeiter picked before
      filter: combineFilters("r.v_verbindlichkeit != 'storniert'", dependsOn(buchungen.get("mitarbeiter"), 'mitarbeiter')),
      where: (r: JourneyRecord) => ((fieldLookup(r, "verbindlichkeit")?.key ?? null) !== "storniert") && dependsWhere(r, 'mitarbeiter', buchungen.get("mitarbeiter")) && (options.where?.buchungen?.(r) ?? true),
      toItem: options.items?.buchungen as never,
      includeTaken: true,
    })),
    buchungen2_mitarbeiter: useRecordSearch(servicePort, 'mitarbeitende', withPickPolicy('buchungen2_mitarbeiter', {
      searchFields: ["vorname", "nachname"] as never,
      filter: "r.v_aktiv == True",
      where: (r: JourneyRecord) => (r.fields["aktiv"] === true) && (options.where?.buchungen2_mitarbeiter?.(r) ?? true),
      toItem: options.items?.buchungen2_mitarbeiter as never,
      claim: 'buchungen.mitarbeiter',
    })),
    tagesverteilung: useRecordSearch(servicePort, 'tagesverteilung', withPickPolicy('tagesverteilung', {
      searchFields: [] as never,
      // only the tagesverteilung of the buchungen picked before
      filter: combineFilters(undefined, dependsOn(buchungenTargetId, 'buchung')),
      where: (r: JourneyRecord) => (true) && dependsWhere(r, 'buchung', buchungenTargetId) && (options.where?.tagesverteilung?.(r) ?? true),
      toItem: options.items?.tagesverteilung as never,
      includeTaken: true,
    })),
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  // what the person sees under the search field: the rule that narrows the
  // pick (the owner's, else the plan's) — and the link that changes it
  const hintFor = (key: string, entity: EntityKey, planned: PickWhere | null) => pickHint(key, planned,
    w => whereSentence(w, f => labelOf(entity, f), (f, v) => optionsOf(entity, f).find(o => o.key === String(v))?.label ?? String(v)),
    `#/verwaltung/anwendung?line=intent:buchung-aendern:read:${entity}`);
  const picks = {
    mitarbeiter: { ...searches.mitarbeiter, select: { ...searches.mitarbeiter.select, create: true as boolean, hint: hintFor('mitarbeiter', 'mitarbeitende', {"conditions": [{"field": "aktiv", "op": "eq", "value": "true"}], "mode": "all"} as PickWhere | null) } },
    buchungen: { ...searches.buchungen, select: { ...searches.buchungen.select, create: false as boolean, hint: hintFor('buchungen', 'buchungen', {"conditions": [{"field": "verbindlichkeit", "op": "ne", "value": "storniert"}], "mode": "all"} as PickWhere | null) } },
    buchungen2_mitarbeiter: { ...searches.buchungen2_mitarbeiter, select: { ...searches.buchungen2_mitarbeiter.select, create: true as boolean, hint: hintFor('buchungen2_mitarbeiter', 'mitarbeitende', {"conditions": [{"field": "aktiv", "op": "eq", "value": "true"}], "mode": "all"} as PickWhere | null) } },
    tagesverteilung: { ...searches.tagesverteilung, select: { ...searches.tagesverteilung.select, create: false as boolean, hint: hintFor('tagesverteilung', 'tagesverteilung', null as PickWhere | null) } },
  };

  const buchungen2Filled = hasValues(buchungen2);
  const tagesverteilungFilled = hasValues(tagesverteilung);
  const plan: PlanStep[] = [
    {
      key: 'buchungen', entity: 'buchungen', form: buchungen, label: nounOne('buchungen', entityLabel('buchungen')),
      updates: () => buchungenTargetId ?? undefined,
      // the review names the record this step changes; "Ändern" leads back to its pick
      target: () => buchungenTargetId
        ? { key: 'target:buchungen', label: nounOne('buchungen', entityLabel('buchungen')), value: picks.buchungen.labelOf(buchungenTargetId) ?? buchungenTargetId, step: steps.buchungen }
        : undefined,    },
    ...(buchungen2Filled ? [{
      key: 'buchungen2', entity: 'buchungen', form: buchungen2, label: nounOne('buchungen', entityLabel('buchungen')),    } as PlanStep] : []),
    ...(tagesverteilungFilled ? [{
      key: 'tagesverteilung', entity: 'tagesverteilung', form: tagesverteilung, label: nounOne('tagesverteilung', entityLabel('tagesverteilung')), primary: true,
      updates: () => tagesverteilungTargetId ?? undefined,
      // the review names the record this step changes; "Ändern" leads back to its pick
      target: () => tagesverteilungTargetId
        ? { key: 'target:tagesverteilung', label: nounOne('tagesverteilung', entityLabel('tagesverteilung')), value: picks.tagesverteilung.labelOf(tagesverteilungTargetId) ?? tagesverteilungTargetId, step: steps.tagesverteilung }
        : undefined,    } as PlanStep] : []),
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'buchung-aendern', onSuccess: (r) => {
    // EF-51: a created or changed parent record keeps its pair of doors in step (made, closed, reopened)
    for (const [k, rec] of Object.entries(r.records)) {
      const ent = plan.find(s => s.key === k)?.entity;
      if (ent && Object.values(DOOR_PARENTS).some(d => d.entity === ent)) void syncDoorsAfterWrite(ent, rec.id, rec.fields);
    }
  } });

  // A typed field the plan prefills from the picked record (`user:from_pick`),
  // still the person's to change: filled once, only while empty (PV-12)
  const prefillFrom = (pickKey: string, rec: JourneyRecord) => {
    void pickKey; void rec;
  };

  // Opened with `?<field>=<value>` for a field this flow asks — a dashboard
  // link that pre-picks the event, a form that hands the question on (J-2):
  // a typed field takes the value while it is empty (a draft wins), a pick
  // loads the record, takes it into the pick and selects it WITH its name.
  // `initial` with a bare record id gets its name the same way.
  const [linkedParams] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? ''));
  useEffect(() => {
    let on = true;
    const coerce = (form: StepForm, key: string, raw: string): unknown => {
      const kind = form.rules[key]?.kind;
      if (kind === 'number') { const n = Number(raw); return Number.isFinite(n) ? n : raw; }
      if (kind === 'bool') return raw === 'true' || raw === '1' || raw === 'ja';
      return raw;
    };
    { const v = linkedParams.get('von'); if (v !== null && isEmptyValue(buchungen.get('von'))) (buchungen.set as (k: string, v: unknown) => void)('von', coerce(buchungen, 'von', v)); }
    { const v = linkedParams.get('bis'); if (v !== null && isEmptyValue(buchungen.get('bis'))) (buchungen.set as (k: string, v: unknown) => void)('bis', coerce(buchungen, 'bis', v)); }
    { const v = linkedParams.get('gesamtstunden'); if (v !== null && isEmptyValue(buchungen.get('gesamtstunden'))) (buchungen.set as (k: string, v: unknown) => void)('gesamtstunden', coerce(buchungen, 'gesamtstunden', v)); }
    { const v = linkedParams.get('projekt'); if (v !== null && isEmptyValue(buchungen2.get('projekt'))) (buchungen2.set as (k: string, v: unknown) => void)('projekt', coerce(buchungen2, 'projekt', v)); }
    { const v = linkedParams.get('von'); if (v !== null && isEmptyValue(buchungen2.get('von'))) (buchungen2.set as (k: string, v: unknown) => void)('von', coerce(buchungen2, 'von', v)); }
    { const v = linkedParams.get('bis'); if (v !== null && isEmptyValue(buchungen2.get('bis'))) (buchungen2.set as (k: string, v: unknown) => void)('bis', coerce(buchungen2, 'bis', v)); }
    { const v = linkedParams.get('gesamtstunden'); if (v !== null && isEmptyValue(buchungen2.get('gesamtstunden'))) (buchungen2.set as (k: string, v: unknown) => void)('gesamtstunden', coerce(buchungen2, 'gesamtstunden', v)); }
    { const v = linkedParams.get('verbindlichkeit'); if (v !== null && isEmptyValue(buchungen2.get('verbindlichkeit'))) (buchungen2.set as (k: string, v: unknown) => void)('verbindlichkeit', coerce(buchungen2, 'verbindlichkeit', v)); }
    { const v = linkedParams.get('tag'); if (v !== null && isEmptyValue(tagesverteilung.get('tag'))) (tagesverteilung.set as (k: string, v: unknown) => void)('tag', coerce(tagesverteilung, 'tag', v)); }
    { const v = linkedParams.get('stunden'); if (v !== null && isEmptyValue(tagesverteilung.get('stunden'))) (tagesverteilung.set as (k: string, v: unknown) => void)('stunden', coerce(tagesverteilung, 'stunden', v)); }
    {
      const cur = forms.buchungen.get('mitarbeiter');
      const fromLink = linkedParams.get('mitarbeiter');
      const unnamed = typeof cur === 'string' && cur !== '' && !forms.buchungen.labels[cur] ? cur : null;
      const id = fromLink && isEmptyValue(cur) ? fromLink : unnamed;
      if (id) void servicePort.get('mitarbeitende', id).then(rec => {
        if (!on || !rec) return;
        picks.mitarbeiter.adopt(rec);
        const name = picks.mitarbeiter.labelOf(rec.id) ?? rec.id;
        (forms.buchungen.set as (k: string, v: unknown, l?: string) => void)('mitarbeiter', rec.id, name);
        prefillFrom('mitarbeiter', rec);
      }).catch(() => undefined);
    }
    {
      const cur = forms.buchungen2.get('mitarbeiter');
      const fromLink = linkedParams.get('mitarbeiter');
      const unnamed = typeof cur === 'string' && cur !== '' && !forms.buchungen2.labels[cur] ? cur : null;
      const id = fromLink && isEmptyValue(cur) ? fromLink : unnamed;
      if (id) void servicePort.get('mitarbeitende', id).then(rec => {
        if (!on || !rec) return;
        picks.buchungen2_mitarbeiter.adopt(rec);
        const name = picks.buchungen2_mitarbeiter.labelOf(rec.id) ?? rec.id;
        (forms.buchungen2.set as (k: string, v: unknown, l?: string) => void)('mitarbeiter', rec.id, name);
        prefillFrom('buchungen2_mitarbeiter', rec);
      }).catch(() => undefined);
    }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, []);

  /** The record(s) this flow CHANGES: picked through {...flow.picks.<entity>.select} {...flow.pick('<entity>')};
   *  picking prefills the form with the record's current values, and the plan step updates that record. */
  const targets = {
    buchungen: {
      selectedId: buchungenTargetId,
      onSelect: (id: string) => {
        setBuchungenTargetId(id);
        const rec = picks.buchungen.recordOf(id);
        if (rec) buchungen.reset({ mitarbeiter: fieldRef(rec, "mitarbeiter"), von: fieldDate(rec, "von"), bis: fieldDate(rec, "bis"), gesamtstunden: fieldNumber(rec, "gesamtstunden"), });
        // survives a reload: in the draft's side data, and as `?record=` in the address (J-8)
        writeJourneyExtra('buchung-aendern', 'target:buchungen', id);
        mirrorRecordParam(id);
      },
      get record(): JourneyRecord | undefined { return buchungenTargetId ? picks.buchungen.recordOf(buchungenTargetId) : undefined; },
    },
    tagesverteilung: {
      selectedId: tagesverteilungTargetId,
      onSelect: (id: string) => {
        setTagesverteilungTargetId(id);
        const rec = picks.tagesverteilung.recordOf(id);
        if (rec) tagesverteilung.reset({ tag: fieldDate(rec, "tag"), stunden: fieldNumber(rec, "stunden"), });
        // survives a reload: in the draft's side data, and (J-8)
        writeJourneyExtra('buchung-aendern', 'target:tagesverteilung', id);
      },
      get record(): JourneyRecord | undefined { return tagesverteilungTargetId ? picks.tagesverteilung.recordOf(tagesverteilungTargetId) : undefined; },
    },
  };
  // Opened for one record — `#/intents/buchung-aendern?record=<id>`, the dashboard's
  // flowActionFor(): that record is the one to change. Loaded, taken into the
  // pick and selected — when this flow may change it at all (the pick's rule).
  // After a reload the pick comes back the same way: from the address, else
  // from the draft's side data (J-8).
  const [linkedId] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('record')
    ?? readJourneyExtra<string>('buchung-aendern', 'target:buchungen'));
  useEffect(() => {
    if (!linkedId) return;
    let on = true;
    void servicePort.get('buchungen', linkedId).then(rec => {
      if (!on || !rec || !((r: JourneyRecord) => (fieldLookup(r, "verbindlichkeit")?.key ?? null) !== "storniert")(rec)) return;
      reportReadFailure('buchung-aendern:linked', null);
      picks.buchungen.adopt(rec);
      targets.buchungen.onSelect(rec.id);
      // the link named the record — start after the steps that pick it, without the start screen
      const after = Math.max(...Object.keys(targets).map(k => steps[k] ?? 1)) + 1;
      if (new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('record') === linkedId) requestWizardStep(after);
    }).catch(() => { if (on) reportReadFailure('buchung-aendern:linked', 'buchungen'); });
    return () => { on = false; reportReadFailure('buchung-aendern:linked', null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, [linkedId]);
  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: BuchungAendernFieldKey) => {
    if (field in targets) {
      const t = targets[field as keyof typeof targets];
      return { selectedId: t.selectedId, onSelect: t.onSelect };
    }
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined; recordOf?(id: string): JourneyRecord | undefined }>)[field];
    return {
      selectedId: (typeof owner.get(field) === 'string' ? (owner.get(field) as string) : null) || null,
      // `field as never` collapsed the conditional SetArgs<E, never> to never and
      // no argument was assignable any more (tsc, live 23.09.2026); widen `set`
      // itself instead — the label stays a required third argument.
      onSelect: (id: string) => {
        (owner.set as (k: string, v: unknown, l?: string) => void)(field, id, search?.labelOf(id));
        const rec = search?.recordOf?.(id);
        if (rec) prefillFrom(field, rec);
      },
    };
  };
  /** Props for a multi-record pick step: {...flow.picks.x.select} {...flow.pickMany('x')} */
  const pickMany = (field: BuchungAendernFieldKey) => {
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)))    && Object.entries(targets).every(([k, t]) => steps[k] !== n || !!t.selectedId);
  const reset = () => { submit.reset(); formList.forEach(f => f.reset()); setBuchungenTargetId(null); writeJourneyExtra('buchung-aendern', 'target:buchungen', null); setTagesverteilungTargetId(null); writeJourneyExtra('buchung-aendern', 'target:tagesverteilung', null); mirrorRecordParam(null); };

  return {
    slug: 'buchung-aendern' as const,
    draftKey: 'buchung-aendern' as const,    entity: 'tagesverteilung' as const,
    form: tagesverteilung,
    forms, formList, picks, submit, steps, targets,    reviewStep: BUCHUNGAENDERN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    // READ ONLY (list, count, get): the hook's submit plan is the one way this flow
    // writes — `flow.port.create` / `.update` do not exist, in the type or at runtime.
    port: flowReadPort,
  };
}

export type BuchungAendernFlow = ReturnType<typeof useBuchungAendernFlow>;
