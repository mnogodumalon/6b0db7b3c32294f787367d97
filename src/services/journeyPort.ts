/**
 * The INTERNAL door of the journey port — authenticated, via LivingAppsService.
 * GENERATED: one lister and one creator per entity. Do not edit.
 *
 *   import { servicePort } from '@/services/journeyPort';
 *
 * Intent pages hand this to `useJourneySubmit` and to shared step blocks. It
 * exposes only list · create · ref — the public subset — so a step written
 * against it also runs on a public page. Undo, edit and delete stay on the
 * page itself (LivingAppsService), never inside a shared step.
 */
import { LivingAppsService, createRecordUrl, type RecordQuery } from '@/services/livingAppsService';
import { toWirePayload, type InternalJourneyPort, type JourneyRecord } from '@/lib/journey/port';
import { buildSearchFilter, byIdFilter, combineFilters } from '@/lib/journey/search';
import type { EntityKey } from '@/lib/journey/rules';

type RawRecord = { record_id: string; fields: Record<string, unknown>; createdat?: string | null };
type RawMutation = { record_id: string; fields?: Record<string, unknown>; created_at?: string | null };

const listers: Record<EntityKey, () => Promise<RawRecord[]>> = {
  'teams': () => LivingAppsService.getTeams() as Promise<RawRecord[]>,
  'mitarbeitende': () => LivingAppsService.getMitarbeitende() as Promise<RawRecord[]>,
  'arbeitszeitkalender': () => LivingAppsService.getArbeitszeitkalender() as Promise<RawRecord[]>,
  'projektquoten': () => LivingAppsService.getProjektquoten() as Promise<RawRecord[]>,
  'abwesenheiten': () => LivingAppsService.getAbwesenheiten() as Promise<RawRecord[]>,
  'feiertage': () => LivingAppsService.getFeiertage() as Promise<RawRecord[]>,
  'kunden': () => LivingAppsService.getKunden() as Promise<RawRecord[]>,
  'projekte': () => LivingAppsService.getProjekte() as Promise<RawRecord[]>,
  'wechselkurse': () => LivingAppsService.getWechselkurse() as Promise<RawRecord[]>,
  'buchungen': () => LivingAppsService.getBuchungen() as Promise<RawRecord[]>,
  'tagesverteilung': () => LivingAppsService.getTagesverteilung() as Promise<RawRecord[]>,
  'rechnungen': () => LivingAppsService.getRechnungen() as Promise<RawRecord[]>,
  'zahlungseingaenge': () => LivingAppsService.getZahlungseingaenge() as Promise<RawRecord[]>,
  'ist_leistungen': () => LivingAppsService.getIstLeistungen() as Promise<RawRecord[]>,
  'planstaende': () => LivingAppsService.getPlanstaende() as Promise<RawRecord[]>,
};

/** The query/count half — the REST parameters the plain listers never send. */
const queriers: Record<EntityKey, (q: RecordQuery) => Promise<RawRecord[]>> = {
  'teams': q => LivingAppsService.queryTeams(q) as Promise<RawRecord[]>,
  'mitarbeitende': q => LivingAppsService.queryMitarbeitende(q) as Promise<RawRecord[]>,
  'arbeitszeitkalender': q => LivingAppsService.queryArbeitszeitkalender(q) as Promise<RawRecord[]>,
  'projektquoten': q => LivingAppsService.queryProjektquoten(q) as Promise<RawRecord[]>,
  'abwesenheiten': q => LivingAppsService.queryAbwesenheiten(q) as Promise<RawRecord[]>,
  'feiertage': q => LivingAppsService.queryFeiertage(q) as Promise<RawRecord[]>,
  'kunden': q => LivingAppsService.queryKunden(q) as Promise<RawRecord[]>,
  'projekte': q => LivingAppsService.queryProjekte(q) as Promise<RawRecord[]>,
  'wechselkurse': q => LivingAppsService.queryWechselkurse(q) as Promise<RawRecord[]>,
  'buchungen': q => LivingAppsService.queryBuchungen(q) as Promise<RawRecord[]>,
  'tagesverteilung': q => LivingAppsService.queryTagesverteilung(q) as Promise<RawRecord[]>,
  'rechnungen': q => LivingAppsService.queryRechnungen(q) as Promise<RawRecord[]>,
  'zahlungseingaenge': q => LivingAppsService.queryZahlungseingaenge(q) as Promise<RawRecord[]>,
  'ist_leistungen': q => LivingAppsService.queryIstLeistungen(q) as Promise<RawRecord[]>,
  'planstaende': q => LivingAppsService.queryPlanstaende(q) as Promise<RawRecord[]>,
};

