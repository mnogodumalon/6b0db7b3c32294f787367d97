import { Fragment, useMemo, useState } from 'react';
import { addDays, addMonths, addWeeks, endOfISOWeek, endOfMonth, format, getISOWeek, startOfDay, startOfISOWeek, startOfMonth } from 'date-fns';
import { IconAlertTriangle, IconBeach, IconChevronDown, IconChevronLeft, IconChevronRight, IconPlus, IconSearch } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import { appLabel, dateFnsLocale, localeTag, tx } from '@/i18n';
import { extractRecordId } from '@/services/livingAppsService';
import { gruss, namen, undoToast, useClock } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { HeroBanner } from '@/components/HeroBanner';
import { WorkList } from '@/components/WorkList';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import { ToolButton } from '@/components/ToolButton';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { aggregate, buildForecast, buildModel, dk, figures, findConflicts, pdate, type Agg, type Conflict, type ConflictType, type Line } from '@/components/overview/dispoEngine';

type Tab = 'uebersicht' | 'plantafel' | 'konflikte' | 'forecast' | 'stammdaten';
type Gran = 'day' | 'week' | 'month';
type Cls = 'u50' | 'c50' | 'c55' | 'c61' | 'c70' | 'ueber' | 'abw' | 'none';
interface Filters { search: string; team: string; level: string; onlyConflict: boolean; under50: boolean; prov: boolean }
const EMPTY: Filters = { search: '', team: '', level: '', onlyConflict: false, under50: false, prov: false };

const CLS_STYLE: Record<Cls, string> = {
  u50: 'bg-sky-100 text-sky-900', c50: 'bg-teal-100 text-teal-900', c55: 'bg-emerald-100 text-emerald-900',
  c61: 'bg-lime-200 text-lime-900', c70: 'bg-emerald-300 text-emerald-950', ueber: 'bg-red-200 text-red-900',
  abw: 'bg-gray-200 text-gray-600', none: 'bg-muted/40 text-muted-foreground',
};

function classOf(a: Agg): Cls {
  if (a.absent) return 'abw';
  if (a.util == null) return 'none';
  const r = Math.round(a.util);
  if (a.util > 100 || r > 100) return 'ueber';
  if (r < 50) return 'u50';
  if (r <= 54) return 'c50';
  if (r <= 60) return 'c55';
  if (r <= 69) return 'c61';
  return 'c70';
}

