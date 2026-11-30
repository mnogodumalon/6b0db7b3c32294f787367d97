/**
 * EntityCrud — pre-generated CRUD + overlay plumbing for the dashboard.
 * Compose it; NEVER re-roll dialog state, submit handlers, an overlay stack
 * or a RecordOverlayHost in the page — this file owns all of it.
 *
 * API at a glance:
 *   const data = useDashboardData();
 *   const crud = useEntityCrud(data, {
 *     // optional — the ONE semantic slot on the overlay: the record's next
 *     // workflow step. Return undefined for types without one.
 *     footer: (top) => top.type === 'teams'
 *       ? { label: …, onClick: () => … }
 *       : undefined,
 *   });
 *
 *   `top.type` is the SAME camelCase key as `crud.<entity>` — one spelling
 *   per entity, everywhere in this API.
 *   …
 *   crud.teams.openCreate({ …defaults })   // create dialog, prefilled — defaults are
 *                                       // shape-tolerant: bare lookup keys / record ids are fine
 *   crud.teams.openEdit(record)            // edit dialog (recordId + defaults wired)
 *   crud.teams.openDetail(record)          // record overlay — pass the RAW record,
 *                                       // enrichment is resolved inside
 *   crud.overlay                         // RecordOverlayStack<OverlayItem> for drills:
 *                                       // push / pop / replace / close
 *   crud.enriched.teams              // the display-ready array for EVERY entity —
 *                                       // Enriched* where relations exist, the raw array
 *                                       // otherwise. Reuse these; never call enrich*()
 *                                       // in the page, and never guess which entity has
 *                                       // one: they all do.
 *   {crud.surfaces}                      // render ONCE at the end of the page JSX:
 *                                       // all entity dialogs + the overlay host
 *
 * Built in (do NOT re-implement): optimistic update + Rückgängig counter-write
 * on edit, fetchAll-on-error, edit-from-overlay, and per-entity overlay bodies
 * (RecordHeader + <{Entity}Details> with every relation reachable and the
 * contextual "+" prefilled; list-field back-references additionally get a
 * "choose existing" picker that links an EXISTING record — built in, do not
 * re-roll). Drag writes (onEventDrop/onCardMove) stay YOURS:
 * optimistic setter first, PATCH in background, undoToast with counter-write.
 *
 * Overlay content per entity (the host renders these — you never compose
 * Details blocks yourself):
 *   teams: team_name, beschreibung  ·  ← mitarbeitende (list + contextual +)
 *   mitarbeitende: vorname, nachname, email, team, erfahrungsstufe, rolle, eintrittsdatum, aktiv  ·  → teams · ← arbeitszeitkalender (list + contextual +) · ← projektquoten (list + contextual +) · ← abwesenheiten (list + contextual +) · ← buchungen (list + contextual +) · ← ist_leistungen (list + contextual +) · ← planstaende (list + contextual +)
 *   arbeitszeitkalender: mitarbeiter, gueltig_ab, wochenstunden, stunden_montag, stunden_dienstag, stunden_mittwoch, stunden_donnerstag, stunden_freitag, …  ·  → mitarbeitende
 *   projektquoten: mitarbeiter, quote_prozent, gueltig_von, gueltig_bis  ·  → mitarbeitende
 *   abwesenheiten: mitarbeiter, art, von, bis, stunden_pro_tag, bemerkung  ·  → mitarbeitende
 *   feiertage: datum, bezeichnung, region
 *   kunden: firmenname, ansprech_vorname, ansprech_nachname, email, zahlungsziel_tage, erfahrungsabweichung_tage, begruendung, rechnungsrhythmus, …  ·  ← projekte (list + contextual +) · ← rechnungen (list + contextual +)
 *   projekte: bezeichnung, projektart, kunde, laufzeit_von, laufzeit_bis, waehrung, stundensatz, satz_gueltig_ab, …  ·  → kunden · ← buchungen (list + contextual +) · ← rechnungen (list + contextual +) · ← ist_leistungen (list + contextual +) · ← planstaende (list + contextual +)
 *   wechselkurse: von_waehrung, berichtswaehrung, kurs, stichtag, gueltig_ab
 *   buchungen: mitarbeiter, projekt, von, bis, gesamtstunden, verbindlichkeit, leistungsart, bemerkung  ·  → mitarbeitende · → projekte · ← tagesverteilung (list + contextual +)
 *   tagesverteilung: buchung, tag, stunden  ·  → buchungen
 *   rechnungen: projekt, kunde, rechnungsnummer, rechnungsdatum, faelligkeitsdatum, betrag, waehrung, status  ·  → projekte · → kunden · ← zahlungseingaenge (list + contextual +)
 *   zahlungseingaenge: rechnung, zahlungsdatum, betrag, waehrung  ·  → rechnungen
 *   ist_leistungen: mitarbeiter, projekt, leistungsdatum, ist_stunden, meldestatus  ·  → mitarbeitende · → projekte
 *   planstaende: stichtag, bezeichnung, mitarbeiter, projekt, zeitraum_von, zeitraum_bis, plan_stunden, plan_betrag, …  ·  → mitarbeitende · → projekte
 */
