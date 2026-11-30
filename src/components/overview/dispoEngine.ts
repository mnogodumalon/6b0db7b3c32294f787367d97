import { addDays, differenceInCalendarDays, endOfISOWeek, endOfMonth, format, parseISO, startOfDay } from 'date-fns';
import type { Abwesenheiten, Arbeitszeitkalender, Buchungen, Feiertage, Kunden, Mitarbeitende, Projekte, Projektquoten, Rechnungen, Tagesverteilung, Wechselkurse, Zahlungseingaenge } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

export const dk = (d: Date) => format(d, 'yyyy-MM-dd');
export const pdate = (s?: string | null): Date | null => (s ? parseISO(s.slice(0, 10)) : null);
const lk = (v: { key: string } | undefined | null) => v?.key ?? '';

export interface Item { bookingId: string; projektId: string | null; hours: number; fest: boolean; internal: boolean; outside: boolean }
export interface DayInfo { base: number; A: number; holiday: string | null; absence: number; absArt: string | null; quota: number; Qh: number; items: Item[] }
export interface Model { get: (pid: string, d: Date) => DayInfo; cache: Map<string, Map<string, DayInfo>> }

const WD: (keyof Arbeitszeitkalender['fields'])[] = ['stunden_sonntag', 'stunden_montag', 'stunden_dienstag', 'stunden_mittwoch', 'stunden_donnerstag', 'stunden_freitag', 'stunden_samstag'];

export interface ModelInput {
  mitarbeitende: Mitarbeitende[]; kalender: Arbeitszeitkalender[]; quoten: Projektquoten[]; abwesenheiten: Abwesenheiten[];
  feiertage: Feiertage[]; buchungen: Buchungen[]; tagesverteilung: Tagesverteilung[]; projekte: Projekte[];
}

