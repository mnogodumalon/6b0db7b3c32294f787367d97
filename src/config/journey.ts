/**
 * Occupancy semantics — DECIDED BY THE PLAN when it has a no_overlap check
 * (rendered below, generator-owned), else by the build agent, never by a
 * heuristic. Without a plan the Phase-2 orchestrator writes its decision to
 * `.intents-staging/occupancy.json` (stay pair, booked resource, statuses
 * that do not occupy); the integration step validates it against the app
 * metadata and renders it into the block below. Do not edit outside the markers.
 *
 * Both doors read this and nothing else: `occupancyFor` (internal flows AND
 * public pages) and the owner service (the public grant's occupancy read).
 * No rule for an entity = no availability calendar, no occupancy claim —
 * a plain date field pair is shown instead.
 *
 * Facts from the metadata — candidates, NOT decisions:
 *   - teams: no date pair, no references
 *   - mitarbeitende: applookups team→teams · lookups erfahrungsstufe[junior|professional|senior|lead], rolle[planner|team_lead|gf|finance|admin|mitarbeitende]
 *   - arbeitszeitkalender: applookups mitarbeiter→mitarbeitende
 *   - projektquoten: date pairs gueltig_von+gueltig_bis · applookups mitarbeiter→mitarbeitende
 *   - abwesenheiten: date pairs von+bis · applookups mitarbeiter→mitarbeitende · lookups art[urlaub|krank|schulung|sonstiges]
 *   - feiertage: no date pair, no references
 *   - kunden: lookups rechnungsrhythmus[monatsende|woechentlich|projektende]
 *   - projekte: date pairs laufzeit_von+laufzeit_bis · applookups kunde→kunden · lookups projektart[kunde|intern], rechnungsrhythmus[monatsende|woechentlich|projektende]
 *   - wechselkurse: no date pair, no references
 *   - buchungen: date pairs von+bis · applookups mitarbeiter→mitarbeitende, projekt→projekte · lookups verbindlichkeit[vorlaeufig|fest|storniert], leistungsart[projektarbeit|intern|beratung|support]
 *   - tagesverteilung: applookups buchung→buchungen
 *   - rechnungen: applookups projekt→projekte, kunde→kunden · lookups status[offen|teilbezahlt|bezahlt]
 *   - zahlungseingaenge: applookups rechnung→rechnungen
 *   - ist_leistungen: applookups mitarbeiter→mitarbeitende, projekt→projekte · lookups meldestatus[ausstehend|nullwert|vollstaendig]
 *   - planstaende: date pairs zeitraum_von+zeitraum_bis · applookups mitarbeiter→mitarbeitende, projekt→projekte
 */
import type { EntityKey } from '@/lib/journey/rules';

export interface OccupancyRule {
  /** Arrival / departure fields (the departure day is exclusive). */
  from: string;
  to: string;
  /** applookup field naming the booked RESOURCE (room, vehicle, court).
   *  Omit when the entity itself is the one resource (a single holiday flat). */
  resource?: string;
  /** lookup field + the keys that mean "does NOT occupy" (cancelled, no-show). */
  statusField?: string;
  freeKeys?: string[];
}

export const OCCUPANCY: Partial<Record<EntityKey, OccupancyRule>> = {
  // <custom:occupancy>
  // decided by the plan (its no_overlap checks) — generator-owned, the build agent's decision is ignored
  buchungen: { from: 'von', to: 'bis', resource: 'mitarbeiter', statusField: 'verbindlichkeit', freeKeys: ['storniert'] },
  // </custom:occupancy>
};

/**
 * A record of the KEY entity is TAKEN while a record of `entity` points at it
 * through `field` — a slot with a booking, a seat with a ticket. Generated
 * from the plan's blocking `unique` check on that reference (05.10.2026:
 * the salon's public page offered booked slots again). Pickers on both
 * doors leave taken records out (useRecordSearch); a public page reads only
 * `field` of `entity` — never who booked. Generator-owned: no markers.
 */
export interface TakenRule {
  entity: EntityKey;
  field: string;
}

export const TAKEN_BY: Partial<Record<EntityKey, TakenRule>> = {
};