const sameDay = (a: Date, b: Date) => dk(a) === dk(b);

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { teams, mitarbeitende, arbeitszeitkalender, projektquoten, abwesenheiten, feiertage, kunden, projekte, wechselkurse, buchungen, tagesverteilung, rechnungen, zahlungseingaenge, istLeistungen, forbidden } = data;
  const clock = useClock();
  const today = useMemo(() => startOfDay(clock), [clock]);
  const [tab, setTab] = useState<Tab>('uebersicht');
  const [gran, setGran] = useState<Gran>('week');
  const [anchor, setAnchor] = useState<Date>(() => new Date());
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [legend, setLegend] = useState<Cls | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [cellSel, setCellSel] = useState<{ pid: string; ci: number } | null>(null);
  const [fcGran, setFcGran] = useState<'week' | 'month'>('week');
  const [scenario, setScenario] = useState(false);
  const [fcSel, setFcSel] = useState<{ kind: Line['kind']; bi: number } | null>(null);

  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type !== 'buchungen') return undefined;
      const rec = (top as unknown as { record: { record_id: string; fields: { verbindlichkeit?: { key: string } } } }).record;
      if (rec?.fields.verbindlichkeit?.key !== 'vorlaeufig') return undefined;
      const go = flowActionFor('buchungen', 'verbindlichkeit', rec.record_id, 'fest');
      return go ? { label: tx('Auf „fest“ stellen'), onClick: go } : undefined;
    },
  });

  const financeOk = !(forbidden as string[]).includes('rechnungen') && !(forbidden as string[]).includes('projekte');
  const teamName = useMemo(() => new Map(teams.map(t => [t.record_id, t.fields.team_name ?? ''])), [teams]);
  const persons = useMemo(() => mitarbeitende.filter(m => m.fields.aktiv !== false).map(m => ({
    id: m.record_id, rec: m,
    name: `${m.fields.vorname ?? ''} ${m.fields.nachname ?? ''}`.trim() || m.fields.email || '—',
    team: teamName.get(extractRecordId(m.fields.team) ?? '') ?? '',
    teamId: extractRecordId(m.fields.team) ?? '',
    level: m.fields.erfahrungsstufe?.label ?? '', levelKey: m.fields.erfahrungsstufe?.key ?? '',
  })), [mitarbeitende, teamName]);
  const projName = useMemo(() => new Map(projekte.map(p => [p.record_id, p.fields.bezeichnung ?? ''])), [projekte]);
  const projKunde = useMemo(() => {
    const km = new Map(kunden.map(k => [k.record_id, k.fields.firmenname ?? '']));
    return new Map(projekte.map(p => [p.record_id, km.get(extractRecordId(p.fields.kunde) ?? '') ?? '']));
  }, [projekte, kunden]);
  const bookById = useMemo(() => new Map(buchungen.map(b => [b.record_id, b])), [buchungen]);

  const model = useMemo(() => buildModel({ mitarbeitende, kalender: arbeitszeitkalender, quoten: projektquoten, abwesenheiten, feiertage, buchungen, tagesverteilung, projekte }),
    [mitarbeitende, arbeitszeitkalender, projektquoten, abwesenheiten, feiertage, buchungen, tagesverteilung, projekte]);
  const inc = applied.prov;

  // ── Zeitspalten ──
  const cols = useMemo(() => {
    const loc = { locale: dateFnsLocale() };
    if (gran === 'day') { const s = startOfDay(anchor); return Array.from({ length: 14 }, (_, i) => { const d = addDays(s, i); return { start: d, end: d, label: format(d, 'EEEEEE', loc), sub: format(d, 'dd.MM.') }; }); }
    if (gran === 'month') { const s = startOfMonth(anchor); return Array.from({ length: 6 }, (_, i) => { const d = addMonths(s, i); return { start: d, end: endOfMonth(d), label: format(d, 'MMM', loc), sub: format(d, 'yyyy') }; }); }
    const s = startOfISOWeek(anchor);
    return Array.from({ length: 13 }, (_, i) => { const d = addWeeks(s, i); return { start: d, end: endOfISOWeek(d), label: `${tx('KW')} ${getISOWeek(d)}`, sub: format(d, 'dd.MM.') }; });
  }, [gran, anchor]);
  const shift = (dir: 1 | -1) => setAnchor(a => gran === 'day' ? addDays(a, 7 * dir) : gran === 'week' ? addWeeks(a, 4 * dir) : addMonths(a, 3 * dir));
  const rangeLabel = `${format(cols[0].start, 'dd.MM.yyyy')} – ${format(cols[cols.length - 1].end, 'dd.MM.yyyy')}`;

  // ── Konflikte (alle offenen) ──
  const conflicts = useMemo(() => findConflicts(model, inc, addDays(today, -28)), [model, inc, today]);
  const conflictsByPerson = useMemo(() => { const m = new Map<string, number>(); for (const c of conflicts) m.set(c.personId, (m.get(c.personId) ?? 0) + 1); return m; }, [conflicts]);
  const personName = useMemo(() => new Map(persons.map(p => [p.id, p.name])), [persons]);

  // ── Matrix-Daten ──
  const matrix = useMemo(() => persons.map(p => {
    const cells = cols.map(c => aggregate(model, p.id, c.start, c.end, inc));
    return { p, cells, classes: cells.map(classOf) };
  }), [persons, cols, model, inc]);

  const rows = useMemo(() => {
    const q = applied.search.trim().toLowerCase();
    return matrix.filter(r => {
      if (applied.team && r.p.teamId !== applied.team) return false;
      if (applied.level && r.p.levelKey !== applied.level) return false;
      if (applied.onlyConflict && !(conflictsByPerson.get(r.p.id) ?? 0)) return false;
      if (applied.under50 && !r.cells.some(c => c.A > 0 && c.util != null && Math.round(c.util) < 50)) return false;
      if (legend && !r.classes.includes(legend)) return false;
      if (q) {
        let hit = r.p.name.toLowerCase().includes(q) || r.p.team.toLowerCase().includes(q);
        if (!hit) for (const c of r.cells) for (const id of c.bookingIds) {
          const b = bookById.get(id); const pid = extractRecordId(b?.fields.projekt) ?? '';
          if ((projName.get(pid) ?? '').toLowerCase().includes(q) || (projKunde.get(pid) ?? '').toLowerCase().includes(q)) { hit = true; break; }
        }
        if (!hit) return false;
      }
      return true;
    });
  }, [matrix, applied, legend, conflictsByPerson, bookById, projName, projKunde]);

  const teamGroups = useMemo(() => {
    const m = new Map<string, typeof rows>();
    for (const r of rows) (m.get(r.p.team) ?? m.set(r.p.team, []).get(r.p.team)!).push(r);
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [rows]);

  const nf = (n: number, d = 1) => n.toLocaleString(localeTag(), { maximumFractionDigits: d });
  const money = (n: number, cur: string) => { try { return n.toLocaleString(localeTag(), { style: 'currency', currency: cur, maximumFractionDigits: 0 }); } catch { return `${nf(n, 0)} ${cur}`; } };

  const visFree = rows.reduce((s, r) => s + r.cells.reduce((x, c) => x + c.free, 0), 0);
  const visIds = new Set(rows.map(r => r.p.id));
  const rangeStart = dk(cols[0].start); const rangeEnd = dk(cols[cols.length - 1].end);
  const visConflicts = conflicts.filter(c => visIds.has(c.personId) && c.days[0] <= rangeEnd && c.days[c.days.length - 1] >= rangeStart).length;
  const visProv = useMemo(() => {
    const ids = new Set<string>();
    for (const r of rows) for (let i = 0; i < 1; i++) {
      const pm = model.cache.get(r.p.id); if (!pm) continue;
      for (const [k, d] of pm) if (k >= rangeStart && k <= rangeEnd) for (const it of d.items) if (!it.fest) ids.add(it.bookingId);
    }
    return ids.size;
  }, [rows, model, rangeStart, rangeEnd]);

  // ── Übersicht-Kennzahlen ──
  const bottlenecks = rows.filter(r => r.cells.some(c => c.over > 0 || (c.util != null && c.util > 100)));
  const provList = useMemo(() => buchungen.filter(b => b.fields.verbindlichkeit?.key === 'vorlaeufig' && (b.fields.bis ?? b.fields.von ?? '9999').slice(0, 10) >= dk(today)).sort((a, b) => (a.fields.von ?? '').localeCompare(b.fields.von ?? '')), [buchungen, today]);

  // ── Forecast ──
  const fc = useMemo(() => buildForecast({ model, projekte, kunden, rechnungen, zahlungen: zahlungseingaenge, kurse: wechselkurse, today }), [model, projekte, kunden, rechnungen, zahlungseingaenge, wechselkurse, today]);
  const fcBuckets = useMemo(() => {
    const loc = { locale: dateFnsLocale() };
    if (fcGran === 'month') { const s = startOfMonth(today); return Array.from({ length: 6 }, (_, i) => { const d = addMonths(s, i); return { start: d, end: endOfMonth(d), label: format(d, 'MMM yyyy', loc) }; }); }
    const s = startOfISOWeek(today);
    return Array.from({ length: 13 }, (_, i) => { const d = addWeeks(s, i); return { start: d, end: endOfISOWeek(d), label: `${tx('KW')} ${getISOWeek(d)} · ${format(d, 'dd.MM.')}` }; });
  }, [fcGran, today]);
  const bucketIdx = (kind: Line['kind'], d: Date) => {
    if (d < fcBuckets[0].start) return kind === 'zahlung' ? 0 : -1;
    return fcBuckets.findIndex(b => d >= b.start && d <= b.end);
  };
  const fcLines = (kind: Line['kind'], bi: number) => fc.lines.filter(l => l.kind === kind && (scenario || l.fest) && bucketIdx(kind, l.date) === bi);
  const sumLines = (ls: Line[]) => ({ rep: ls.reduce((s, l) => s + (l.rep ?? 0), 0), mehr: ls.filter(l => !l.fest).reduce((s, l) => s + (l.rep ?? 0), 0), incomplete: ls.some(l => l.missing.length > 0), assumption: ls.some(l => l.assumption) });
  const fcRows = fcBuckets.map((b, bi) => ({ b, bi, leistung: sumLines(fcLines('leistung', bi)), rechnung: sumLines(fcLines('rechnung', bi)), zahlung: sumLines(fcLines('zahlung', bi)) }));
  const zahlTotal = fcRows.reduce((s, r) => s + r.zahlung.rep, 0);

  // ── Aktionen ──
  const openFlow = (slug: string) => { window.location.hash = `/intents/${slug}`; };
  const confirmProv = (id: string) => { const go = flowActionFor('buchungen', 'verbindlichkeit', id, 'fest'); if (go) { go(); undoToast(tx('Buchung auf „fest“ gestellt')); } };
  const apply = () => { setApplied(draft); };
  const goPlan = (patch?: Partial<Filters>, cls?: Cls | null) => { const f = { ...applied, ...patch }; setApplied(f); setDraft(f); setLegend(cls ?? null); setTab('plantafel'); };
  const toggleExp = (id: string) => setExpanded(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const clsLabel = (c: Cls) => ({ u50: tx('unter 50 %'), c50: tx('50–54 %'), c55: tx('55–60 %'), c61: tx('61–69 %'), c70: tx('70–100 %'), ueber: tx('über 100 %'), abw: tx('abwesend'), none: '' }[c]);
  const typeLabel = (t: ConflictType) => ({ ueberschreitung: tx('Arbeitszeit überschritten'), projektkapazitaet: tx('Projektkapazität überschritten'), abwesenheit: tx('Buchung während Abwesenheit'), ausserhalb: tx('Einsatz außerhalb der Projektlaufzeit') }[t]);
  const reasonText = (a: Agg) => {
    const r = a.reason ?? '';
    if (r.startsWith('abwesend:')) return tx`Abwesend (${r.slice(9) || tx('Abwesenheit')})`;
    if (r === 'feiertag') return tx('Feiertag');
    return tx('Keine Arbeitszeit im Zeitraum');
  };
  const cname = (c: Conflict) => c.projektIds.map(id => projName.get(id)).filter(Boolean).join(', ');
  const openConflict = (c: Conflict) => { const b = bookById.get(c.bookingIds[0]); if (b) crud.buchungen.openDetail(b); };

  const tabs: { key: Tab; label: string; badge?: number }[] = [
    { key: 'uebersicht', label: tx('Übersicht') }, { key: 'plantafel', label: tx('Plantafel') },
    { key: 'konflikte', label: tx('Konflikte'), badge: conflicts.length },
    ...(financeOk ? [{ key: 'forecast' as Tab, label: tx('Forecast') }] : []),
    { key: 'stammdaten', label: tx('Stammdaten') },
  ];

  // ── Teil-Ansichten ──
  const legendBar = (
    <div className="flex flex-wrap items-center gap-1.5 text-xs" aria-label={tx('Farblegende')}>
      <span className="text-muted-foreground">{tx('Auslastung')}:</span>
      {(['u50', 'c50', 'c55', 'c61', 'c70', 'ueber', 'abw'] as Cls[]).map(c => (
        <button key={c} type="button" onClick={() => setLegend(l => l === c ? null : c)}
          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium ${CLS_STYLE[c]} ${legend === c ? 'ring-2 ring-foreground' : ''}`}>
          {c === 'abw' && <IconBeach size={12} className="shrink-0" />}{clsLabel(c)}
        </button>
      ))}
      {legend && <button type="button" className="text-muted-foreground underline" onClick={() => setLegend(null)}>{tx('Zurücksetzen')}</button>}
    </div>
  );

  const selectCls = 'h-9 rounded-md border border-input bg-background px-2 text-sm min-w-0';
  const filterBar = (
    <div className="flex flex-wrap items-end gap-2">
      <div className="relative min-w-[180px] flex-1">
        <IconSearch size={14} className="absolute left-2.5 top-3 text-muted-foreground" />
        <Input className="pl-8" value={draft.search} placeholder={tx('Mitarbeitende, Projekte, Kunden suchen')} onChange={e => setDraft({ ...draft, search: e.target.value })} onKeyDown={e => { if (e.key === 'Enter') apply(); }} />
      </div>
      <select className={selectCls} value={draft.team} onChange={e => setDraft({ ...draft, team: e.target.value })} aria-label={tx('Team')}>
        <option value="">{tx('Alle Teams')}</option>
        {teams.map(t => <option key={t.record_id} value={t.record_id}>{t.fields.team_name}</option>)}
      </select>
      <select className={selectCls} value={draft.level} onChange={e => setDraft({ ...draft, level: e.target.value })} aria-label={tx('Erfahrungsstufe')}>
        <option value="">{tx('Alle Level')}</option>
        {(['junior', 'professional', 'senior', 'lead'] as const).map(k => <option key={k} value={k}>{persons.find(p => p.levelKey === k)?.level ?? k}</option>)}
      </select>
      <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={draft.onlyConflict} onChange={e => setDraft({ ...draft, onlyConflict: e.target.checked })} />{tx('Nur mit Konflikt')}</label>
      <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={draft.under50} onChange={e => setDraft({ ...draft, under50: e.target.checked })} />{tx('Unter 50 %')}</label>
      <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={draft.prov} onChange={e => setDraft({ ...draft, prov: e.target.checked })} />{tx('Vorläufige einrechnen')}</label>
      <Button size="sm" onClick={apply}>{tx('Anwenden')}</Button>
    </div>
  );

  const plantafel = (
    <div className="rounded-xl border bg-card p-3 sm:p-4 space-y-3 overflow-hidden">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-md border overflow-hidden">
          {(['day', 'week', 'month'] as Gran[]).map(g => (
            <button key={g} type="button" onClick={() => setGran(g)} className={`px-3 py-1.5 text-sm ${gran === g ? 'bg-primary text-primary-foreground' : 'bg-background'}`}>
              {g === 'day' ? tx('Tag') : g === 'week' ? tx('Woche') : tx('Monat')}
            </button>
          ))}
        </div>
        <Button variant="outline" size="icon" onClick={() => shift(-1)} aria-label={tx('Zurück')}><IconChevronLeft size={16} /></Button>
        <Button variant="outline" size="sm" onClick={() => setAnchor(new Date())}>{tx('Heute')}</Button>
        <Button variant="outline" size="icon" onClick={() => shift(1)} aria-label={tx('Weiter')}><IconChevronRight size={16} /></Button>
        <span className="text-sm font-medium">{rangeLabel}</span>
        <div className="ml-auto flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <span>{tx('Buchbar im Ausschnitt')}: <b>{nf(visFree)} h</b></span>
          <span>{tx('Konflikte im Ausschnitt')}: <b className={visConflicts ? 'text-red-600' : ''}>{visConflicts}</b></span>
          <span>{tx('Vorläufige Buchungen im Ausschnitt')}: <b>{visProv}</b></span>
        </div>
      </div>
      {filterBar}
      {legendBar}
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0.5 text-center">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-card min-w-[170px] text-left text-xs font-medium text-muted-foreground">{tx('Mitarbeitende')}</th>
              {cols.map((c, i) => (
                <th key={i} className={`min-w-[72px] px-1 text-xs font-medium ${c.start <= today && today <= c.end ? 'text-primary' : 'text-muted-foreground'}`}>
                  <div>{c.label}</div><div className="font-normal">{c.sub}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {teamGroups.length === 0 && <tr><td colSpan={cols.length + 1} className="py-8 text-sm text-muted-foreground">{tx('Keine Mitarbeitenden für diese Filter.')}</td></tr>}
            {teamGroups.map(([team, rs]) => (
              <Fragment key={`g-${team}`}>
                <tr key={`t-${team}`}><td colSpan={cols.length + 1} className="sticky left-0 bg-muted/60 px-2 py-1 text-left text-xs font-semibold">{team || tx('Ohne Team')} · {rs.length}</td></tr>
                {rs.map(r => {
                  const open = expanded.has(r.p.id);
                  const nConf = conflictsByPerson.get(r.p.id) ?? 0;
                  return (
                    <Fragment key={r.p.id}>
                      <tr key={r.p.id}>
                        <td className="sticky left-0 z-10 bg-card text-left">
                          <button type="button" className="flex w-full items-center gap-1.5 py-1 text-left" onClick={() => toggleExp(r.p.id)} aria-expanded={open}>
                            {open ? <IconChevronDown size={14} className="shrink-0" /> : <IconChevronRight size={14} className="shrink-0" />}
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-medium">{r.p.name}</span>
                              <span className="block truncate text-xs text-muted-foreground">{r.p.level}{nConf > 0 && <span className="ml-1.5 font-semibold text-red-600">· {countOf('konflikte', nConf, tx('Konflikte'))}</span>}</span>
                            </span>
                          </button>
                        </td>
                        {r.cells.map((c, ci) => {
                          const cls = r.classes[ci];
                          const dim = legend && cls !== legend;
                          const dayOver = c.over > 0 && cls !== 'ueber';
                          return (
                            <td key={ci} className="p-0">
                              <button type="button" onClick={() => setCellSel({ pid: r.p.id, ci })}
                                className={`flex h-14 w-full flex-col items-center justify-center rounded-md px-1 leading-tight ${CLS_STYLE[cls]} ${dim ? 'opacity-30' : ''} ${c.over > 0 ? 'ring-2 ring-red-500' : ''}`}
                                title={c.absent ? reasonText(c) : undefined}>
                                {c.absent ? (
                                  <><IconBeach size={16} /><span className="text-[10px]">{c.C + c.I > 0 ? tx('Konflikt') : tx('abwesend')}</span></>
                                ) : (
                                  <>
                                    <span className="text-base font-bold">{c.util == null ? '–' : `${Math.round(c.util)} %`}{(cls === 'ueber' || dayOver) && ' ▲'}</span>
                                    <span className="text-[11px]">{nf(c.free)} h {tx('frei')}</span>
                                    {c.over > 0 && <span className="text-[11px] font-bold text-red-700">−{nf(c.over)} h</span>}
                                  </>
                                )}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                      {open && projectRows(r.p.id).map(pr => (
                        <tr key={`${r.p.id}-${pr.key}`} className="text-xs">
                          <td className="sticky left-0 z-10 bg-card pl-6 text-left">
                            <button type="button" className="block w-full truncate py-0.5 text-left hover:underline" onClick={() => { const b = bookById.get(pr.bookingId); if (b) crud.buchungen.openDetail(b); }}>
                              <span className="font-medium">{pr.projekt}</span>{pr.kunde && <span className="text-muted-foreground"> · {pr.kunde}</span>}
                              <span className={`ml-1 rounded px-1 ${pr.internal ? 'bg-slate-200 text-slate-700' : pr.fest ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800 border border-dashed border-amber-500'}`}>{pr.internal ? tx('intern') : pr.fest ? tx('fest') : tx('vorläufig')}</span>
                              {pr.outside && <span className="ml-1 rounded bg-red-100 px-1 text-red-700">{tx('außerhalb Laufzeit')}</span>}
                            </button>
                          </td>
                          {cols.map((c, ci) => { const h = pr.hoursIn(c.start, c.end); return <td key={ci} className={h > 0 ? (pr.fest ? 'font-medium' : 'italic text-amber-700') : 'text-muted-foreground/40'}>{h > 0 ? `${nf(h)} h` : '·'}</td>; })}
                        </tr>
                      ))}
                    </Fragment>
                  );
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  // Projektzeilen je Person: eine Zeile je Buchung
  function projectRows(pid: string) {
    const out: { key: string; bookingId: string; projekt: string; kunde: string; fest: boolean; internal: boolean; outside: boolean; hoursIn: (a: Date, b: Date) => number }[] = [];
    const pm = model.cache.get(pid); if (!pm) return out;
    const by = new Map<string, { fest: boolean; internal: boolean; outside: boolean; projektId: string | null }>();
    for (const [k, d] of pm) { if (k < rangeStart || k > rangeEnd) continue; for (const it of d.items) { if (!it.fest && !inc) continue; const e = by.get(it.bookingId); by.set(it.bookingId, { fest: it.fest, internal: it.internal, outside: (e?.outside ?? false) || it.outside, projektId: it.projektId }); } }
    for (const [id, e] of by) {
      out.push({
        key: id, bookingId: id, projekt: e.projektId ? (projName.get(e.projektId) ?? '—') : tx('Interner Einsatz'), kunde: e.projektId ? (projKunde.get(e.projektId) ?? '') : '', ...e,
        hoursIn: (a, b) => { let s = 0; for (const [k, d] of pm) if (k >= dk(a) && k <= dk(b)) for (const it of d.items) if (it.bookingId === id) s += it.hours; return s; },
      });
    }
    return out;
  }

  // Zellendetail
  const cellDlg = (() => {
    if (!cellSel) return null;
    const p = persons.find(x => x.id === cellSel.pid); const col = cols[cellSel.ci]; if (!p || !col) return null;
    const a = aggregate(model, p.id, col.start, col.end, inc);
    const n = Math.round((col.end.getTime() - col.start.getTime()) / 86400000) + 1;
    const days = Array.from({ length: n }, (_, i) => addDays(col.start, i)).map(d => ({ d, di: model.get(p.id, d) })).filter(x => x.di.base > 0 || x.di.items.length > 0);
    const books = projectRows(p.id).filter(r => days.some(x => x.di.items.some(i => i.bookingId === r.bookingId)));
    return { p, col, a, days, books };
  })();

  const konfliktListe = (
    <div className="rounded-xl border bg-card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b p-3 text-sm">
        <b>{countOf('konflikte', conflicts.length, tx('Konflikte'))}</b>
        <span className="text-muted-foreground">{inc ? tx('Planung inkl. vorläufiger Buchungen') : tx('Planung mit festen Buchungen')}</span>
        <label className="ml-auto flex items-center gap-1.5"><input type="checkbox" checked={applied.prov} onChange={e => { const f = { ...applied, prov: e.target.checked }; setApplied(f); setDraft(f); }} />{tx('Vorläufige einrechnen')}</label>
      </div>
      {conflicts.length === 0 ? (
        <p className="p-6 text-sm text-muted-foreground">{tx('Keine offenen Konflikte — alle Einsätze passen zu Arbeitszeit, Abwesenheiten und Projektlaufzeiten.')}</p>
      ) : (
        <div className="divide-y">
          {conflicts.map(c => (
            <div key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3 text-sm">
              <button type="button" className="flex min-w-0 flex-1 basis-64 items-start gap-2 text-left" onClick={() => openConflict(c)}>
                <IconAlertTriangle size={16} className="mt-0.5 shrink-0 text-red-600" />
                <span className="min-w-0">
                  <span className="block font-medium">{personName.get(c.personId) ?? '—'} · {typeLabel(c.type)}</span>
                  <span className="block text-xs text-muted-foreground">{cname(c) || tx('Interner Einsatz')} · {format(pdate(c.days[0])!, 'dd.MM.')}{c.days.length > 1 && ` – ${format(pdate(c.days[c.days.length - 1])!, 'dd.MM.')}`} · {nf(c.hours)} h</span>
                </span>
              </button>
              <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${c.provOnly && inc ? 'bg-amber-100 text-amber-800' : 'bg-muted'}`}>{c.provOnly && inc ? tx('durch vorläufige Buchung') : tx('fest')}</span>
              <Button size="sm" variant="outline" onClick={() => { const go = flowActionFor('buchungen', 'von', c.bookingIds[0]); if (go) go(); else openConflict(c); }}>{tx('Umbuchen')}</Button>
              <Button size="sm" variant="ghost" onClick={() => goPlan({ search: personName.get(c.personId) ?? '' })}>{tx('In Plantafel')}</Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const fcTable = (
    <div className="rounded-xl border bg-card p-3 sm:p-4 space-y-3 overflow-hidden">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-base font-semibold">{tx('Zahlungseingänge aus Projekten')}</h2>
        <div className="inline-flex rounded-md border overflow-hidden">
          {(['week', 'month'] as const).map(g => <button key={g} type="button" onClick={() => setFcGran(g)} className={`px-3 py-1.5 text-sm ${fcGran === g ? 'bg-primary text-primary-foreground' : 'bg-background'}`}>{g === 'week' ? tx('Je Woche') : tx('Je Monat')}</button>)}
        </div>
        <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={scenario} onChange={e => setScenario(e.target.checked)} />{tx('Vorläufige Aufträge als Szenario')}</label>
        <span className="ml-auto text-xs text-muted-foreground">{tx('Berichtswährung')}: <b>{fc.reportCur}</b></span>
      </div>
      <p className="text-xs text-muted-foreground">{tx('Nur Zahlungseingänge aus Projekten — kein Liquiditätsstand (Anfangsbestand und Auszahlungen fehlen).')}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1">{tx('Zeitraum')}</th><th className="text-right">{tx('Leistungswert')}</th><th className="text-right">{tx('Rechnungen')}</th><th className="text-right">{tx('Erwartete Zahlungseingänge')}</th>{scenario && <th className="text-right">{tx('Mehrbetrag vorläufig')}</th>}</tr></thead>
          <tbody>
            {fcRows.map(r => {
              const cell = (kind: Line['kind'], s: ReturnType<typeof sumLines>) => (
                <td className="text-right">
                  <button type="button" className="rounded px-1 py-1 hover:bg-muted" onClick={() => setFcSel({ kind, bi: r.bi })}>
                    {money(s.rep, fc.reportCur)}{s.incomplete && <span className="ml-1 text-xs font-semibold text-amber-700">{tx('unvollständig')}</span>}{kind === 'zahlung' && s.assumption && <span className="ml-1 text-xs text-muted-foreground">{tx('Annahme: Zahlungsziel')}</span>}
                  </button>
                </td>
              );
              return (
                <tr key={r.bi} className="border-t">
                  <td className="py-1 whitespace-nowrap">{r.b.label}</td>
                  {cell('leistung', r.leistung)}{cell('rechnung', r.rechnung)}{cell('zahlung', r.zahlung)}
                  {scenario && <td className="text-right text-amber-700">{r.zahlung.mehr > 0 ? `+ ${money(r.zahlung.mehr, fc.reportCur)}` : '—'}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  const fcDlg = (() => {
    if (!fcSel) return null;
    const ls = fcLines(fcSel.kind, fcSel.bi).sort((a, b) => a.kunde.localeCompare(b.kunde) || a.projekt.localeCompare(b.projekt));
    return { ls, title: `${fcSel.kind === 'leistung' ? tx('Leistungswert') : fcSel.kind === 'rechnung' ? tx('Rechnungen') : tx('Erwartete Zahlungseingänge')} · ${fcBuckets[fcSel.bi].label}` };
  })();

  const stamm: { key: string; label: string; rows: any[]; name: (r: any) => string }[] = [
    { key: 'teams', label: appLabel('teams'), rows: teams, name: r => r.fields.team_name },
    { key: 'mitarbeitende', label: appLabel('mitarbeitende'), rows: mitarbeitende, name: r => `${r.fields.vorname ?? ''} ${r.fields.nachname ?? ''}` },
    { key: 'arbeitszeitkalender', label: appLabel('arbeitszeitkalender'), rows: arbeitszeitkalender, name: r => `${personName.get(extractRecordId(r.fields.mitarbeiter) ?? '') ?? ''} · ${r.fields.wochenstunden ?? ''} h` },
    { key: 'projektquoten', label: appLabel('projektquoten'), rows: projektquoten, name: r => `${personName.get(extractRecordId(r.fields.mitarbeiter) ?? '') ?? ''} · ${r.fields.quote_prozent ?? ''} %` },
    { key: 'abwesenheiten', label: appLabel('abwesenheiten'), rows: abwesenheiten, name: r => `${personName.get(extractRecordId(r.fields.mitarbeiter) ?? '') ?? ''} · ${r.fields.art?.label ?? ''}` },
    { key: 'feiertage', label: appLabel('feiertage'), rows: feiertage, name: r => `${r.fields.datum ?? ''} ${r.fields.bezeichnung ?? ''}` },
    { key: 'kunden', label: appLabel('kunden'), rows: kunden, name: r => r.fields.firmenname },
    { key: 'projekte', label: appLabel('projekte'), rows: projekte, name: r => r.fields.bezeichnung },
    ...(financeOk ? [
      { key: 'wechselkurse', label: appLabel('wechselkurse'), rows: wechselkurse, name: (r: any) => `${r.fields.von_waehrung ?? ''} → ${r.fields.berichtswaehrung ?? ''} ${r.fields.kurs ?? ''}` },
      { key: 'rechnungen', label: appLabel('rechnungen'), rows: rechnungen, name: (r: any) => `${r.fields.rechnungsnummer ?? ''} · ${r.fields.betrag ?? ''} ${r.fields.waehrung ?? ''}` },
      { key: 'zahlungseingaenge', label: appLabel('zahlungseingaenge'), rows: zahlungseingaenge, name: (r: any) => `${r.fields.zahlungsdatum ?? ''} · ${r.fields.betrag ?? ''} ${r.fields.waehrung ?? ''}` },
      { key: 'istLeistungen', label: appLabel('ist_leistungen'), rows: istLeistungen, name: (r: any) => `${r.fields.leistungsdatum ?? ''} · ${r.fields.ist_stunden ?? ''} h` },
    ] : []),
  ];
  const stammdaten = (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {stamm.map(s => {
        const c = (crud as any)[s.key];
        return (
          <div key={s.key} className="rounded-xl border bg-card p-3 overflow-hidden">
            <div className="mb-2 flex items-center gap-2">
              <h3 className="min-w-0 flex-1 truncate text-sm font-semibold">{s.label} <span className="font-normal text-muted-foreground">· {s.rows.length}</span></h3>
              {c?.canWrite && <Button size="sm" variant="outline" onClick={() => c.openCreate({})}><IconPlus size={14} className="mr-1" />{tx('Neu')}</Button>}
            </div>
            <div className="space-y-0.5">
              {s.rows.slice(0, 5).map(r => (
                <div key={r.record_id} className="flex items-center gap-1">
                  <button type="button" className="block min-w-0 flex-1 truncate rounded px-1.5 py-1 text-left text-sm hover:bg-muted" onClick={() => c.openDetail(r)}>{s.name(r) || '—'}</button>
                  {s.key === 'kunden' && <ToolButton tool="erfahrungsabweichung-vorschlagen" recordId={r.record_id} label={tx('Erfahrungsabweichung aus Zahlungen vorschlagen')} />}
                </div>
              ))}
              {s.rows.length === 0 && <p className="px-1.5 text-sm text-muted-foreground">{tx('Noch keine Einträge')}</p>}
              {s.rows.length > 5 && <p className="px-1.5 text-xs text-muted-foreground">{tx`+${s.rows.length - 5} weitere`}</p>}
            </div>
          </div>
        );
      })}
    </div>
  );

  // ── Seitenkopf ──
  const conflictPeople = [...new Set(conflicts.map(c => personName.get(c.personId) ?? ''))].filter(Boolean);
  const freePeople = rows.filter(r => r.cells.reduce((s, c) => s + c.free, 0) > 8).map(r => r.p.name);
  const context = conflicts.length > 0
    ? tx`${namen(conflictPeople)} brauchen eine Umplanung.`
    : freePeople.length > 0 ? tx`Freie Kapazität haben ${namen(freePeople)}.` : tx('Alle Einsätze sind stimmig geplant.');
  const istTxt = istLeistungen.length === 0 ? tx('Noch keine Ist-Daten') : tx`Ist-Daten: ${istLeistungen.filter(i => i.fields.meldestatus?.key === 'vollstaendig').length} von ${istLeistungen.length} vollständig`;

  const empty = persons.length === 0;
  const heroEl = conflicts.length > 0 && tab === 'uebersicht' ? (
    <HeroBanner icon={<IconAlertTriangle size={18} />} action={{ label: tx('Konflikte ansehen'), onClick: () => setTab('konflikte') }}>
      <b>{namen(conflictPeople)}</b> {tx('haben überschrittene Kapazität, Abwesenheit oder Einsätze außerhalb der Laufzeit.')}
    </HeroBanner>
  ) : undefined;

  const kpis = tab === 'uebersicht' ? (
    <StatStrip>
      <StatStripItem title={tx('Freie Projektstunden')} value={`${nf(visFree, 0)} h`} tone="success" onClick={() => goPlan({}, 'u50')} />
      <StatStripItem title={tx('Engpässe')} value={bottlenecks.length} tone={bottlenecks.length > 0 ? 'warning' : 'default'} onClick={() => goPlan({}, 'ueber')} />
      <StatStripItem title={tx('Vorläufige Buchungen')} value={provList.length} onClick={() => goPlan({ prov: true })} />
      {financeOk && <StatStripItem title={tx('Zahlungseingänge (Prognose)')} value={money(zahlTotal, fc.reportCur)} onClick={() => setTab('forecast')} />}
    </StatStrip>
  ) : undefined;

  const aside = tab === 'uebersicht' ? (
    <>
      <WorkList
        title={tx('Vorläufige Buchungen bestätigen')}
        items={provList.map(b => ({
          id: b.record_id,
          title: `${personName.get(extractRecordId(b.fields.mitarbeiter) ?? '') ?? '—'} · ${projName.get(extractRecordId(b.fields.projekt) ?? '') ?? tx('Intern')}`,
          secondLine: <><span className="font-medium text-amber-700">{tx('vorläufig')}</span><span className="text-muted-foreground"> · {b.fields.von ? format(pdate(b.fields.von)!, 'dd.MM.') : ''} · {nf(b.fields.gesamtstunden ?? 0)} h</span></>,
          action: (() => { const go = flowActionFor('buchungen', 'verbindlichkeit', b.record_id, 'fest'); return go ? { label: tx('Fest'), onClick: () => confirmProv(b.record_id) } : undefined; })(),
        }))}
        onItemClick={id => { const b = bookById.get(id); if (b) crud.buchungen.openDetail(b); }}
        empty={{ text: tx('Keine vorläufigen Buchungen offen.'), action: { label: tx('Buchung anlegen'), onClick: () => openFlow('buchung-anlegen') } }}
      />
      <WorkList
        title={tx('Engpässe im Zeitraum')}
        items={bottlenecks.slice(0, 8).map(r => ({
          id: r.p.id, title: r.p.name,
          secondLine: <><span className="font-medium text-red-600">{tx`−${nf(r.cells.reduce((s, c) => s + c.over, 0))} h überbucht`}</span><span className="text-muted-foreground"> · {r.p.team}</span></>,
        }))}
        onItemClick={id => goPlan({ search: personName.get(id) ?? '' })}
        empty={{ text: tx('Keine Überbuchung im gewählten Zeitraum.') }}
      />
    </>
  ) : undefined;

  const primary = tab === 'konflikte' ? konfliktListe : tab === 'forecast' ? fcTable : tab === 'stammdaten' ? stammdaten : plantafel;

  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-900 p-1.5 text-slate-100" data-on-color>
        {tabs.map(t => (
          <button key={t.key} type="button" onClick={() => setTab(t.key)} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${tab === t.key ? 'bg-white/20' : 'hover:bg-white/10'}`}>
            {t.label}{t.badge ? <span className="ml-1.5 rounded-full bg-red-500 px-1.5 text-xs">{t.badge}</span> : null}
          </button>
        ))}
        <span className="ml-auto px-2 text-xs text-slate-300">{istTxt}</span>
      </nav>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{empty ? tx('Lege Teams und Mitarbeitende an, dann kannst du Buchungen planen.') : context}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {empty && crud.mitarbeitende.canWrite && <Button onClick={() => crud.mitarbeitende.openCreate({})}><IconPlus size={16} className="mr-1" />{tx('Erste Person anlegen')}</Button>}
          <Button asChild><a href="#/intents/buchung-anlegen"><IconPlus size={16} className="mr-1" />{tx('Buchung anlegen')}</a></Button>
          <Button asChild variant="outline"><a href="#/intents/abwesenheit-erfassen">{tx('Abwesenheit erfassen')}</a></Button>
          {financeOk && <Button asChild variant="outline"><a href="#/intents/rechnung-erfassen">{tx('Rechnung erfassen')}</a></Button>}
          {financeOk && <Button asChild variant="outline"><a href="#/intents/planstand-festhalten">{tx('Planstand festhalten')}</a></Button>}
        </div>
      </div>

      <DashboardGrid variant="wide" hero={heroEl} kpis={kpis} aside={aside} primary={primary} />

      <Dialog open={!!cellDlg} onOpenChange={o => { if (!o) setCellSel(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          {cellDlg && (
            <>
              <DialogHeader><DialogTitle>{cellDlg.p.name} · {cellDlg.col.sub}{!sameDay(cellDlg.col.start, cellDlg.col.end) && ` – ${format(cellDlg.col.end, 'dd.MM.')}`}</DialogTitle></DialogHeader>
              <div className="space-y-3 text-sm">
                {cellDlg.a.absent && <p className="rounded bg-gray-100 p-2">{reasonText(cellDlg.a)}</p>}
                <div className="rounded-lg bg-muted/50 p-3 space-y-1">
                  <div>{tx('Verfügbare Arbeitsstunden')}: <b>{nf(cellDlg.a.A)} h</b></div>
                  <div>{tx('Kundenprojektstunden')}: <b>{nf(cellDlg.a.C)} h</b> · {tx('Interne Planstunden')}: <b>{nf(cellDlg.a.I)} h</b></div>
                  <div>{tx('Auslastung')} = 100 × ({nf(cellDlg.a.C)} + {nf(cellDlg.a.I)}) / {nf(cellDlg.a.A)} = <b>{cellDlg.a.util == null ? '–' : `${nf(cellDlg.a.util, 2)} %`}</b> {cellDlg.a.util != null && <span className="text-muted-foreground">({tx('angezeigt')} {Math.round(cellDlg.a.util)} %, {tx('auf ganze Prozent gerundet')})</span>}</div>
                  <div>{tx('Noch buchbare Projektstunden')}: <b>{nf(cellDlg.a.free)} h</b> {cellDlg.a.over > 0 && <b className="text-red-600">· {tx('Überbuchung')} −{nf(cellDlg.a.over)} h</b>}</div>
                  <div className="text-xs text-muted-foreground">{inc ? tx('Feste und vorläufige Buchungen eingerechnet.') : tx('Nur feste Buchungen eingerechnet.')} {tx('Rest = Minimum aus (Projektkapazität − Kundenstunden) und (Arbeitszeit − Kunden- − interne Stunden), je Tag.')}</div>
                </div>
                <div>
                  <h4 className="mb-1 font-semibold">{tx('Buchungen')}</h4>
                  {cellDlg.books.length === 0 && <p className="text-muted-foreground">{tx('Keine Buchungen in diesem Zeitraum.')}</p>}
                  {cellDlg.books.map(b => (
                    <div key={b.key} className="flex flex-wrap items-center gap-2 border-t py-1.5">
                      <button type="button" className="min-w-0 flex-1 truncate text-left hover:underline" onClick={() => { const r = bookById.get(b.bookingId); if (r) { setCellSel(null); crud.buchungen.openDetail(r); } }}>
                        <b>{b.projekt}</b>{b.kunde && ` · ${b.kunde}`} — {nf(b.hoursIn(cellDlg.col.start, cellDlg.col.end))} h · {b.internal ? tx('intern') : b.fest ? tx('fest') : tx('vorläufig')}{b.outside && ` · ${tx('außerhalb Laufzeit')}`}
                      </button>
                      {!b.fest && !b.internal && flowActionFor('buchungen', 'verbindlichkeit', b.bookingId, 'fest') && <Button size="sm" onClick={() => { confirmProv(b.bookingId); setCellSel(null); }}>{tx('Auf „fest“')}</Button>}
                      <Button size="sm" variant="outline" onClick={() => { const go = flowActionFor('buchungen', 'von', b.bookingId); if (go) { setCellSel(null); go(); } }}>{tx('Ändern / teilen')}</Button>
                      <Button size="sm" variant="ghost" onClick={() => { const go = flowActionFor('buchungen', 'verbindlichkeit', b.bookingId, 'storniert'); if (go) { setCellSel(null); go(); } }}>{tx('Stornieren')}</Button>
                    </div>
                  ))}
                </div>
                <div>
                  <h4 className="mb-1 font-semibold">{tx('Tagesverteilung')}</h4>
                  <div className="max-h-48 overflow-y-auto">
                    {cellDlg.days.map(({ d, di }) => { const f = figures(di, inc); return (
                      <div key={dk(d)} className="grid grid-cols-[5rem_1fr_5rem_5rem] items-center gap-2 border-t py-0.5 text-xs">
                        <span>{format(d, 'EEEEEE dd.MM.', { locale: dateFnsLocale() })}</span>
                        <span className="truncate text-muted-foreground">{di.holiday ?? (di.absence > 0 ? di.absArt : '')}</span>
                        <span className="text-right">{nf(f.C + f.I)} / {nf(di.A)} h</span>
                        <span className={`text-right ${f.rest < -0.005 ? 'font-bold text-red-600' : ''}`}>{f.rest < -0.005 ? '−' : ''}{nf(Math.abs(f.rest))} h</span>
                      </div>
                    ); })}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {crud.buchungen.canWrite && <Button onClick={() => { const p = cellDlg.p; const col = cellDlg.col; setCellSel(null); crud.buchungen.openCreate({ mitarbeiter: p.id, von: format(col.start, 'yyyy-MM-dd'), bis: format(col.end, 'yyyy-MM-dd'), verbindlichkeit: 'vorlaeufig' }); }}><IconPlus size={14} className="mr-1" />{tx('Vorläufig buchen')}</Button>}
                  <Button variant="outline" onClick={() => { const p = cellDlg.p; setCellSel(null); crud.mitarbeitende.openDetail(p.rec); }}>{tx('Person öffnen')}</Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!fcDlg} onOpenChange={o => { if (!o) setFcSel(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          {fcDlg && (
            <>
              <DialogHeader><DialogTitle>{fcDlg.title}</DialogTitle></DialogHeader>
              <div className="space-y-1 text-sm">
                {fcDlg.ls.length === 0 && <p className="text-muted-foreground">{tx('Keine Positionen.')}</p>}
                {fcDlg.ls.map(l => (
                  <div key={l.id} className="border-t py-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 flex-1 truncate"><b>{l.kunde || '—'}</b> · {l.projekt}{!l.fest && <span className="ml-1 rounded bg-amber-100 px-1 text-xs text-amber-800">{tx('vorläufig')}</span>}</span>
                      <span className="font-medium">{l.rep != null ? money(l.rep, fc.reportCur) : tx('unvollständig')}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {format(l.date, 'dd.MM.yyyy')}{l.hours != null && ` · ${nf(l.hours)} h`} · {money(l.amount, l.cur)}
                      {l.kurs != null && l.cur !== fc.reportCur && ` · ${tx('Kurs')} ${nf(l.kurs, 4)}${l.kursTag ? ` (${tx('Stichtag')} ${l.kursTag})` : ''}`}
                      {l.dueDate && ` · ${tx('Vertragsfälligkeit')} ${format(l.dueDate, 'dd.MM.yyyy')} / ${tx('erwarteter Eingang')} ${format(l.date, 'dd.MM.yyyy')}`}
                      {l.assumption && ` · ${tx('Annahme: vertragliches Zahlungsziel')}`}
                      {l.missing.includes('satz') && ` · ${tx('Stundensatz fehlt')}`}{l.missing.includes('kurs') && ` · ${tx('Wechselkurs fehlt')}`}
                    </div>
                    {l.bookingIds.length > 0 && (
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        {l.bookingIds.slice(0, 6).map(id => { const b = bookById.get(id); return b ? <button key={id} type="button" className="rounded bg-muted px-1.5 text-xs hover:underline" onClick={() => { setFcSel(null); crud.buchungen.openDetail(b); }}>{personName.get(extractRecordId(b.fields.mitarbeiter) ?? '') ?? '—'}</button> : null; })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      {crud.surfaces}
    </div>
  );
}
