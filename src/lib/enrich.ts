import type { EnrichedAbwesenheiten, EnrichedArbeitszeitkalender, EnrichedBuchungen, EnrichedIstLeistungen, EnrichedMitarbeitende, EnrichedPlanstaende, EnrichedProjekte, EnrichedProjektquoten, EnrichedRechnungen, EnrichedTagesverteilung, EnrichedZahlungseingaenge } from '@/types/enriched';
import type { Abwesenheiten, Arbeitszeitkalender, Buchungen, IstLeistungen, Kunden, Mitarbeitende, Planstaende, Projekte, Projektquoten, Rechnungen, Tagesverteilung, Teams, Zahlungseingaenge } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface MitarbeitendeMaps {
  teamsMap: Map<string, Teams>;
}

export function enrichMitarbeitende(
  mitarbeitende: Mitarbeitende[],
  maps: MitarbeitendeMaps
): EnrichedMitarbeitende[] {
  return mitarbeitende.map(r => ({
    ...r,
    teamName: resolveDisplay(r.fields.team, maps.teamsMap, 'team_name'),
  }));
}

interface ArbeitszeitkalenderMaps {
  mitarbeitendeMap: Map<string, Mitarbeitende>;
}

export function enrichArbeitszeitkalender(
  arbeitszeitkalender: Arbeitszeitkalender[],
  maps: ArbeitszeitkalenderMaps
): EnrichedArbeitszeitkalender[] {
  return arbeitszeitkalender.map(r => ({
    ...r,
    mitarbeiterName: resolveDisplay(r.fields.mitarbeiter, maps.mitarbeitendeMap, 'vorname', 'nachname'),
  }));
}

interface ProjektquotenMaps {
  mitarbeitendeMap: Map<string, Mitarbeitende>;
}

export function enrichProjektquoten(
  projektquoten: Projektquoten[],
  maps: ProjektquotenMaps
): EnrichedProjektquoten[] {
  return projektquoten.map(r => ({
    ...r,
    mitarbeiterName: resolveDisplay(r.fields.mitarbeiter, maps.mitarbeitendeMap, 'vorname', 'nachname'),
  }));
}

interface AbwesenheitenMaps {
  mitarbeitendeMap: Map<string, Mitarbeitende>;
}

export function enrichAbwesenheiten(
  abwesenheiten: Abwesenheiten[],
  maps: AbwesenheitenMaps
): EnrichedAbwesenheiten[] {
  return abwesenheiten.map(r => ({
    ...r,
    mitarbeiterName: resolveDisplay(r.fields.mitarbeiter, maps.mitarbeitendeMap, 'vorname', 'nachname'),
  }));
}

interface ProjekteMaps {
  kundenMap: Map<string, Kunden>;
}

export function enrichProjekte(
  projekte: Projekte[],
  maps: ProjekteMaps
): EnrichedProjekte[] {
  return projekte.map(r => ({
    ...r,
    kundeName: resolveDisplay(r.fields.kunde, maps.kundenMap, 'firmenname'),
  }));
}

interface BuchungenMaps {
  mitarbeitendeMap: Map<string, Mitarbeitende>;
  projekteMap: Map<string, Projekte>;
}

export function enrichBuchungen(
  buchungen: Buchungen[],
  maps: BuchungenMaps
): EnrichedBuchungen[] {
  return buchungen.map(r => ({
    ...r,
    mitarbeiterName: resolveDisplay(r.fields.mitarbeiter, maps.mitarbeitendeMap, 'vorname', 'nachname'),
    projektName: resolveDisplay(r.fields.projekt, maps.projekteMap, 'bezeichnung'),
  }));
}

interface TagesverteilungMaps {
  buchungenMap: Map<string, Buchungen>;
}

export function enrichTagesverteilung(
  tagesverteilung: Tagesverteilung[],
  maps: TagesverteilungMaps
): EnrichedTagesverteilung[] {
  return tagesverteilung.map(r => ({
    ...r,
    buchungName: resolveDisplay(r.fields.buchung, maps.buchungenMap, 'bemerkung'),
  }));
}

interface RechnungenMaps {
  projekteMap: Map<string, Projekte>;
  kundenMap: Map<string, Kunden>;
}

export function enrichRechnungen(
  rechnungen: Rechnungen[],
  maps: RechnungenMaps
): EnrichedRechnungen[] {
  return rechnungen.map(r => ({
    ...r,
    projektName: resolveDisplay(r.fields.projekt, maps.projekteMap, 'bezeichnung'),
    kundeName: resolveDisplay(r.fields.kunde, maps.kundenMap, 'firmenname'),
  }));
}

interface ZahlungseingaengeMaps {
  rechnungenMap: Map<string, Rechnungen>;
}

export function enrichZahlungseingaenge(
  zahlungseingaenge: Zahlungseingaenge[],
  maps: ZahlungseingaengeMaps
): EnrichedZahlungseingaenge[] {
  return zahlungseingaenge.map(r => ({
    ...r,
    rechnungName: resolveDisplay(r.fields.rechnung, maps.rechnungenMap, 'rechnungsnummer'),
  }));
}

interface IstLeistungenMaps {
  mitarbeitendeMap: Map<string, Mitarbeitende>;
  projekteMap: Map<string, Projekte>;
}

export function enrichIstLeistungen(
  istLeistungen: IstLeistungen[],
  maps: IstLeistungenMaps
): EnrichedIstLeistungen[] {
  return istLeistungen.map(r => ({
    ...r,
    mitarbeiterName: resolveDisplay(r.fields.mitarbeiter, maps.mitarbeitendeMap, 'vorname', 'nachname'),
    projektName: resolveDisplay(r.fields.projekt, maps.projekteMap, 'bezeichnung'),
  }));
}

interface PlanstaendeMaps {
  mitarbeitendeMap: Map<string, Mitarbeitende>;
  projekteMap: Map<string, Projekte>;
}

export function enrichPlanstaende(
  planstaende: Planstaende[],
  maps: PlanstaendeMaps
): EnrichedPlanstaende[] {
  return planstaende.map(r => ({
    ...r,
    mitarbeiterName: resolveDisplay(r.fields.mitarbeiter, maps.mitarbeitendeMap, 'vorname', 'nachname'),
    projektName: resolveDisplay(r.fields.projekt, maps.projekteMap, 'bezeichnung'),
  }));
}