import { useState, useMemo, type ReactNode } from 'react';
import type { Teams, Mitarbeitende, Arbeitszeitkalender, Projektquoten, Abwesenheiten, Feiertage, Kunden, Projekte, Wechselkurse, Buchungen, Tagesverteilung, Rechnungen, Zahlungseingaenge, IstLeistungen, Planstaende } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { enrichMitarbeitende, enrichArbeitszeitkalender, enrichProjektquoten, enrichAbwesenheiten, enrichProjekte, enrichBuchungen, enrichTagesverteilung, enrichRechnungen, enrichZahlungseingaenge, enrichIstLeistungen, enrichPlanstaende } from '@/lib/enrich';
import type { EnrichedMitarbeitende, EnrichedArbeitszeitkalender, EnrichedProjektquoten, EnrichedAbwesenheiten, EnrichedProjekte, EnrichedBuchungen, EnrichedTagesverteilung, EnrichedRechnungen, EnrichedZahlungseingaenge, EnrichedIstLeistungen, EnrichedPlanstaende } from '@/types/enriched';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  useRecordOverlayStack, RecordOverlayHost, RecordHeader,
  type RecordOverlayStack,
} from '@/components/widgets/RecordView';
import { TeamsDialog, type TeamsDialogDefaults } from '@/components/dialogs/TeamsDialog';
import { TeamsDetails } from '@/components/details/TeamsDetails';
import { MitarbeitendeDialog, type MitarbeitendeDialogDefaults } from '@/components/dialogs/MitarbeitendeDialog';
import { MitarbeitendeDetails } from '@/components/details/MitarbeitendeDetails';
import { ArbeitszeitkalenderDialog, type ArbeitszeitkalenderDialogDefaults } from '@/components/dialogs/ArbeitszeitkalenderDialog';
import { ArbeitszeitkalenderDetails } from '@/components/details/ArbeitszeitkalenderDetails';
import { ProjektquotenDialog, type ProjektquotenDialogDefaults } from '@/components/dialogs/ProjektquotenDialog';
import { ProjektquotenDetails } from '@/components/details/ProjektquotenDetails';
import { AbwesenheitenDialog, type AbwesenheitenDialogDefaults } from '@/components/dialogs/AbwesenheitenDialog';
import { AbwesenheitenDetails } from '@/components/details/AbwesenheitenDetails';
import { FeiertageDialog, type FeiertageDialogDefaults } from '@/components/dialogs/FeiertageDialog';
import { FeiertageDetails } from '@/components/details/FeiertageDetails';
import { KundenDialog, type KundenDialogDefaults } from '@/components/dialogs/KundenDialog';
import { KundenDetails } from '@/components/details/KundenDetails';
import { ProjekteDialog, type ProjekteDialogDefaults } from '@/components/dialogs/ProjekteDialog';
import { ProjekteDetails } from '@/components/details/ProjekteDetails';
import { WechselkurseDialog, type WechselkurseDialogDefaults } from '@/components/dialogs/WechselkurseDialog';
import { WechselkurseDetails } from '@/components/details/WechselkurseDetails';
import { BuchungenDialog, type BuchungenDialogDefaults } from '@/components/dialogs/BuchungenDialog';
import { BuchungenDetails } from '@/components/details/BuchungenDetails';
import { TagesverteilungDialog, type TagesverteilungDialogDefaults } from '@/components/dialogs/TagesverteilungDialog';
import { TagesverteilungDetails } from '@/components/details/TagesverteilungDetails';
import { RechnungenDialog, type RechnungenDialogDefaults } from '@/components/dialogs/RechnungenDialog';
import { RechnungenDetails } from '@/components/details/RechnungenDetails';
import { ZahlungseingaengeDialog, type ZahlungseingaengeDialogDefaults } from '@/components/dialogs/ZahlungseingaengeDialog';
import { ZahlungseingaengeDetails } from '@/components/details/ZahlungseingaengeDetails';
import { IstLeistungenDialog, type IstLeistungenDialogDefaults } from '@/components/dialogs/IstLeistungenDialog';
import { IstLeistungenDetails } from '@/components/details/IstLeistungenDetails';
import { PlanstaendeDialog, type PlanstaendeDialogDefaults } from '@/components/dialogs/PlanstaendeDialog';
import { PlanstaendeDetails } from '@/components/details/PlanstaendeDetails';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { t, appLabel } from '@/i18n';
import { undoToast } from '@/lib/polish';
import { usePermissions } from '@/lib/permissions';
import { toast } from 'sonner';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import { displayNameOf, displayPart } from '@/lib/journey/rules';
import { formatDate } from '@/lib/formatters';

// The overlay union — one branch per entity, `record` typed the way the data
// flows: Enriched* where enrichment exists, the raw record type otherwise.
// The host resolves enrichment itself; pages pass raw records everywhere.
export type OverlayItem =
  | { type: 'teams'; record: Teams }
  | { type: 'mitarbeitende'; record: EnrichedMitarbeitende }
  | { type: 'arbeitszeitkalender'; record: EnrichedArbeitszeitkalender }
  | { type: 'projektquoten'; record: EnrichedProjektquoten }
  | { type: 'abwesenheiten'; record: EnrichedAbwesenheiten }
  | { type: 'feiertage'; record: Feiertage }
  | { type: 'kunden'; record: Kunden }
  | { type: 'projekte'; record: EnrichedProjekte }
  | { type: 'wechselkurse'; record: Wechselkurse }
  | { type: 'buchungen'; record: EnrichedBuchungen }
  | { type: 'tagesverteilung'; record: EnrichedTagesverteilung }
  | { type: 'rechnungen'; record: EnrichedRechnungen }
  | { type: 'zahlungseingaenge'; record: EnrichedZahlungseingaenge }
  | { type: 'istLeistungen'; record: EnrichedIstLeistungen }
  | { type: 'planstaende'; record: EnrichedPlanstaende };

/** The useDashboardData() return — pass it in, never re-fetch inside. */
export type EntityCrudData = ReturnType<typeof useDashboardData>;

