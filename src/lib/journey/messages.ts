/**
 * Required-field messages — WRITTEN BY THE BUILD AGENT, never by a heuristic.
 *
 * The layer knows two things about an empty required field: that it is
 * required and what its label is. Out of that it can only say „„Anreise" ist
 * ein Pflichtfeld". What the person should do instead („Bitte einen Gast
 * auswählen.") is meaning, and meaning is the agent's: the Phase-2 orchestrator
 * writes one short instruction per required field — what is needed, not why — to
 * `.intents-staging/messages.json`, the integration step validates it against
 * the app metadata and renders it into the block below. Scaffold updates keep
 * the block. Do not edit outside the markers.
 *
 * Every door reads this and nothing else: `useStepForm` (flows and public
 * pages), the generated {Entity}Dialog and the public form's server-error line.
 * A field without a sentence falls back to the label sentence — never to a
 * bare „Dieses Feld ist erforderlich".
 *
 * Required fields per entity (from the base view):
 *   - teams: team_name (Teamname)
 *   - mitarbeitende: vorname (Vorname), nachname (Nachname), team (Team), erfahrungsstufe (Erfahrungsstufe), rolle (Rolle)
 *   - arbeitszeitkalender: mitarbeiter (Mitarbeiter), gueltig_ab (Gültig ab)
 *   - projektquoten: mitarbeiter (Mitarbeiter), quote_prozent (Projektquote in Prozent), gueltig_von (Gültig von)
 *   - abwesenheiten: mitarbeiter (Mitarbeiter), art (Art), von (Von), bis (Bis)
 *   - feiertage: datum (Datum), bezeichnung (Bezeichnung)
 *   - kunden: firmenname (Firmenname)
 *   - projekte: bezeichnung (Projektbezeichnung), projektart (Projektart)
 *   - wechselkurse: von_waehrung (Von Währung), berichtswaehrung (Berichtswährung), kurs (Wechselkurs), stichtag (Stichtag)
 *   - buchungen: mitarbeiter (Mitarbeiter), projekt (Projekt), von (Von), bis (Bis), gesamtstunden (Gesamtstunden), verbindlichkeit (Verbindlichkeit)
 *   - tagesverteilung: buchung (Buchung), tag (Tag), stunden (Stunden)
 *   - rechnungen: projekt (Projekt), rechnungsnummer (Rechnungsnummer), rechnungsdatum (Rechnungsdatum), betrag (Betrag)
 *   - zahlungseingaenge: rechnung (Rechnung), zahlungsdatum (Zahlungsdatum), betrag (Betrag)
 *   - ist_leistungen: mitarbeiter (Mitarbeiter), projekt (Projekt), leistungsdatum (Leistungsdatum)
 *   - planstaende: stichtag (Stichtag)
 */
import { t, tx } from '@/i18n';
import { labelOf, type EntityKey } from './rules';

/** The writable fields of each entity — the keys a message may address (generated). */
export interface MessageFields {
  "teams": "team_name" | "beschreibung";
  "mitarbeitende": "vorname" | "nachname" | "email" | "team" | "erfahrungsstufe" | "rolle" | "eintrittsdatum" | "aktiv";
  "arbeitszeitkalender": "mitarbeiter" | "gueltig_ab" | "wochenstunden" | "stunden_montag" | "stunden_dienstag" | "stunden_mittwoch" | "stunden_donnerstag" | "stunden_freitag" | "stunden_samstag" | "stunden_sonntag";
  "projektquoten": "mitarbeiter" | "quote_prozent" | "gueltig_von" | "gueltig_bis";
  "abwesenheiten": "mitarbeiter" | "art" | "von" | "bis" | "stunden_pro_tag" | "bemerkung";
  "feiertage": "datum" | "bezeichnung" | "region";
  "kunden": "firmenname" | "ansprech_vorname" | "ansprech_nachname" | "email" | "zahlungsziel_tage" | "erfahrungsabweichung_tage" | "begruendung" | "rechnungsrhythmus" | "waehrung";
  "projekte": "bezeichnung" | "projektart" | "kunde" | "laufzeit_von" | "laufzeit_bis" | "waehrung" | "stundensatz" | "satz_gueltig_ab" | "rechnungsrhythmus" | "zahlungsziel_tage" | "erfahrungsabweichung_tage";
  "wechselkurse": "von_waehrung" | "berichtswaehrung" | "kurs" | "stichtag" | "gueltig_ab";
  "buchungen": "mitarbeiter" | "projekt" | "von" | "bis" | "gesamtstunden" | "verbindlichkeit" | "leistungsart" | "bemerkung";
  "tagesverteilung": "buchung" | "tag" | "stunden";
  "rechnungen": "projekt" | "kunde" | "rechnungsnummer" | "rechnungsdatum" | "faelligkeitsdatum" | "betrag" | "waehrung" | "status";
  "zahlungseingaenge": "rechnung" | "zahlungsdatum" | "betrag" | "waehrung";
  "ist_leistungen": "mitarbeiter" | "projekt" | "leistungsdatum" | "ist_stunden" | "meldestatus";
  "planstaende": "stichtag" | "bezeichnung" | "mitarbeiter" | "projekt" | "zeitraum_von" | "zeitraum_bis" | "plan_stunden" | "plan_betrag" | "waehrung";
}
export type MessageFieldKey<E extends EntityKey> = E extends keyof MessageFields ? MessageFields[E] : never;