export function buildModel(inp: ModelInput): Model {
  const holidays = new Map<string, string>();
  for (const f of inp.feiertage) { const d = f.fields.datum?.slice(0, 10); if (d) holidays.set(d, f.fields.bezeichnung ?? ''); }
  const kalBy = new Map<string, Arbeitszeitkalender[]>();
  for (const k of inp.kalender) { const id = extractRecordId(k.fields.mitarbeiter); if (!id) continue; (kalBy.get(id) ?? kalBy.set(id, []).get(id)!).push(k); }
  for (const l of kalBy.values()) l.sort((a, b) => (a.fields.gueltig_ab ?? '').localeCompare(b.fields.gueltig_ab ?? ''));
  const quoBy = new Map<string, Projektquoten[]>();
  for (const q of inp.quoten) { const id = extractRecordId(q.fields.mitarbeiter); if (!id) continue; (quoBy.get(id) ?? quoBy.set(id, []).get(id)!).push(q); }
  const absBy = new Map<string, Abwesenheiten[]>();
  for (const a of inp.abwesenheiten) { const id = extractRecordId(a.fields.mitarbeiter); if (!id) continue; (absBy.get(id) ?? absBy.set(id, []).get(id)!).push(a); }
  const pMap = new Map(inp.projekte.map(p => [p.record_id, p]));
  const cache = new Map<string, Map<string, DayInfo>>();

  const compute = (pid: string, d: Date): DayInfo => {
    const key = dk(d);
    const kal = (kalBy.get(pid) ?? []).filter(k => (k.fields.gueltig_ab ?? '0000') <= key).pop();
    const wd = d.getDay();
    let base = 0;
    if (kal) {
      const anyDay = WD.some(f => typeof kal.fields[f] === 'number');
      if (anyDay) base = Number(kal.fields[WD[wd]] ?? 0);
      else base = wd >= 1 && wd <= 5 ? (kal.fields.wochenstunden ?? 40) / 5 : 0;
    } else base = wd >= 1 && wd <= 5 ? 8 : 0;
    const holiday = holidays.get(key) ?? null;
    let absence = 0; let absArt: string | null = null;
    for (const a of absBy.get(pid) ?? []) {
      const von = a.fields.von?.slice(0, 10); const bis = (a.fields.bis ?? a.fields.von)?.slice(0, 10);
      if (!von || !bis || key < von || key > bis) continue;
      const h = Math.min(base, a.fields.stunden_pro_tag ?? base);
      if (h > absence) { absence = h; absArt = a.fields.art?.label ?? null; }
    }
    const q = (quoBy.get(pid) ?? []).filter(x => (x.fields.gueltig_von ?? '0000') <= key && (!x.fields.gueltig_bis || key <= x.fields.gueltig_bis.slice(0, 10))).pop();
    const quota = q?.fields.quote_prozent ?? 100;
    const A = holiday ? 0 : Math.max(0, base - absence);
    return { base, A, holiday, absence: holiday ? 0 : absence, absArt, quota, Qh: (A * quota) / 100, items: [] };
  };
  const get = (pid: string, d: Date): DayInfo => {
    const key = dk(d);
    let m = cache.get(pid); if (!m) { m = new Map(); cache.set(pid, m); }
    let di = m.get(key); if (!di) { di = compute(pid, d); m.set(key, di); }
    return di;
  };

  const tvBy = new Map<string, Tagesverteilung[]>();
  for (const t of inp.tagesverteilung) { const id = extractRecordId(t.fields.buchung); if (!id) continue; (tvBy.get(id) ?? tvBy.set(id, []).get(id)!).push(t); }

  for (const b of inp.buchungen) {
    const status = lk(b.fields.verbindlichkeit);
    if (status === 'storniert') continue;
    const pid = extractRecordId(b.fields.mitarbeiter); if (!pid) continue;
    const von = pdate(b.fields.von); if (!von) continue;
    const bis = pdate(b.fields.bis) ?? von;
    const projId = extractRecordId(b.fields.projekt);
    const proj = projId ? pMap.get(projId) : undefined;
    const internal = lk(b.fields.leistungsart) === 'intern' || lk(proj?.fields.projektart) === 'intern' || !proj;
    const fest = status !== 'vorlaeufig';
    const place = (d: Date, hours: number) => {
      if (!(hours > 0)) return;
      const key = dk(d);
      const outside = !!proj && ((proj.fields.laufzeit_von && key < proj.fields.laufzeit_von.slice(0, 10)) || (proj.fields.laufzeit_bis && key > proj.fields.laufzeit_bis.slice(0, 10)));
      get(pid, d).items.push({ bookingId: b.record_id, projektId: projId, hours, fest, internal, outside: !!outside });
    };
    const tv = tvBy.get(b.record_id);
    if (tv && tv.length) { for (const t of tv) { const d = pdate(t.fields.tag); if (d) place(d, t.fields.stunden ?? 0); } continue; }
    const n = Math.min(400, differenceInCalendarDays(bis, von) + 1);
    if (n < 1) continue;
    const days = Array.from({ length: n }, (_, i) => addDays(von, i));
    let elig = days.filter(d => get(pid, d).A > 0);
    if (!elig.length) elig = days.filter(d => get(pid, d).base > 0);
    if (!elig.length) elig = days;
    const per = (b.fields.gesamtstunden ?? 0) / elig.length;
    for (const d of elig) place(d, per);
  }
  return { get, cache };
}

export function figures(d: DayInfo, inc: boolean) {
  let C = 0; let I = 0;
  for (const it of d.items) { if (!it.fest && !inc) continue; if (it.internal) I += it.hours; else C += it.hours; }
  const rest = Math.min(d.Qh - C, d.A - C - I);
  return { C, I, rest };
}

export interface Agg {
  A: number; C: number; I: number; free: number; over: number; util: number | null;
  absent: boolean; reason: string | null; hasProv: boolean; bookingIds: Set<string>; conflictDay: boolean;
}
export function aggregate(model: Model, pid: string, a: Date, b: Date, inc: boolean): Agg {
  const r: Agg = { A: 0, C: 0, I: 0, free: 0, over: 0, util: null, absent: false, reason: null, hasProv: false, bookingIds: new Set(), conflictDay: false };
  let hol = 0; let abs = 0; let work = 0; const arts = new Set<string>();
  const n = differenceInCalendarDays(b, a) + 1;
  for (let i = 0; i < n; i++) {
    const d = model.get(pid, addDays(a, i));
    const f = figures(d, inc);
    r.A += d.A; r.C += f.C; r.I += f.I;
    if (f.rest > 0) r.free += f.rest; else if (f.rest < -0.005 && (f.C + f.I > 0)) { r.over += -f.rest; r.conflictDay = true; }
    if (d.base > 0) { work++; if (d.holiday) hol++; else if (d.absence >= d.base) { abs++; if (d.absArt) arts.add(d.absArt); } }
    for (const it of d.items) { if (!it.fest) { if (inc) r.hasProv = true; else continue; } r.bookingIds.add(it.bookingId); }
  }
  r.util = r.A > 0 ? (100 * (r.C + r.I)) / r.A : null;
  if (r.A === 0) {
    r.absent = true;
    r.reason = work === 0 ? 'keine-arbeitszeit' : abs > 0 ? `abwesend:${[...arts].join(', ')}` : hol > 0 ? 'feiertag' : 'keine-arbeitszeit';
    if (r.C + r.I > 0) r.conflictDay = true;
  }
  return r;
}