const counters: Record<EntityKey, (filter?: string, signal?: AbortSignal) => Promise<number>> = {
  'teams': (filter, signal) => LivingAppsService.countTeams(filter, signal),
  'mitarbeitende': (filter, signal) => LivingAppsService.countMitarbeitende(filter, signal),
  'arbeitszeitkalender': (filter, signal) => LivingAppsService.countArbeitszeitkalender(filter, signal),
  'projektquoten': (filter, signal) => LivingAppsService.countProjektquoten(filter, signal),
  'abwesenheiten': (filter, signal) => LivingAppsService.countAbwesenheiten(filter, signal),
  'feiertage': (filter, signal) => LivingAppsService.countFeiertage(filter, signal),
  'kunden': (filter, signal) => LivingAppsService.countKunden(filter, signal),
  'projekte': (filter, signal) => LivingAppsService.countProjekte(filter, signal),
  'wechselkurse': (filter, signal) => LivingAppsService.countWechselkurse(filter, signal),
  'buchungen': (filter, signal) => LivingAppsService.countBuchungen(filter, signal),
  'tagesverteilung': (filter, signal) => LivingAppsService.countTagesverteilung(filter, signal),
  'rechnungen': (filter, signal) => LivingAppsService.countRechnungen(filter, signal),
  'zahlungseingaenge': (filter, signal) => LivingAppsService.countZahlungseingaenge(filter, signal),
  'ist_leistungen': (filter, signal) => LivingAppsService.countIstLeistungen(filter, signal),
  'planstaende': (filter, signal) => LivingAppsService.countPlanstaende(filter, signal),
};

const creators: Record<EntityKey, (fields: Record<string, unknown>) => Promise<RawMutation>> = {
  'teams': fields => LivingAppsService.createTeam(fields as never),
  'mitarbeitende': fields => LivingAppsService.createMitarbeitendeEntry(fields as never),
  'arbeitszeitkalender': fields => LivingAppsService.createArbeitszeitkalenderEntry(fields as never),
  'projektquoten': fields => LivingAppsService.createProjektquotenEntry(fields as never),
  'abwesenheiten': fields => LivingAppsService.createAbwesenheitenEntry(fields as never),
  'feiertage': fields => LivingAppsService.createFeiertageEntry(fields as never),
  'kunden': fields => LivingAppsService.createKundenEntry(fields as never),
  'projekte': fields => LivingAppsService.createProjekteEntry(fields as never),
  'wechselkurse': fields => LivingAppsService.createWechselkurseEntry(fields as never),
  'buchungen': fields => LivingAppsService.createBuchungenEntry(fields as never),
  'tagesverteilung': fields => LivingAppsService.createTagesverteilungEntry(fields as never),
  'rechnungen': fields => LivingAppsService.createRechnungenEntry(fields as never),
  'zahlungseingaenge': fields => LivingAppsService.createZahlungseingaengeEntry(fields as never),
  'ist_leistungen': fields => LivingAppsService.createIstLeistungenEntry(fields as never),
  'planstaende': fields => LivingAppsService.createPlanstaendeEntry(fields as never),
};