export const REQUIRED_MESSAGES: { [E in EntityKey]?: Partial<Record<MessageFieldKey<E>, string>> } = {
  // <custom:messages>
  teams: { team_name: "Bitte den Teamnamen eingeben." },
  mitarbeitende: { vorname: "Bitte den Vornamen eingeben.", nachname: "Bitte den Nachnamen eingeben.", team: "Bitte ein Team auswählen.", erfahrungsstufe: "Bitte die Erfahrungsstufe wählen.", rolle: "Bitte eine Rolle wählen." },
  arbeitszeitkalender: { mitarbeiter: "Bitte eine Person auswählen.", gueltig_ab: "Bitte das Gültigkeitsdatum wählen." },
  projektquoten: { mitarbeiter: "Bitte eine Person auswählen.", quote_prozent: "Bitte die Projektquote in Prozent eingeben.", gueltig_von: "Bitte den Beginn der Gültigkeit wählen." },
  abwesenheiten: { mitarbeiter: "Bitte eine Person auswählen.", art: "Bitte die Art der Abwesenheit wählen.", von: "Bitte den ersten Abwesenheitstag wählen.", bis: "Bitte den letzten Abwesenheitstag wählen." },
  feiertage: { datum: "Bitte das Datum wählen.", bezeichnung: "Bitte die Bezeichnung eingeben." },
  kunden: { firmenname: "Bitte den Firmennamen eingeben." },
  projekte: { bezeichnung: "Bitte die Projektbezeichnung eingeben.", projektart: "Bitte die Projektart wählen." },
  wechselkurse: { von_waehrung: "Bitte die Ausgangswährung eingeben.", berichtswaehrung: "Bitte die Berichtswährung eingeben.", kurs: "Bitte den Wechselkurs eingeben.", stichtag: "Bitte den Stichtag wählen." },
  buchungen: { mitarbeiter: "Bitte eine Person auswählen.", projekt: "Bitte ein Projekt auswählen.", von: "Bitte den Start der Buchung wählen.", bis: "Bitte das Ende der Buchung wählen.", gesamtstunden: "Bitte die Gesamtstunden eingeben.", verbindlichkeit: "Bitte vorläufig oder fest wählen." },
  tagesverteilung: { buchung: "Bitte eine Buchung auswählen.", tag: "Bitte den Tag wählen.", stunden: "Bitte die Stunden eingeben." },
  rechnungen: { projekt: "Bitte ein Projekt auswählen.", rechnungsnummer: "Bitte die Rechnungsnummer eingeben.", rechnungsdatum: "Bitte das Rechnungsdatum wählen.", betrag: "Bitte den Rechnungsbetrag eingeben." },
  zahlungseingaenge: { rechnung: "Bitte eine Rechnung auswählen.", zahlungsdatum: "Bitte das Zahlungsdatum wählen.", betrag: "Bitte den gezahlten Betrag eingeben." },
  ist_leistungen: { mitarbeiter: "Bitte eine Person auswählen.", projekt: "Bitte ein Projekt auswählen.", leistungsdatum: "Bitte das Leistungsdatum wählen." },
  planstaende: { stichtag: "Bitte den Stichtag wählen." },
  // </custom:messages>
};

/** The sentence shown when `key` of `entity` is required and empty — the
 *  agent's own text (translated at runtime like every page string), else the
 *  label sentence. Call it while rendering, not at module scope. */
export function requiredMessage(entity: EntityKey, key: string): string {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  if (own && own.trim()) return tx(own);
  return t('v_required', { label: labelOf(entity, key) });
}

/** True when the agent wrote a sentence for the field. */
export function hasOwnMessage(entity: EntityKey, key: string): boolean {
  const own = (REQUIRED_MESSAGES as Record<string, Record<string, string | undefined> | undefined>)[entity]?.[key];
  return Boolean(own && own.trim());
}