export type ConflictType = 'ueberschreitung' | 'projektkapazitaet' | 'abwesenheit' | 'ausserhalb';
export interface Conflict { id: string; personId: string; type: ConflictType; days: string[]; hours: number; bookingIds: string[]; projektIds: string[]; provOnly: boolean }

export function findConflicts(model: Model, inc: boolean, since: Date): Conflict[] {
  const sinceKey = dk(since);
  const day = (inc: boolean) => {
    const out = new Map<string, { pid: string; type: ConflictType; day: string; hours: number; bookings: Set<string>; projekte: Set<string> }>();
    for (const [pid, m] of model.cache) for (const [key, d] of m) {
      if (key < sinceKey || !d.items.length) continue;
      const items = d.items.filter(i => i.fest || inc);
      if (!items.length) continue;
      const f = figures(d, inc);
      const push = (type: ConflictType, hours: number, its: Item[]) => {
        const k = `${pid}|${type}|${key}`;
        out.set(k, { pid, type, day: key, hours, bookings: new Set(its.map(i => i.bookingId)), projekte: new Set(its.map(i => i.projektId ?? '').filter(Boolean)) });
      };
      if (d.A === 0 && (d.holiday || d.absence > 0)) push('abwesenheit', f.C + f.I, items);
      else if (d.A > 0 && f.C + f.I > d.A + 0.005) push('ueberschreitung', f.C + f.I - d.A, items);
      else if (d.A > 0 && f.C > d.Qh + 0.005) push('projektkapazitaet', f.C - d.Qh, items);
      const out2 = items.filter(i => i.outside);
      if (out2.length) push('ausserhalb', out2.reduce((s, i) => s + i.hours, 0), out2);
    }
    return out;
  };
  const withProv = day(inc);
  const festOnly = inc ? day(false) : withProv;
  const groups = new Map<string, Conflict>();
  for (const [k, v] of withProv) {
    const g = `${v.pid}|${v.type}`;
    const prov = inc && !festOnly.has(k);
    const c = groups.get(g) ?? { id: g, personId: v.pid, type: v.type, days: [], hours: 0, bookingIds: [], projektIds: [], provOnly: true };
    c.days.push(v.day); c.hours += v.hours;
    for (const b of v.bookings) if (!c.bookingIds.includes(b)) c.bookingIds.push(b);
    for (const p of v.projekte) if (!c.projektIds.includes(p)) c.projektIds.push(p);
    if (!prov) c.provOnly = false;
    groups.set(g, c);
  }
  const list = [...groups.values()];
  for (const c of list) c.days.sort();
  return list.sort((a, b) => a.days[0].localeCompare(b.days[0]));
}

// ───────────── Forecast ─────────────
export interface Line {
  id: string; kind: 'leistung' | 'rechnung' | 'zahlung'; date: Date; dueDate?: Date;
  kunde: string; projekt: string; hours?: number; amount: number; cur: string; rep: number | null;
  kurs: number | null; kursTag?: string; fest: boolean; assumption: boolean; missing: ('satz' | 'kurs')[];
  bookingIds: string[]; invoiceNo?: string;
}
export interface ForecastInput {
  model: Model; projekte: Project[]; kunden: Kunden[]; rechnungen: Rechnungen[]; zahlungen: Zahlungseingaenge[]; kurse: Wechselkurse[]; today: Date;
}
type Project = Projekte;