const updaters: Record<EntityKey, (id: string, fields: Record<string, unknown>) => Promise<RawMutation>> = {
  'teams': (id, fields) => LivingAppsService.updateTeam(id, fields as never),
  'mitarbeitende': (id, fields) => LivingAppsService.updateMitarbeitendeEntry(id, fields as never),
  'arbeitszeitkalender': (id, fields) => LivingAppsService.updateArbeitszeitkalenderEntry(id, fields as never),
  'projektquoten': (id, fields) => LivingAppsService.updateProjektquotenEntry(id, fields as never),
  'abwesenheiten': (id, fields) => LivingAppsService.updateAbwesenheitenEntry(id, fields as never),
  'feiertage': (id, fields) => LivingAppsService.updateFeiertageEntry(id, fields as never),
  'kunden': (id, fields) => LivingAppsService.updateKundenEntry(id, fields as never),
  'projekte': (id, fields) => LivingAppsService.updateProjekteEntry(id, fields as never),
  'wechselkurse': (id, fields) => LivingAppsService.updateWechselkurseEntry(id, fields as never),
  'buchungen': (id, fields) => LivingAppsService.updateBuchungenEntry(id, fields as never),
  'tagesverteilung': (id, fields) => LivingAppsService.updateTagesverteilungEntry(id, fields as never),
  'rechnungen': (id, fields) => LivingAppsService.updateRechnungenEntry(id, fields as never),
  'zahlungseingaenge': (id, fields) => LivingAppsService.updateZahlungseingaengeEntry(id, fields as never),
  'ist_leistungen': (id, fields) => LivingAppsService.updateIstLeistungenEntry(id, fields as never),
  'planstaende': (id, fields) => LivingAppsService.updatePlanstaendeEntry(id, fields as never),
};

function toJourneyRecord(r: RawRecord): JourneyRecord {
  return { id: r.record_id, fields: r.fields ?? {}, createdAt: r.createdat ?? null };
}

export const servicePort: InternalJourneyPort = {
  door: 'internal',
  async list(entity, opts) {
    // Only a bare list(entity) (or an empty options object) takes the historic
    // load-everything path. ANY explicit option — `limit` included — goes to the
    // server: useRecordSearch's first page of a big entity must not pull the
    // whole table (live 2026-09-02: all 263 employees travelled for a limit-50
    // first page because `limit` alone did not count as a query).
    const usesQuery = !!opts && (opts.search !== undefined || opts.offset !== undefined
      || opts.orderby !== undefined || opts.fields !== undefined || opts.signal !== undefined
      || opts.limit !== undefined || opts.filter !== undefined);
    if (!usesQuery) {
      const rows = await listers[entity]();
      const limited = opts?.limit ? rows.slice(0, opts.limit) : rows;
      return limited.map(toJourneyRecord);
    }
    const filter = combineFilters(opts.filter, opts.search ? buildSearchFilter(opts.search.query, opts.search.fields) : undefined);
    const rows = await queriers[entity]({
      filter, orderby: opts.orderby, limit: opts.limit, offset: opts.offset, fields: opts.fields, signal: opts.signal,
    });
    return rows.map(toJourneyRecord);
  },
  async count(entity, opts) {
    const filter = combineFilters(opts?.filter, opts?.search ? buildSearchFilter(opts.search.query, opts.search.fields) : undefined);
    return counters[entity](filter, opts?.signal);
  },
  async get(entity, id) {
    // One query on the server, not the whole table: `r.id` is the vSQL name
    // of the record id (a live page wrote `r.record_id` and got a 400).
    const rows = await queriers[entity]({ filter: byIdFilter(id), limit: 1 });
    return rows[0] ? toJourneyRecord(rows[0]) : null;
  },
  async create(entity, values) {
    const r = await creators[entity](toWirePayload(entity, values, servicePort));
    return { id: r.record_id, fields: r.fields ?? {}, createdAt: r.created_at ?? null };
  },
  // The same payload rules as create — plain ids in, references shaped here.
  async update(entity, id, values) {
    const r = await updaters[entity](id, toWirePayload(entity, values, servicePort));
    return { id: r.record_id || id, fields: r.fields ?? {}, createdAt: r.created_at ?? null };
  },
  ref: (appId, recordId) => createRecordUrl(appId, recordId),
};
