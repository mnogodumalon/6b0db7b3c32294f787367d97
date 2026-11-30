import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { Teams, Mitarbeitende, Arbeitszeitkalender, Projektquoten, Abwesenheiten, Feiertage, Kunden, Projekte, Wechselkurse, Buchungen, Tagesverteilung, Rechnungen, Zahlungseingaenge, IstLeistungen, Planstaende } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { t } from '@/i18n';

/** Dashboard data + the OPTIMISTIC-WRITE API.
 *
 *  The per-entity setters (`set<Entity>`) are exported for exactly one job:
 *  optimistic updates on drag writes (onEventDrop / onEventResize /
 *  onCardMove). Call the setter FIRST — the bar/card lands instantly — then
 *  fire the PATCH in the background and call `fetchAll()` ONLY in the catch.
 *  Never await the PATCH before updating state (the UI freezes for the full
 *  round-trip on every drag) and never refetch after a successful write.
 *  There is no other mechanism (no `__optimistic`, no `mutate`).
 */
/** Entities this hook can load — the same keys the journey layer uses. */
export type DashboardEntity = 'teams' | 'mitarbeitende' | 'arbeitszeitkalender' | 'projektquoten' | 'abwesenheiten' | 'feiertage' | 'kunden' | 'projekte' | 'wechselkurse' | 'buchungen' | 'tagesverteilung' | 'rechnungen' | 'zahlungseingaenge' | 'ist_leistungen' | 'planstaende';

/** Silent re-read interval from the plan (generated): visitors or tools add records. */
const LIVE_MS = 0;
/** The lists a tick re-reads — ONE request each; the rest waits for an event or the tab's return. */
const LIVE_ENTITIES: string[] = [];
/** Marks a list the tick skipped: its rows and its forbidden state stay as they are. */
const SKIP = Symbol('skip');

export interface DashboardDataOptions {
  /** Entities this page does NOT need (picked through useRecordSearch instead).
   *  Every flow page mounts this hook on its own route, so without `omit` a
   *  page that searches 3.000 guests server-side would still pull all 3.000
   *  through the side door. */
  omit?: DashboardEntity[];
}