export function buildForecast(inp: ForecastInput): { lines: Line[]; reportCur: string } {
  const reportCur = inp.kurse[0]?.fields.berichtswaehrung ?? 'EUR';
  const kMap = new Map(inp.kunden.map(k => [k.record_id, k]));
  const pMap = new Map(inp.projekte.map(p => [p.record_id, p]));
  const kurs = (cur: string, d: Date): { k: number | null; tag?: string } => {
    if (cur === reportCur) return { k: 1 };
    const key = dk(d);
    const c = inp.kurse.filter(x => x.fields.von_waehrung === cur && x.fields.berichtswaehrung === reportCur && (x.fields.gueltig_ab ?? x.fields.stichtag ?? '0000').slice(0, 10) <= key && typeof x.fields.kurs === 'number')
      .sort((a, b) => (a.fields.gueltig_ab ?? a.fields.stichtag ?? '').localeCompare(b.fields.gueltig_ab ?? b.fields.stichtag ?? '')).pop();
    return c ? { k: c.fields.kurs ?? null, tag: (c.fields.stichtag ?? c.fields.gueltig_ab)?.slice(0, 10) } : { k: null };
  };
  const conv = (amount: number, cur: string, d: Date) => { const r = kurs(cur, d); return { rep: r.k == null ? null : amount * r.k, kurs: r.k, kursTag: r.tag }; };
  const terms = (p?: Project) => {
    const k = p ? kMap.get(extractRecordId(p.fields.kunde) ?? '') : undefined;
    const ziel = p?.fields.zahlungsziel_tage ?? k?.fields.zahlungsziel_tage ?? 30;
    const abwRaw = p?.fields.erfahrungsabweichung_tage ?? k?.fields.erfahrungsabweichung_tage;
    const rhythm = lk(p?.fields.rechnungsrhythmus) || lk(k?.fields.rechnungsrhythmus) || 'monatsende';
    const cur = p?.fields.waehrung ?? k?.fields.waehrung ?? 'EUR';
    return { k, ziel, abw: abwRaw ?? 0, assumption: abwRaw == null, rhythm, cur };
  };
  const lines: Line[] = [];
  const lastInvoice = new Map<string, string>();
  for (const r of inp.rechnungen) { const p = extractRecordId(r.fields.projekt); const d = r.fields.rechnungsdatum?.slice(0, 10); if (p && d && d > (lastInvoice.get(p) ?? '')) lastInvoice.set(p, d); }
  const paid = new Map<string, number>();
  for (const z of inp.zahlungen) { const id = extractRecordId(z.fields.rechnung); if (id) paid.set(id, (paid.get(id) ?? 0) + (z.fields.betrag ?? 0)); }
  const today = startOfDay(inp.today);

  // planned services → invoice/payment groups
  const svc = new Map<string, { pid: string; date: Date; fest: boolean; hours: number; bookings: Set<string> }>();
  for (const [, m] of inp.model.cache) for (const [key, d] of m) {
    for (const it of d.items) {
      if (it.internal || !it.projektId) continue;
      if (key <= (lastInvoice.get(it.projektId) ?? '')) continue;
      const g = `${it.projektId}|${key}|${it.fest}`;
      const e = svc.get(g) ?? { pid: it.projektId, date: parseISO(key), fest: it.fest, hours: 0, bookings: new Set<string>() };
      e.hours += it.hours; e.bookings.add(it.bookingId); svc.set(g, e);
    }
  }
  const inv = new Map<string, { pid: string; date: Date; fest: boolean; hours: number; amount: number; missing: Set<'satz' | 'kurs'>; bookings: Set<string> }>();
  for (const [g, s] of svc) {
    const p = pMap.get(s.pid); const t = terms(p);
    const rateOk = typeof p?.fields.stundensatz === 'number' && !(p.fields.satz_gueltig_ab && dk(s.date) < p.fields.satz_gueltig_ab.slice(0, 10));
    const amount = rateOk ? s.hours * (p!.fields.stundensatz ?? 0) : 0;
    const c = conv(amount, t.cur, s.date);
    lines.push({ id: `L|${g}`, kind: 'leistung', date: s.date, kunde: t.k?.fields.firmenname ?? '', projekt: p?.fields.bezeichnung ?? '', hours: s.hours, amount, cur: t.cur, rep: rateOk ? c.rep : null, kurs: c.kurs, kursTag: c.kursTag, fest: s.fest, assumption: false, missing: [...(rateOk ? [] : ['satz' as const]), ...(rateOk && c.rep == null ? ['kurs' as const] : [])], bookingIds: [...s.bookings] });
    let invDate = t.rhythm === 'woechentlich' ? endOfISOWeek(s.date) : t.rhythm === 'projektende' ? (pdate(p?.fields.laufzeit_bis) ?? endOfMonth(s.date)) : endOfMonth(s.date);
    if (invDate < today) invDate = today;
    const ig = `${s.pid}|${dk(invDate)}|${s.fest}`;
    const e = inv.get(ig) ?? { pid: s.pid, date: invDate, fest: s.fest, hours: 0, amount: 0, missing: new Set(), bookings: new Set<string>() };
    e.hours += s.hours; e.amount += amount; for (const b of s.bookings) e.bookings.add(b);
    if (!rateOk) e.missing.add('satz');
    inv.set(ig, e);
  }
  for (const [ig, e] of inv) {
    const p = pMap.get(e.pid); const t = terms(p);
    const due = addDays(e.date, t.ziel); const pay = addDays(due, t.abw);
    const c1 = conv(e.amount, t.cur, e.date); const c2 = conv(e.amount, t.cur, pay);
    const base = { kunde: t.k?.fields.firmenname ?? '', projekt: p?.fields.bezeichnung ?? '', hours: e.hours, amount: e.amount, cur: t.cur, fest: e.fest, bookingIds: [...e.bookings] };
    lines.push({ ...base, id: `R|${ig}`, kind: 'rechnung', date: e.date, rep: c1.rep, kurs: c1.kurs, kursTag: c1.kursTag, assumption: false, missing: [...e.missing, ...(e.amount > 0 && c1.rep == null ? ['kurs' as const] : [])] });
    lines.push({ ...base, id: `Z|${ig}`, kind: 'zahlung', date: pay < today ? today : pay, dueDate: due, rep: c2.rep, kurs: c2.kurs, kursTag: c2.kursTag, assumption: t.assumption, missing: [...e.missing, ...(e.amount > 0 && c2.rep == null ? ['kurs' as const] : [])] });
  }
  // actual invoices: open amount replaces the invoice forecast
  for (const r of inp.rechnungen) {
    if (lk(r.fields.status) === 'bezahlt') continue;
    const open = (r.fields.betrag ?? 0) - (paid.get(r.record_id) ?? 0);
    if (open <= 0.005) continue;
    const p = pMap.get(extractRecordId(r.fields.projekt) ?? ''); const t = terms(p);
    const k = kMap.get(extractRecordId(r.fields.kunde) ?? '') ?? t.k;
    const kz = p?.fields.zahlungsziel_tage ?? k?.fields.zahlungsziel_tage ?? 30;
    const abwRaw = p?.fields.erfahrungsabweichung_tage ?? k?.fields.erfahrungsabweichung_tage;
    const rd = pdate(r.fields.rechnungsdatum) ?? today;
    const due = pdate(r.fields.faelligkeitsdatum) ?? addDays(rd, kz);
    let pay = addDays(due, abwRaw ?? 0); if (pay < today) pay = today;
    const cur = r.fields.waehrung ?? t.cur;
    const c1 = conv(open, cur, rd); const c2 = conv(open, cur, pay);
    const base = { kunde: k?.fields.firmenname ?? '', projekt: p?.fields.bezeichnung ?? '', amount: open, cur, fest: true, bookingIds: [] as string[], invoiceNo: r.fields.rechnungsnummer };
    lines.push({ ...base, id: `RI|${r.record_id}`, kind: 'rechnung', date: rd, rep: c1.rep, kurs: c1.kurs, kursTag: c1.kursTag, assumption: false, missing: c1.rep == null ? ['kurs'] : [] });
    lines.push({ ...base, id: `ZI|${r.record_id}`, kind: 'zahlung', date: pay, dueDate: due, rep: c2.rep, kurs: c2.kurs, kursTag: c2.kursTag, assumption: abwRaw == null, missing: c2.rep == null ? ['kurs'] : [] });
  }
  return { lines, reportCur };
}