export interface EntityCrudOptions {
  /** Per-type overlay footer — the record's next workflow step. */
  /** The action may return a sentence — the reason the step was NOT taken; the overlay shows it under the button. */
  footer?: (top: OverlayItem) => ReactNode | { label: ReactNode; onClick: () => void | string | Promise<void | string> } | undefined;
  placement?: 'side' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface EntityCrudApi<TRecord, TDefaults> {
  /** Open the create dialog, optionally prefilled (shape-tolerant defaults). */
  openCreate: (defaults?: TDefaults) => void;
  /** Open the edit dialog for a record (recordId + defaults are wired). */
  openEdit: (record: TRecord) => void;
  /** Open the record overlay (raw record is fine — enrichment resolved inside). */
  openDetail: (record: TRecord) => void;
  /** May the signed-in user create/change records of this list? (the
   *  platform's rights — show a „+ Neu“ only when true; openCreate/openEdit
   *  refuse with a notice otherwise). */
  canWrite: boolean;
}

export interface EntityCrud {
  /** The overlay stack for drills: push / pop / replace / close. */
  overlay: RecordOverlayStack<OverlayItem>;
  /** Render ONCE at the end of the page JSX — all dialogs + the overlay host. */
  surfaces: ReactNode;
  teams: EntityCrudApi<Teams, TeamsDialogDefaults>;
  mitarbeitende: EntityCrudApi<Mitarbeitende, MitarbeitendeDialogDefaults>;
  arbeitszeitkalender: EntityCrudApi<Arbeitszeitkalender, ArbeitszeitkalenderDialogDefaults>;
  projektquoten: EntityCrudApi<Projektquoten, ProjektquotenDialogDefaults>;
  abwesenheiten: EntityCrudApi<Abwesenheiten, AbwesenheitenDialogDefaults>;
  feiertage: EntityCrudApi<Feiertage, FeiertageDialogDefaults>;
  kunden: EntityCrudApi<Kunden, KundenDialogDefaults>;
  projekte: EntityCrudApi<Projekte, ProjekteDialogDefaults>;
  wechselkurse: EntityCrudApi<Wechselkurse, WechselkurseDialogDefaults>;
  buchungen: EntityCrudApi<Buchungen, BuchungenDialogDefaults>;
  tagesverteilung: EntityCrudApi<Tagesverteilung, TagesverteilungDialogDefaults>;
  rechnungen: EntityCrudApi<Rechnungen, RechnungenDialogDefaults>;
  zahlungseingaenge: EntityCrudApi<Zahlungseingaenge, ZahlungseingaengeDialogDefaults>;
  istLeistungen: EntityCrudApi<IstLeistungen, IstLeistungenDialogDefaults>;
  planstaende: EntityCrudApi<Planstaende, PlanstaendeDialogDefaults>;
  /** The display-ready array per entity: Enriched* where an enrich function
   *  exists, the raw array otherwise. One key per entity so no page has to
   *  know which is which. Reuse these; never re-enrich in the page. */
  enriched: { teams: Teams[]; mitarbeitende: EnrichedMitarbeitende[]; arbeitszeitkalender: EnrichedArbeitszeitkalender[]; projektquoten: EnrichedProjektquoten[]; abwesenheiten: EnrichedAbwesenheiten[]; feiertage: Feiertage[]; kunden: Kunden[]; projekte: EnrichedProjekte[]; wechselkurse: Wechselkurse[]; buchungen: EnrichedBuchungen[]; tagesverteilung: EnrichedTagesverteilung[]; rechnungen: EnrichedRechnungen[]; zahlungseingaenge: EnrichedZahlungseingaenge[]; istLeistungen: EnrichedIstLeistungen[]; planstaende: EnrichedPlanstaende[] };
}

export function useEntityCrud(data: EntityCrudData, options?: EntityCrudOptions): EntityCrud {
  const overlay = useRecordOverlayStack<OverlayItem>();
  // the platform's rights of the signed-in user (lib/permissions.ts) — unknown = allowed
  const perms = usePermissions();
  const refuse = () => { toast.error(t('perm_denied_title'), { description: t('perm_denied_desc') }); };
  const [teamsDialog, setTeamsDialog] = useState<{ defaults?: TeamsDialogDefaults; editing?: Teams } | null>(null);
  const [mitarbeitendeDialog, setMitarbeitendeDialog] = useState<{ defaults?: MitarbeitendeDialogDefaults; editing?: Mitarbeitende } | null>(null);
  const [arbeitszeitkalenderDialog, setArbeitszeitkalenderDialog] = useState<{ defaults?: ArbeitszeitkalenderDialogDefaults; editing?: Arbeitszeitkalender } | null>(null);
  const [projektquotenDialog, setProjektquotenDialog] = useState<{ defaults?: ProjektquotenDialogDefaults; editing?: Projektquoten } | null>(null);
  const [abwesenheitenDialog, setAbwesenheitenDialog] = useState<{ defaults?: AbwesenheitenDialogDefaults; editing?: Abwesenheiten } | null>(null);
  const [feiertageDialog, setFeiertageDialog] = useState<{ defaults?: FeiertageDialogDefaults; editing?: Feiertage } | null>(null);
  const [kundenDialog, setKundenDialog] = useState<{ defaults?: KundenDialogDefaults; editing?: Kunden } | null>(null);
  const [projekteDialog, setProjekteDialog] = useState<{ defaults?: ProjekteDialogDefaults; editing?: Projekte } | null>(null);
  const [wechselkurseDialog, setWechselkurseDialog] = useState<{ defaults?: WechselkurseDialogDefaults; editing?: Wechselkurse } | null>(null);
  const [buchungenDialog, setBuchungenDialog] = useState<{ defaults?: BuchungenDialogDefaults; editing?: Buchungen } | null>(null);
  const [tagesverteilungDialog, setTagesverteilungDialog] = useState<{ defaults?: TagesverteilungDialogDefaults; editing?: Tagesverteilung } | null>(null);
  const [rechnungenDialog, setRechnungenDialog] = useState<{ defaults?: RechnungenDialogDefaults; editing?: Rechnungen } | null>(null);
  const [zahlungseingaengeDialog, setZahlungseingaengeDialog] = useState<{ defaults?: ZahlungseingaengeDialogDefaults; editing?: Zahlungseingaenge } | null>(null);
  const [istLeistungenDialog, setIstLeistungenDialog] = useState<{ defaults?: IstLeistungenDialogDefaults; editing?: IstLeistungen } | null>(null);
  const [planstaendeDialog, setPlanstaendeDialog] = useState<{ defaults?: PlanstaendeDialogDefaults; editing?: Planstaende } | null>(null);
  const enrichedMitarbeitende = useMemo(() => enrichMitarbeitende(data.mitarbeitende, { teamsMap: data.teamsMap }), [data.mitarbeitende, data.teamsMap]);
  const enrichedArbeitszeitkalender = useMemo(() => enrichArbeitszeitkalender(data.arbeitszeitkalender, { mitarbeitendeMap: data.mitarbeitendeMap }), [data.arbeitszeitkalender, data.mitarbeitendeMap]);
  const enrichedProjektquoten = useMemo(() => enrichProjektquoten(data.projektquoten, { mitarbeitendeMap: data.mitarbeitendeMap }), [data.projektquoten, data.mitarbeitendeMap]);
  const enrichedAbwesenheiten = useMemo(() => enrichAbwesenheiten(data.abwesenheiten, { mitarbeitendeMap: data.mitarbeitendeMap }), [data.abwesenheiten, data.mitarbeitendeMap]);
  const enrichedProjekte = useMemo(() => enrichProjekte(data.projekte, { kundenMap: data.kundenMap }), [data.projekte, data.kundenMap]);
  const enrichedBuchungen = useMemo(() => enrichBuchungen(data.buchungen, { mitarbeitendeMap: data.mitarbeitendeMap, projekteMap: data.projekteMap }), [data.buchungen, data.mitarbeitendeMap, data.projekteMap]);
  const enrichedTagesverteilung = useMemo(() => enrichTagesverteilung(data.tagesverteilung, { buchungenMap: data.buchungenMap }), [data.tagesverteilung, data.buchungenMap]);
  const enrichedRechnungen = useMemo(() => enrichRechnungen(data.rechnungen, { projekteMap: data.projekteMap, kundenMap: data.kundenMap }), [data.rechnungen, data.projekteMap, data.kundenMap]);
  const enrichedZahlungseingaenge = useMemo(() => enrichZahlungseingaenge(data.zahlungseingaenge, { rechnungenMap: data.rechnungenMap }), [data.zahlungseingaenge, data.rechnungenMap]);
  const enrichedIstLeistungen = useMemo(() => enrichIstLeistungen(data.istLeistungen, { mitarbeitendeMap: data.mitarbeitendeMap, projekteMap: data.projekteMap }), [data.istLeistungen, data.mitarbeitendeMap, data.projekteMap]);
  const enrichedPlanstaende = useMemo(() => enrichPlanstaende(data.planstaende, { mitarbeitendeMap: data.mitarbeitendeMap, projekteMap: data.projekteMap }), [data.planstaende, data.mitarbeitendeMap, data.projekteMap]);

  function detailTeams(record: Teams, push = false) {
    const item: OverlayItem = { type: 'teams', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitTeams(fields: Teams['fields']) {
    const editing = teamsDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setTeams(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateTeam(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('teams')} — ${t('crud_updated')}`, async () => {
        data.setTeams(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateTeam(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('teams', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createTeam(fields);
      undoToast(`${appLabel('teams')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('teams', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailMitarbeitende(record: Mitarbeitende, push = false) {
    const rec = enrichedMitarbeitende.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'mitarbeitende', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitMitarbeitende(fields: Mitarbeitende['fields']) {
    const editing = mitarbeitendeDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setMitarbeitende(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateMitarbeitendeEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('mitarbeitende')} — ${t('crud_updated')}`, async () => {
        data.setMitarbeitende(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateMitarbeitendeEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('mitarbeitende', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createMitarbeitendeEntry(fields);
      undoToast(`${appLabel('mitarbeitende')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('mitarbeitende', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailArbeitszeitkalender(record: Arbeitszeitkalender, push = false) {
    const rec = enrichedArbeitszeitkalender.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'arbeitszeitkalender', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitArbeitszeitkalender(fields: Arbeitszeitkalender['fields']) {
    const editing = arbeitszeitkalenderDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setArbeitszeitkalender(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateArbeitszeitkalenderEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('arbeitszeitkalender')} — ${t('crud_updated')}`, async () => {
        data.setArbeitszeitkalender(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateArbeitszeitkalenderEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('arbeitszeitkalender', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createArbeitszeitkalenderEntry(fields);
      undoToast(`${appLabel('arbeitszeitkalender')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('arbeitszeitkalender', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailProjektquoten(record: Projektquoten, push = false) {
    const rec = enrichedProjektquoten.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'projektquoten', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitProjektquoten(fields: Projektquoten['fields']) {
    const editing = projektquotenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setProjektquoten(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateProjektquotenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('projektquoten')} — ${t('crud_updated')}`, async () => {
        data.setProjektquoten(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateProjektquotenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('projektquoten', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createProjektquotenEntry(fields);
      undoToast(`${appLabel('projektquoten')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('projektquoten', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailAbwesenheiten(record: Abwesenheiten, push = false) {
    const rec = enrichedAbwesenheiten.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'abwesenheiten', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitAbwesenheiten(fields: Abwesenheiten['fields']) {
    const editing = abwesenheitenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setAbwesenheiten(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateAbwesenheitenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('abwesenheiten')} — ${t('crud_updated')}`, async () => {
        data.setAbwesenheiten(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateAbwesenheitenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('abwesenheiten', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createAbwesenheitenEntry(fields);
      undoToast(`${appLabel('abwesenheiten')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('abwesenheiten', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailFeiertage(record: Feiertage, push = false) {
    const item: OverlayItem = { type: 'feiertage', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitFeiertage(fields: Feiertage['fields']) {
    const editing = feiertageDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setFeiertage(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateFeiertageEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('feiertage')} — ${t('crud_updated')}`, async () => {
        data.setFeiertage(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateFeiertageEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('feiertage', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createFeiertageEntry(fields);
      undoToast(`${appLabel('feiertage')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('feiertage', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailKunden(record: Kunden, push = false) {
    const item: OverlayItem = { type: 'kunden', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitKunden(fields: Kunden['fields']) {
    const editing = kundenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setKunden(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateKundenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('kunden')} — ${t('crud_updated')}`, async () => {
        data.setKunden(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateKundenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('kunden', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createKundenEntry(fields);
      undoToast(`${appLabel('kunden')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('kunden', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailProjekte(record: Projekte, push = false) {
    const rec = enrichedProjekte.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'projekte', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitProjekte(fields: Projekte['fields']) {
    const editing = projekteDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setProjekte(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateProjekteEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('projekte')} — ${t('crud_updated')}`, async () => {
        data.setProjekte(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateProjekteEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('projekte', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createProjekteEntry(fields);
      undoToast(`${appLabel('projekte')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('projekte', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailWechselkurse(record: Wechselkurse, push = false) {
    const item: OverlayItem = { type: 'wechselkurse', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitWechselkurse(fields: Wechselkurse['fields']) {
    const editing = wechselkurseDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setWechselkurse(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateWechselkurseEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('wechselkurse')} — ${t('crud_updated')}`, async () => {
        data.setWechselkurse(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateWechselkurseEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('wechselkurse', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createWechselkurseEntry(fields);
      undoToast(`${appLabel('wechselkurse')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('wechselkurse', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailBuchungen(record: Buchungen, push = false) {
    const rec = enrichedBuchungen.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'buchungen', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitBuchungen(fields: Buchungen['fields']) {
    const editing = buchungenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setBuchungen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateBuchungenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('buchungen')} — ${t('crud_updated')}`, async () => {
        data.setBuchungen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateBuchungenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('buchungen', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createBuchungenEntry(fields);
      undoToast(`${appLabel('buchungen')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('buchungen', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailTagesverteilung(record: Tagesverteilung, push = false) {
    const rec = enrichedTagesverteilung.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'tagesverteilung', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitTagesverteilung(fields: Tagesverteilung['fields']) {
    const editing = tagesverteilungDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setTagesverteilung(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateTagesverteilungEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('tagesverteilung')} — ${t('crud_updated')}`, async () => {
        data.setTagesverteilung(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateTagesverteilungEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('tagesverteilung', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createTagesverteilungEntry(fields);
      undoToast(`${appLabel('tagesverteilung')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('tagesverteilung', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailRechnungen(record: Rechnungen, push = false) {
    const rec = enrichedRechnungen.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'rechnungen', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitRechnungen(fields: Rechnungen['fields']) {
    const editing = rechnungenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setRechnungen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateRechnungenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('rechnungen')} — ${t('crud_updated')}`, async () => {
        data.setRechnungen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateRechnungenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('rechnungen', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createRechnungenEntry(fields);
      undoToast(`${appLabel('rechnungen')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('rechnungen', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailZahlungseingaenge(record: Zahlungseingaenge, push = false) {
    const rec = enrichedZahlungseingaenge.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'zahlungseingaenge', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitZahlungseingaenge(fields: Zahlungseingaenge['fields']) {
    const editing = zahlungseingaengeDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setZahlungseingaenge(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateZahlungseingaengeEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('zahlungseingaenge')} — ${t('crud_updated')}`, async () => {
        data.setZahlungseingaenge(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateZahlungseingaengeEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('zahlungseingaenge', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createZahlungseingaengeEntry(fields);
      undoToast(`${appLabel('zahlungseingaenge')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('zahlungseingaenge', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailIstLeistungen(record: IstLeistungen, push = false) {
    const rec = enrichedIstLeistungen.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'istLeistungen', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitIstLeistungen(fields: IstLeistungen['fields']) {
    const editing = istLeistungenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setIstLeistungen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateIstLeistungenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('ist_leistungen')} — ${t('crud_updated')}`, async () => {
        data.setIstLeistungen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateIstLeistungenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('ist_leistungen', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createIstLeistungenEntry(fields);
      undoToast(`${appLabel('ist_leistungen')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('ist_leistungen', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailPlanstaende(record: Planstaende, push = false) {
    const rec = enrichedPlanstaende.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'planstaende', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitPlanstaende(fields: Planstaende['fields']) {
    const editing = planstaendeDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setPlanstaende(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updatePlanstaendeEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('planstaende')} — ${t('crud_updated')}`, async () => {
        data.setPlanstaende(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updatePlanstaendeEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('planstaende', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createPlanstaendeEntry(fields);
      undoToast(`${appLabel('planstaende')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('planstaende', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  const surfaces = (
    <>
      <TeamsDialog
        open={teamsDialog !== null}
        onClose={() => setTeamsDialog(null)}
        onSubmit={submitTeams}
        defaultValues={teamsDialog?.defaults}
        recordId={teamsDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Teams']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Teams']}
      />
      <MitarbeitendeDialog
        open={mitarbeitendeDialog !== null}
        onClose={() => setMitarbeitendeDialog(null)}
        onSubmit={submitMitarbeitende}
        defaultValues={mitarbeitendeDialog?.defaults}
        recordId={mitarbeitendeDialog?.editing?.record_id}
        teamsList={data.teams}
        enablePhotoScan={AI_PHOTO_SCAN['Mitarbeitende']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Mitarbeitende']}
      />
      <ArbeitszeitkalenderDialog
        open={arbeitszeitkalenderDialog !== null}
        onClose={() => setArbeitszeitkalenderDialog(null)}
        onSubmit={submitArbeitszeitkalender}
        defaultValues={arbeitszeitkalenderDialog?.defaults}
        recordId={arbeitszeitkalenderDialog?.editing?.record_id}
        mitarbeitendeList={data.mitarbeitende}
        enablePhotoScan={AI_PHOTO_SCAN['Arbeitszeitkalender']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Arbeitszeitkalender']}
      />
      <ProjektquotenDialog
        open={projektquotenDialog !== null}
        onClose={() => setProjektquotenDialog(null)}
        onSubmit={submitProjektquoten}
        defaultValues={projektquotenDialog?.defaults}
        recordId={projektquotenDialog?.editing?.record_id}
        mitarbeitendeList={data.mitarbeitende}
        enablePhotoScan={AI_PHOTO_SCAN['Projektquoten']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Projektquoten']}
      />
      <AbwesenheitenDialog
        open={abwesenheitenDialog !== null}
        onClose={() => setAbwesenheitenDialog(null)}
        onSubmit={submitAbwesenheiten}
        defaultValues={abwesenheitenDialog?.defaults}
        recordId={abwesenheitenDialog?.editing?.record_id}
        mitarbeitendeList={data.mitarbeitende}
        enablePhotoScan={AI_PHOTO_SCAN['Abwesenheiten']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Abwesenheiten']}
      />
      <FeiertageDialog
        open={feiertageDialog !== null}
        onClose={() => setFeiertageDialog(null)}
        onSubmit={submitFeiertage}
        defaultValues={feiertageDialog?.defaults}
        recordId={feiertageDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Feiertage']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Feiertage']}
      />
      <KundenDialog
        open={kundenDialog !== null}
        onClose={() => setKundenDialog(null)}
        onSubmit={submitKunden}
        defaultValues={kundenDialog?.defaults}
        recordId={kundenDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Kunden']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Kunden']}
      />
      <ProjekteDialog
        open={projekteDialog !== null}
        onClose={() => setProjekteDialog(null)}
        onSubmit={submitProjekte}
        defaultValues={projekteDialog?.defaults}
        recordId={projekteDialog?.editing?.record_id}
        kundenList={data.kunden}
        enablePhotoScan={AI_PHOTO_SCAN['Projekte']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Projekte']}
      />
      <WechselkurseDialog
        open={wechselkurseDialog !== null}
        onClose={() => setWechselkurseDialog(null)}
        onSubmit={submitWechselkurse}
        defaultValues={wechselkurseDialog?.defaults}
        recordId={wechselkurseDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Wechselkurse']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Wechselkurse']}
      />
      <BuchungenDialog
        open={buchungenDialog !== null}
        onClose={() => setBuchungenDialog(null)}
        onSubmit={submitBuchungen}
        defaultValues={buchungenDialog?.defaults}
        recordId={buchungenDialog?.editing?.record_id}
        mitarbeitendeList={data.mitarbeitende}
        projekteList={data.projekte}
        enablePhotoScan={AI_PHOTO_SCAN['Buchungen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Buchungen']}
      />
      <TagesverteilungDialog
        open={tagesverteilungDialog !== null}
        onClose={() => setTagesverteilungDialog(null)}
        onSubmit={submitTagesverteilung}
        defaultValues={tagesverteilungDialog?.defaults}
        recordId={tagesverteilungDialog?.editing?.record_id}
        buchungenList={data.buchungen}
        enablePhotoScan={AI_PHOTO_SCAN['Tagesverteilung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Tagesverteilung']}
      />
      <RechnungenDialog
        open={rechnungenDialog !== null}
        onClose={() => setRechnungenDialog(null)}
        onSubmit={submitRechnungen}
        defaultValues={rechnungenDialog?.defaults}
        recordId={rechnungenDialog?.editing?.record_id}
        projekteList={data.projekte}
        kundenList={data.kunden}
        enablePhotoScan={AI_PHOTO_SCAN['Rechnungen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Rechnungen']}
      />
      <ZahlungseingaengeDialog
        open={zahlungseingaengeDialog !== null}
        onClose={() => setZahlungseingaengeDialog(null)}
        onSubmit={submitZahlungseingaenge}
        defaultValues={zahlungseingaengeDialog?.defaults}
        recordId={zahlungseingaengeDialog?.editing?.record_id}
        rechnungenList={data.rechnungen}
        enablePhotoScan={AI_PHOTO_SCAN['Zahlungseingaenge']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Zahlungseingaenge']}
      />
      <IstLeistungenDialog
        open={istLeistungenDialog !== null}
        onClose={() => setIstLeistungenDialog(null)}
        onSubmit={submitIstLeistungen}
        defaultValues={istLeistungenDialog?.defaults}
        recordId={istLeistungenDialog?.editing?.record_id}
        mitarbeitendeList={data.mitarbeitende}
        projekteList={data.projekte}
        enablePhotoScan={AI_PHOTO_SCAN['IstLeistungen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['IstLeistungen']}
      />
      <PlanstaendeDialog
        open={planstaendeDialog !== null}
        onClose={() => setPlanstaendeDialog(null)}
        onSubmit={submitPlanstaende}
        defaultValues={planstaendeDialog?.defaults}
        recordId={planstaendeDialog?.editing?.record_id}
        mitarbeitendeList={data.mitarbeitende}
        projekteList={data.projekte}
        enablePhotoScan={AI_PHOTO_SCAN['Planstaende']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Planstaende']}
      />
      <RecordOverlayHost
        overlay={overlay}
        placement={options?.placement}
        size={options?.size}
        footer={options?.footer}
        render={(top) => {
          if (top.type === 'teams') {
            return (
              <>
                <RecordHeader title={displayNameOf('teams', top.record.fields as Record<string, unknown>) || appLabel('teams')} subtitle={undefined} />
                <TeamsDetails
                  record={top.record}
                  mitarbeitendeList={data.mitarbeitende}
                  onOpenMitarbeitende={(r) => detailMitarbeitende(r, true)}
                  onAddMitarbeitende={perms.canWrite('mitarbeitende') ? () => setMitarbeitendeDialog({ defaults: { team: createRecordUrl(APP_IDS.TEAMS, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'mitarbeitende') {
            return (
              <>
                <RecordHeader title={displayNameOf('mitarbeitende', top.record.fields as Record<string, unknown>) || appLabel('mitarbeitende')} subtitle={top.record.fields.eintrittsdatum ? formatDate(top.record.fields.eintrittsdatum) : undefined} />
                <MitarbeitendeDetails
                  record={top.record}
                  teamsList={data.teams}
                  onOpenTeams={(r) => detailTeams(r, true)}
                  arbeitszeitkalenderList={data.arbeitszeitkalender}
                  onOpenArbeitszeitkalender={(r) => detailArbeitszeitkalender(r, true)}
                  onAddArbeitszeitkalender={perms.canWrite('arbeitszeitkalender') ? () => setArbeitszeitkalenderDialog({ defaults: { mitarbeiter: createRecordUrl(APP_IDS.MITARBEITENDE, top.record.record_id) } }) : undefined}
                  projektquotenList={data.projektquoten}
                  onOpenProjektquoten={(r) => detailProjektquoten(r, true)}
                  onAddProjektquoten={perms.canWrite('projektquoten') ? () => setProjektquotenDialog({ defaults: { mitarbeiter: createRecordUrl(APP_IDS.MITARBEITENDE, top.record.record_id) } }) : undefined}
                  abwesenheitenList={data.abwesenheiten}
                  onOpenAbwesenheiten={(r) => detailAbwesenheiten(r, true)}
                  onAddAbwesenheiten={perms.canWrite('abwesenheiten') ? () => setAbwesenheitenDialog({ defaults: { mitarbeiter: createRecordUrl(APP_IDS.MITARBEITENDE, top.record.record_id) } }) : undefined}
                  buchungenList={data.buchungen}
                  onOpenBuchungen={(r) => detailBuchungen(r, true)}
                  onAddBuchungen={perms.canWrite('buchungen') ? () => setBuchungenDialog({ defaults: { mitarbeiter: createRecordUrl(APP_IDS.MITARBEITENDE, top.record.record_id) } }) : undefined}
                  istLeistungenList={data.istLeistungen}
                  onOpenIstLeistungen={(r) => detailIstLeistungen(r, true)}
                  onAddIstLeistungen={perms.canWrite('ist_leistungen') ? () => setIstLeistungenDialog({ defaults: { mitarbeiter: createRecordUrl(APP_IDS.MITARBEITENDE, top.record.record_id) } }) : undefined}
                  planstaendeList={data.planstaende}
                  onOpenPlanstaende={(r) => detailPlanstaende(r, true)}
                  onAddPlanstaende={perms.canWrite('planstaende') ? () => setPlanstaendeDialog({ defaults: { mitarbeiter: createRecordUrl(APP_IDS.MITARBEITENDE, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'arbeitszeitkalender') {
            return (
              <>
                <RecordHeader title={displayNameOf('arbeitszeitkalender', top.record.fields as Record<string, unknown>) || appLabel('arbeitszeitkalender')} subtitle={undefined} />
                <ArbeitszeitkalenderDetails
                  record={top.record}
                  mitarbeitendeList={data.mitarbeitende}
                  onOpenMitarbeitende={(r) => detailMitarbeitende(r, true)}
                />
              </>
            );
          }
          if (top.type === 'projektquoten') {
            return (
              <>
                <RecordHeader title={displayNameOf('projektquoten', top.record.fields as Record<string, unknown>) || appLabel('projektquoten')} subtitle={top.record.fields.gueltig_bis ? formatDate(top.record.fields.gueltig_bis) : undefined} />
                <ProjektquotenDetails
                  record={top.record}
                  mitarbeitendeList={data.mitarbeitende}
                  onOpenMitarbeitende={(r) => detailMitarbeitende(r, true)}
                />
              </>
            );
          }
          if (top.type === 'abwesenheiten') {
            return (
              <>
                <RecordHeader title={displayNameOf('abwesenheiten', top.record.fields as Record<string, unknown>) || appLabel('abwesenheiten')} subtitle={top.record.fields.von ? formatDate(top.record.fields.von) : undefined} />
                <AbwesenheitenDetails
                  record={top.record}
                  mitarbeitendeList={data.mitarbeitende}
                  onOpenMitarbeitende={(r) => detailMitarbeitende(r, true)}
                />
              </>
            );
          }
          if (top.type === 'feiertage') {
            return (
              <>
                <RecordHeader title={displayNameOf('feiertage', top.record.fields as Record<string, unknown>) || appLabel('feiertage')} subtitle={top.record.fields.datum ? formatDate(top.record.fields.datum) : undefined} />
                <FeiertageDetails
                  record={top.record}
                />
              </>
            );
          }
          if (top.type === 'kunden') {
            return (
              <>
                <RecordHeader title={displayNameOf('kunden', top.record.fields as Record<string, unknown>) || appLabel('kunden')} subtitle={undefined} />
                <KundenDetails
                  record={top.record}
                  projekteList={data.projekte}
                  onOpenProjekte={(r) => detailProjekte(r, true)}
                  onAddProjekte={perms.canWrite('projekte') ? () => setProjekteDialog({ defaults: { kunde: createRecordUrl(APP_IDS.KUNDEN, top.record.record_id) } }) : undefined}
                  rechnungenList={data.rechnungen}
                  onOpenRechnungen={(r) => detailRechnungen(r, true)}
                  onAddRechnungen={perms.canWrite('rechnungen') ? () => setRechnungenDialog({ defaults: { kunde: createRecordUrl(APP_IDS.KUNDEN, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'projekte') {
            return (
              <>
                <RecordHeader title={displayNameOf('projekte', top.record.fields as Record<string, unknown>) || appLabel('projekte')} subtitle={top.record.fields.laufzeit_von ? formatDate(top.record.fields.laufzeit_von) : undefined} />
                <ProjekteDetails
                  record={top.record}
                  kundenList={data.kunden}
                  onOpenKunden={(r) => detailKunden(r, true)}
                  buchungenList={data.buchungen}
                  onOpenBuchungen={(r) => detailBuchungen(r, true)}
                  onAddBuchungen={perms.canWrite('buchungen') ? () => setBuchungenDialog({ defaults: { projekt: createRecordUrl(APP_IDS.PROJEKTE, top.record.record_id) } }) : undefined}
                  rechnungenList={data.rechnungen}
                  onOpenRechnungen={(r) => detailRechnungen(r, true)}
                  onAddRechnungen={perms.canWrite('rechnungen') ? () => setRechnungenDialog({ defaults: { projekt: createRecordUrl(APP_IDS.PROJEKTE, top.record.record_id) } }) : undefined}
                  istLeistungenList={data.istLeistungen}
                  onOpenIstLeistungen={(r) => detailIstLeistungen(r, true)}
                  onAddIstLeistungen={perms.canWrite('ist_leistungen') ? () => setIstLeistungenDialog({ defaults: { projekt: createRecordUrl(APP_IDS.PROJEKTE, top.record.record_id) } }) : undefined}
                  planstaendeList={data.planstaende}
                  onOpenPlanstaende={(r) => detailPlanstaende(r, true)}
                  onAddPlanstaende={perms.canWrite('planstaende') ? () => setPlanstaendeDialog({ defaults: { projekt: createRecordUrl(APP_IDS.PROJEKTE, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'wechselkurse') {
            return (
              <>
                <RecordHeader title={displayNameOf('wechselkurse', top.record.fields as Record<string, unknown>) || appLabel('wechselkurse')} subtitle={top.record.fields.stichtag ? formatDate(top.record.fields.stichtag) : undefined} />
                <WechselkurseDetails
                  record={top.record}
                />
              </>
            );
          }
          if (top.type === 'buchungen') {
            return (
              <>
                <RecordHeader title={displayNameOf('buchungen', top.record.fields as Record<string, unknown>) || appLabel('buchungen')} subtitle={top.record.fields.von ? formatDate(top.record.fields.von) : undefined} />
                <BuchungenDetails
                  record={top.record}
                  mitarbeitendeList={data.mitarbeitende}
                  onOpenMitarbeitende={(r) => detailMitarbeitende(r, true)}
                  projekteList={data.projekte}
                  onOpenProjekte={(r) => detailProjekte(r, true)}
                  tagesverteilungList={data.tagesverteilung}
                  onOpenTagesverteilung={(r) => detailTagesverteilung(r, true)}
                  onAddTagesverteilung={perms.canWrite('tagesverteilung') ? () => setTagesverteilungDialog({ defaults: { buchung: createRecordUrl(APP_IDS.BUCHUNGEN, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'tagesverteilung') {
            return (
              <>
                <RecordHeader title={displayNameOf('tagesverteilung', top.record.fields as Record<string, unknown>) || appLabel('tagesverteilung')} subtitle={undefined} />
                <TagesverteilungDetails
                  record={top.record}
                  buchungenList={data.buchungen}
                  onOpenBuchungen={(r) => detailBuchungen(r, true)}
                />
              </>
            );
          }
          if (top.type === 'rechnungen') {
            return (
              <>
                <RecordHeader title={displayNameOf('rechnungen', top.record.fields as Record<string, unknown>) || appLabel('rechnungen')} subtitle={top.record.fields.rechnungsdatum ? formatDate(top.record.fields.rechnungsdatum) : undefined} />
                <RechnungenDetails
                  record={top.record}
                  projekteList={data.projekte}
                  onOpenProjekte={(r) => detailProjekte(r, true)}
                  kundenList={data.kunden}
                  onOpenKunden={(r) => detailKunden(r, true)}
                  zahlungseingaengeList={data.zahlungseingaenge}
                  onOpenZahlungseingaenge={(r) => detailZahlungseingaenge(r, true)}
                  onAddZahlungseingaenge={perms.canWrite('zahlungseingaenge') ? () => setZahlungseingaengeDialog({ defaults: { rechnung: createRecordUrl(APP_IDS.RECHNUNGEN, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'zahlungseingaenge') {
            return (
              <>
                <RecordHeader title={displayNameOf('zahlungseingaenge', top.record.fields as Record<string, unknown>) || appLabel('zahlungseingaenge')} subtitle={top.record.fields.zahlungsdatum ? formatDate(top.record.fields.zahlungsdatum) : undefined} />
                <ZahlungseingaengeDetails
                  record={top.record}
                  rechnungenList={data.rechnungen}
                  onOpenRechnungen={(r) => detailRechnungen(r, true)}
                />
              </>
            );
          }
          if (top.type === 'istLeistungen') {
            return (
              <>
                <RecordHeader title={displayNameOf('ist_leistungen', top.record.fields as Record<string, unknown>) || appLabel('ist_leistungen')} subtitle={top.record.fields.leistungsdatum ? formatDate(top.record.fields.leistungsdatum) : undefined} />
                <IstLeistungenDetails
                  record={top.record}
                  mitarbeitendeList={data.mitarbeitende}
                  onOpenMitarbeitende={(r) => detailMitarbeitende(r, true)}
                  projekteList={data.projekte}
                  onOpenProjekte={(r) => detailProjekte(r, true)}
                />
              </>
            );
          }
          if (top.type === 'planstaende') {
            return (
              <>
                <RecordHeader title={displayNameOf('planstaende', top.record.fields as Record<string, unknown>) || appLabel('planstaende')} subtitle={top.record.fields.stichtag ? formatDate(top.record.fields.stichtag) : undefined} />
                <PlanstaendeDetails
                  record={top.record}
                  mitarbeitendeList={data.mitarbeitende}
                  onOpenMitarbeitende={(r) => detailMitarbeitende(r, true)}
                  projekteList={data.projekte}
                  onOpenProjekte={(r) => detailProjekte(r, true)}
                />
              </>
            );
          }
          return null;
        }}
        canEdit={(top) => {
          if (top.type === 'teams') return perms.canWrite('teams');
          if (top.type === 'mitarbeitende') return perms.canWrite('mitarbeitende');
          if (top.type === 'arbeitszeitkalender') return perms.canWrite('arbeitszeitkalender');
          if (top.type === 'projektquoten') return perms.canWrite('projektquoten');
          if (top.type === 'abwesenheiten') return perms.canWrite('abwesenheiten');
          if (top.type === 'feiertage') return perms.canWrite('feiertage');
          if (top.type === 'kunden') return perms.canWrite('kunden');
          if (top.type === 'projekte') return perms.canWrite('projekte');
          if (top.type === 'wechselkurse') return perms.canWrite('wechselkurse');
          if (top.type === 'buchungen') return perms.canWrite('buchungen');
          if (top.type === 'tagesverteilung') return perms.canWrite('tagesverteilung');
          if (top.type === 'rechnungen') return perms.canWrite('rechnungen');
          if (top.type === 'zahlungseingaenge') return perms.canWrite('zahlungseingaenge');
          if (top.type === 'istLeistungen') return perms.canWrite('ist_leistungen');
          if (top.type === 'planstaende') return perms.canWrite('planstaende');
          return true;
        }}
        onEdit={(top) => {
          overlay.close();
          if (top.type === 'teams') setTeamsDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'mitarbeitende') setMitarbeitendeDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'arbeitszeitkalender') setArbeitszeitkalenderDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'projektquoten') setProjektquotenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'abwesenheiten') setAbwesenheitenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'feiertage') setFeiertageDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'kunden') setKundenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'projekte') setProjekteDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'wechselkurse') setWechselkurseDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'buchungen') setBuchungenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'tagesverteilung') setTagesverteilungDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'rechnungen') setRechnungenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'zahlungseingaenge') setZahlungseingaengeDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'istLeistungen') setIstLeistungenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'planstaende') setPlanstaendeDialog({ editing: top.record, defaults: top.record.fields });
        }}
      />
    </>
  );

  return {
    overlay,
    surfaces,
    teams: {
      openCreate: (defaults?: TeamsDialogDefaults) => (perms.canWrite('teams') ? setTeamsDialog({ defaults }) : refuse()),
      openEdit: (record: Teams) => (perms.canWrite('teams') ? setTeamsDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Teams) => detailTeams(record, false),
      canWrite: perms.canWrite('teams'),
    },
    mitarbeitende: {
      openCreate: (defaults?: MitarbeitendeDialogDefaults) => (perms.canWrite('mitarbeitende') ? setMitarbeitendeDialog({ defaults }) : refuse()),
      openEdit: (record: Mitarbeitende) => (perms.canWrite('mitarbeitende') ? setMitarbeitendeDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Mitarbeitende) => detailMitarbeitende(record, false),
      canWrite: perms.canWrite('mitarbeitende'),
    },
    arbeitszeitkalender: {
      openCreate: (defaults?: ArbeitszeitkalenderDialogDefaults) => (perms.canWrite('arbeitszeitkalender') ? setArbeitszeitkalenderDialog({ defaults }) : refuse()),
      openEdit: (record: Arbeitszeitkalender) => (perms.canWrite('arbeitszeitkalender') ? setArbeitszeitkalenderDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Arbeitszeitkalender) => detailArbeitszeitkalender(record, false),
      canWrite: perms.canWrite('arbeitszeitkalender'),
    },
    projektquoten: {
      openCreate: (defaults?: ProjektquotenDialogDefaults) => (perms.canWrite('projektquoten') ? setProjektquotenDialog({ defaults }) : refuse()),
      openEdit: (record: Projektquoten) => (perms.canWrite('projektquoten') ? setProjektquotenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Projektquoten) => detailProjektquoten(record, false),
      canWrite: perms.canWrite('projektquoten'),
    },
    abwesenheiten: {
      openCreate: (defaults?: AbwesenheitenDialogDefaults) => (perms.canWrite('abwesenheiten') ? setAbwesenheitenDialog({ defaults }) : refuse()),
      openEdit: (record: Abwesenheiten) => (perms.canWrite('abwesenheiten') ? setAbwesenheitenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Abwesenheiten) => detailAbwesenheiten(record, false),
      canWrite: perms.canWrite('abwesenheiten'),
    },
    feiertage: {
      openCreate: (defaults?: FeiertageDialogDefaults) => (perms.canWrite('feiertage') ? setFeiertageDialog({ defaults }) : refuse()),
      openEdit: (record: Feiertage) => (perms.canWrite('feiertage') ? setFeiertageDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Feiertage) => detailFeiertage(record, false),
      canWrite: perms.canWrite('feiertage'),
    },
    kunden: {
      openCreate: (defaults?: KundenDialogDefaults) => (perms.canWrite('kunden') ? setKundenDialog({ defaults }) : refuse()),
      openEdit: (record: Kunden) => (perms.canWrite('kunden') ? setKundenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Kunden) => detailKunden(record, false),
      canWrite: perms.canWrite('kunden'),
    },
    projekte: {
      openCreate: (defaults?: ProjekteDialogDefaults) => (perms.canWrite('projekte') ? setProjekteDialog({ defaults }) : refuse()),
      openEdit: (record: Projekte) => (perms.canWrite('projekte') ? setProjekteDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Projekte) => detailProjekte(record, false),
      canWrite: perms.canWrite('projekte'),
    },
    wechselkurse: {
      openCreate: (defaults?: WechselkurseDialogDefaults) => (perms.canWrite('wechselkurse') ? setWechselkurseDialog({ defaults }) : refuse()),
      openEdit: (record: Wechselkurse) => (perms.canWrite('wechselkurse') ? setWechselkurseDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Wechselkurse) => detailWechselkurse(record, false),
      canWrite: perms.canWrite('wechselkurse'),
    },
    buchungen: {
      openCreate: (defaults?: BuchungenDialogDefaults) => (perms.canWrite('buchungen') ? setBuchungenDialog({ defaults }) : refuse()),
      openEdit: (record: Buchungen) => (perms.canWrite('buchungen') ? setBuchungenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Buchungen) => detailBuchungen(record, false),
      canWrite: perms.canWrite('buchungen'),
    },
    tagesverteilung: {
      openCreate: (defaults?: TagesverteilungDialogDefaults) => (perms.canWrite('tagesverteilung') ? setTagesverteilungDialog({ defaults }) : refuse()),
      openEdit: (record: Tagesverteilung) => (perms.canWrite('tagesverteilung') ? setTagesverteilungDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Tagesverteilung) => detailTagesverteilung(record, false),
      canWrite: perms.canWrite('tagesverteilung'),
    },
    rechnungen: {
      openCreate: (defaults?: RechnungenDialogDefaults) => (perms.canWrite('rechnungen') ? setRechnungenDialog({ defaults }) : refuse()),
      openEdit: (record: Rechnungen) => (perms.canWrite('rechnungen') ? setRechnungenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Rechnungen) => detailRechnungen(record, false),
      canWrite: perms.canWrite('rechnungen'),
    },
    zahlungseingaenge: {
      openCreate: (defaults?: ZahlungseingaengeDialogDefaults) => (perms.canWrite('zahlungseingaenge') ? setZahlungseingaengeDialog({ defaults }) : refuse()),
      openEdit: (record: Zahlungseingaenge) => (perms.canWrite('zahlungseingaenge') ? setZahlungseingaengeDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Zahlungseingaenge) => detailZahlungseingaenge(record, false),
      canWrite: perms.canWrite('zahlungseingaenge'),
    },
    istLeistungen: {
      openCreate: (defaults?: IstLeistungenDialogDefaults) => (perms.canWrite('ist_leistungen') ? setIstLeistungenDialog({ defaults }) : refuse()),
      openEdit: (record: IstLeistungen) => (perms.canWrite('ist_leistungen') ? setIstLeistungenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: IstLeistungen) => detailIstLeistungen(record, false),
      canWrite: perms.canWrite('ist_leistungen'),
    },
    planstaende: {
      openCreate: (defaults?: PlanstaendeDialogDefaults) => (perms.canWrite('planstaende') ? setPlanstaendeDialog({ defaults }) : refuse()),
      openEdit: (record: Planstaende) => (perms.canWrite('planstaende') ? setPlanstaendeDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Planstaende) => detailPlanstaende(record, false),
      canWrite: perms.canWrite('planstaende'),
    },
    enriched: { teams: data.teams, mitarbeitende: enrichedMitarbeitende, arbeitszeitkalender: enrichedArbeitszeitkalender, projektquoten: enrichedProjektquoten, abwesenheiten: enrichedAbwesenheiten, feiertage: data.feiertage, kunden: data.kunden, projekte: enrichedProjekte, wechselkurse: data.wechselkurse, buchungen: enrichedBuchungen, tagesverteilung: enrichedTagesverteilung, rechnungen: enrichedRechnungen, zahlungseingaenge: enrichedZahlungseingaenge, istLeistungen: enrichedIstLeistungen, planstaende: enrichedPlanstaende },
  };
}