export function useDashboardData(options: DashboardDataOptions = {}) {
  // A string key, not the array: an inline `omit={['gaeste']}` is a new array
  // on every render and would restart the fetch forever.
  const omitKey = (options.omit ?? []).slice().sort().join('|');
  const [teams, setTeams] = useState<Teams[]>([]);
  const [mitarbeitende, setMitarbeitende] = useState<Mitarbeitende[]>([]);
  const [arbeitszeitkalender, setArbeitszeitkalender] = useState<Arbeitszeitkalender[]>([]);
  const [projektquoten, setProjektquoten] = useState<Projektquoten[]>([]);
  const [abwesenheiten, setAbwesenheiten] = useState<Abwesenheiten[]>([]);
  const [feiertage, setFeiertage] = useState<Feiertage[]>([]);
  const [kunden, setKunden] = useState<Kunden[]>([]);
  const [projekte, setProjekte] = useState<Projekte[]>([]);
  const [wechselkurse, setWechselkurse] = useState<Wechselkurse[]>([]);
  const [buchungen, setBuchungen] = useState<Buchungen[]>([]);
  const [tagesverteilung, setTagesverteilung] = useState<Tagesverteilung[]>([]);
  const [rechnungen, setRechnungen] = useState<Rechnungen[]>([]);
  const [zahlungseingaenge, setZahlungseingaenge] = useState<Zahlungseingaenge[]>([]);
  const [istLeistungen, setIstLeistungen] = useState<IstLeistungen[]>([]);
  const [planstaende, setPlanstaende] = useState<Planstaende[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  /** Lists the signed-in user may not read (403 on the platform). They load as
   *  empty and the rest of the page loads normally — one forbidden list used to
   *  empty the whole dashboard (05.10.2026). Hide a block whose list is here. */
  const [forbidden, setForbidden] = useState<DashboardEntity[]>([]);

  // Every list on its own: a 403 is „not yours“, any other failure is an error.
  const forbiddenRef = useRef<DashboardEntity[]>([]);
  const settle = useCallback((settled: PromiseSettledResult<unknown>[]) => {
    const denied: DashboardEntity[] = [];
    let failure: unknown = null;
    // null = this list failed for another reason, or the tick skipped it: its current data stays
    const pick = <T,>(i: number, key: DashboardEntity): T[] | null => {
      const s = settled[i];
      if (s.status === 'fulfilled') return s.value as T[];
      if (s.reason === SKIP) { if (forbiddenRef.current.includes(key)) denied.push(key); return null; }
      if ((s.reason as { status?: number } | null)?.status === 403) { denied.push(key); return []; }
      failure = failure ?? s.reason;
      return null;
    };
    { const rows = pick<Teams>(0, 'teams'); if (rows) setTeams(rows); }
    { const rows = pick<Mitarbeitende>(1, 'mitarbeitende'); if (rows) setMitarbeitende(rows); }
    { const rows = pick<Arbeitszeitkalender>(2, 'arbeitszeitkalender'); if (rows) setArbeitszeitkalender(rows); }
    { const rows = pick<Projektquoten>(3, 'projektquoten'); if (rows) setProjektquoten(rows); }
    { const rows = pick<Abwesenheiten>(4, 'abwesenheiten'); if (rows) setAbwesenheiten(rows); }
    { const rows = pick<Feiertage>(5, 'feiertage'); if (rows) setFeiertage(rows); }
    { const rows = pick<Kunden>(6, 'kunden'); if (rows) setKunden(rows); }
    { const rows = pick<Projekte>(7, 'projekte'); if (rows) setProjekte(rows); }
    { const rows = pick<Wechselkurse>(8, 'wechselkurse'); if (rows) setWechselkurse(rows); }
    { const rows = pick<Buchungen>(9, 'buchungen'); if (rows) setBuchungen(rows); }
    { const rows = pick<Tagesverteilung>(10, 'tagesverteilung'); if (rows) setTagesverteilung(rows); }
    { const rows = pick<Rechnungen>(11, 'rechnungen'); if (rows) setRechnungen(rows); }
    { const rows = pick<Zahlungseingaenge>(12, 'zahlungseingaenge'); if (rows) setZahlungseingaenge(rows); }
    { const rows = pick<IstLeistungen>(13, 'ist_leistungen'); if (rows) setIstLeistungen(rows); }
    { const rows = pick<Planstaende>(14, 'planstaende'); if (rows) setPlanstaende(rows); }
    forbiddenRef.current = denied;
    setForbidden(prev => (prev.join('|') === denied.join('|') ? prev : denied));
    return failure;
  }, []);

  const fetchAll = useCallback(async () => {
    setError(null);
    const omit = new Set(omitKey ? omitKey.split('|') : []);
    try {
      const failure = settle(await Promise.allSettled([
        omit.has('teams') ? Promise.resolve([] as Teams[]) : LivingAppsService.getTeams(),
        omit.has('mitarbeitende') ? Promise.resolve([] as Mitarbeitende[]) : LivingAppsService.getMitarbeitende(),
        omit.has('arbeitszeitkalender') ? Promise.resolve([] as Arbeitszeitkalender[]) : LivingAppsService.getArbeitszeitkalender(),
        omit.has('projektquoten') ? Promise.resolve([] as Projektquoten[]) : LivingAppsService.getProjektquoten(),
        omit.has('abwesenheiten') ? Promise.resolve([] as Abwesenheiten[]) : LivingAppsService.getAbwesenheiten(),
        omit.has('feiertage') ? Promise.resolve([] as Feiertage[]) : LivingAppsService.getFeiertage(),
        omit.has('kunden') ? Promise.resolve([] as Kunden[]) : LivingAppsService.getKunden(),
        omit.has('projekte') ? Promise.resolve([] as Projekte[]) : LivingAppsService.getProjekte(),
        omit.has('wechselkurse') ? Promise.resolve([] as Wechselkurse[]) : LivingAppsService.getWechselkurse(),
        omit.has('buchungen') ? Promise.resolve([] as Buchungen[]) : LivingAppsService.getBuchungen(),
        omit.has('tagesverteilung') ? Promise.resolve([] as Tagesverteilung[]) : LivingAppsService.getTagesverteilung(),
        omit.has('rechnungen') ? Promise.resolve([] as Rechnungen[]) : LivingAppsService.getRechnungen(),
        omit.has('zahlungseingaenge') ? Promise.resolve([] as Zahlungseingaenge[]) : LivingAppsService.getZahlungseingaenge(),
        omit.has('ist_leistungen') ? Promise.resolve([] as IstLeistungen[]) : LivingAppsService.getIstLeistungen(),
        omit.has('planstaende') ? Promise.resolve([] as Planstaende[]) : LivingAppsService.getPlanstaende(),
      ]));
      if (failure) throw failure;
    } catch (err) {
      setError(err instanceof Error ? err : new Error(t('data_load_failed')));
    } finally {
      setLoading(false);
    }
  }, [omitKey, settle]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    const omit = new Set(omitKey ? omitKey.split('|') : []);
    async function silentRefresh() {
      try {
        // a failed list keeps its stale data out of the way: settle() only
        // replaces what loaded or was refused
        settle(await Promise.allSettled([
          omit.has('teams') ? Promise.resolve([] as Teams[]) : LivingAppsService.getTeams(),
          omit.has('mitarbeitende') ? Promise.resolve([] as Mitarbeitende[]) : LivingAppsService.getMitarbeitende(),
          omit.has('arbeitszeitkalender') ? Promise.resolve([] as Arbeitszeitkalender[]) : LivingAppsService.getArbeitszeitkalender(),
          omit.has('projektquoten') ? Promise.resolve([] as Projektquoten[]) : LivingAppsService.getProjektquoten(),
          omit.has('abwesenheiten') ? Promise.resolve([] as Abwesenheiten[]) : LivingAppsService.getAbwesenheiten(),
          omit.has('feiertage') ? Promise.resolve([] as Feiertage[]) : LivingAppsService.getFeiertage(),
          omit.has('kunden') ? Promise.resolve([] as Kunden[]) : LivingAppsService.getKunden(),
          omit.has('projekte') ? Promise.resolve([] as Projekte[]) : LivingAppsService.getProjekte(),
          omit.has('wechselkurse') ? Promise.resolve([] as Wechselkurse[]) : LivingAppsService.getWechselkurse(),
          omit.has('buchungen') ? Promise.resolve([] as Buchungen[]) : LivingAppsService.getBuchungen(),
          omit.has('tagesverteilung') ? Promise.resolve([] as Tagesverteilung[]) : LivingAppsService.getTagesverteilung(),
          omit.has('rechnungen') ? Promise.resolve([] as Rechnungen[]) : LivingAppsService.getRechnungen(),
          omit.has('zahlungseingaenge') ? Promise.resolve([] as Zahlungseingaenge[]) : LivingAppsService.getZahlungseingaenge(),
          omit.has('ist_leistungen') ? Promise.resolve([] as IstLeistungen[]) : LivingAppsService.getIstLeistungen(),
          omit.has('planstaende') ? Promise.resolve([] as Planstaende[]) : LivingAppsService.getPlanstaende(),
        ]));
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    // assistant:data-changed comes from the assistant (<la-klar-assistant>)
    // after every mutation. The element additionally fires the legacy
    // dashboard-refresh event for OLD deployed bundles — do NOT subscribe to
    // both here, or every mutation fetches twice.
    window.addEventListener('assistant:data-changed', handleRefresh);
    // Records that arrive without the team (a visitor on a public page, a
    // tool) show up by themselves: a silent re-read every LIVE_MS while the
    // tab is visible, once on return (S-1/W-19, acceptance 4 — the moderation
    // saw new contributions only after a reload). 0 = events only.
    // the tick: only LIVE_ENTITIES, one request each
    const only = new Set(LIVE_ENTITIES);
    async function tick() {
      try {
        settle(await Promise.allSettled([
          !only.has('teams') ? Promise.reject(SKIP) : omit.has('teams') ? Promise.resolve([] as Teams[]) : LivingAppsService.getTeams(),
          !only.has('mitarbeitende') ? Promise.reject(SKIP) : omit.has('mitarbeitende') ? Promise.resolve([] as Mitarbeitende[]) : LivingAppsService.getMitarbeitende(),
          !only.has('arbeitszeitkalender') ? Promise.reject(SKIP) : omit.has('arbeitszeitkalender') ? Promise.resolve([] as Arbeitszeitkalender[]) : LivingAppsService.getArbeitszeitkalender(),
          !only.has('projektquoten') ? Promise.reject(SKIP) : omit.has('projektquoten') ? Promise.resolve([] as Projektquoten[]) : LivingAppsService.getProjektquoten(),
          !only.has('abwesenheiten') ? Promise.reject(SKIP) : omit.has('abwesenheiten') ? Promise.resolve([] as Abwesenheiten[]) : LivingAppsService.getAbwesenheiten(),
          !only.has('feiertage') ? Promise.reject(SKIP) : omit.has('feiertage') ? Promise.resolve([] as Feiertage[]) : LivingAppsService.getFeiertage(),
          !only.has('kunden') ? Promise.reject(SKIP) : omit.has('kunden') ? Promise.resolve([] as Kunden[]) : LivingAppsService.getKunden(),
          !only.has('projekte') ? Promise.reject(SKIP) : omit.has('projekte') ? Promise.resolve([] as Projekte[]) : LivingAppsService.getProjekte(),
          !only.has('wechselkurse') ? Promise.reject(SKIP) : omit.has('wechselkurse') ? Promise.resolve([] as Wechselkurse[]) : LivingAppsService.getWechselkurse(),
          !only.has('buchungen') ? Promise.reject(SKIP) : omit.has('buchungen') ? Promise.resolve([] as Buchungen[]) : LivingAppsService.getBuchungen(),
          !only.has('tagesverteilung') ? Promise.reject(SKIP) : omit.has('tagesverteilung') ? Promise.resolve([] as Tagesverteilung[]) : LivingAppsService.getTagesverteilung(),
          !only.has('rechnungen') ? Promise.reject(SKIP) : omit.has('rechnungen') ? Promise.resolve([] as Rechnungen[]) : LivingAppsService.getRechnungen(),
          !only.has('zahlungseingaenge') ? Promise.reject(SKIP) : omit.has('zahlungseingaenge') ? Promise.resolve([] as Zahlungseingaenge[]) : LivingAppsService.getZahlungseingaenge(),
          !only.has('ist_leistungen') ? Promise.reject(SKIP) : omit.has('ist_leistungen') ? Promise.resolve([] as IstLeistungen[]) : LivingAppsService.getIstLeistungen(),
          !only.has('planstaende') ? Promise.reject(SKIP) : omit.has('planstaende') ? Promise.resolve([] as Planstaende[]) : LivingAppsService.getPlanstaende(),
        ]));
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    const timer = LIVE_MS > 0 && only.size > 0 ? window.setInterval(() => { if (!document.hidden) void tick(); }, LIVE_MS) : null;
    const onVisible = () => { if (!document.hidden && LIVE_MS > 0) void silentRefresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('assistant:data-changed', handleRefresh);
      if (timer !== null) window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [omitKey, settle]);

  const teamsMap = useMemo(() => {
    const m = new Map<string, Teams>();
    teams.forEach(r => m.set(r.record_id, r));
    return m;
  }, [teams]);

  const mitarbeitendeMap = useMemo(() => {
    const m = new Map<string, Mitarbeitende>();
    mitarbeitende.forEach(r => m.set(r.record_id, r));
    return m;
  }, [mitarbeitende]);

  const kundenMap = useMemo(() => {
    const m = new Map<string, Kunden>();
    kunden.forEach(r => m.set(r.record_id, r));
    return m;
  }, [kunden]);

  const projekteMap = useMemo(() => {
    const m = new Map<string, Projekte>();
    projekte.forEach(r => m.set(r.record_id, r));
    return m;
  }, [projekte]);

  const buchungenMap = useMemo(() => {
    const m = new Map<string, Buchungen>();
    buchungen.forEach(r => m.set(r.record_id, r));
    return m;
  }, [buchungen]);

  const rechnungenMap = useMemo(() => {
    const m = new Map<string, Rechnungen>();
    rechnungen.forEach(r => m.set(r.record_id, r));
    return m;
  }, [rechnungen]);

  return { teams, setTeams, mitarbeitende, setMitarbeitende, arbeitszeitkalender, setArbeitszeitkalender, projektquoten, setProjektquoten, abwesenheiten, setAbwesenheiten, feiertage, setFeiertage, kunden, setKunden, projekte, setProjekte, wechselkurse, setWechselkurse, buchungen, setBuchungen, tagesverteilung, setTagesverteilung, rechnungen, setRechnungen, zahlungseingaenge, setZahlungseingaenge, istLeistungen, setIstLeistungen, planstaende, setPlanstaende, loading, error, fetchAll, forbidden, teamsMap, mitarbeitendeMap, kundenMap, projekteMap, buchungenMap, rechnungenMap };
}

/** The hook's return — the `data` prop of DashboardOverview in the Ready-Wrapper form. */
export type DashboardData = ReturnType<typeof useDashboardData>;