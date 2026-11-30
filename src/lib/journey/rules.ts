/**
 * Field rules — GENERATED from the app metadata. Do not edit.
 *
 * The mechanical truth about every field: what kind it is, whether the
 * platform's base view marks it required, which lookup keys exist, where an
 * applookup points, what the label is. `useStepForm` validates against these
 * rules and phrases its messages with the real labels; `toWirePayload` uses
 * them to shape the create payload; `SHAPES` tells a page which input FORM
 * fits the data (a date pair wants a calendar, not two fields) — it is a
 * signal, not a gate.
 */
import { appLabel, fieldLabel, lookupLabel } from '@/i18n';
import { formatDate, formatDateTime } from '@/lib/formatters';
import { policyLabel } from './policy';
import { LOOKUP_OPTIONS } from '@/types/app';

export type EntityKey = 'teams' | 'mitarbeitende' | 'arbeitszeitkalender' | 'projektquoten' | 'abwesenheiten' | 'feiertage' | 'kunden' | 'projekte' | 'wechselkurse' | 'buchungen' | 'tagesverteilung' | 'rechnungen' | 'zahlungseingaenge' | 'ist_leistungen' | 'planstaende';

/** The text fields of each entity — what a search may run over (generated;
 *  `never` for an entity without text of its own, e.g. a link table). */
export interface StringFields {
  "teams": "team_name" | "beschreibung";
  "mitarbeitende": "vorname" | "nachname" | "email";
  "arbeitszeitkalender": never;
  "projektquoten": never;
  "abwesenheiten": "bemerkung";
  "feiertage": "bezeichnung" | "region";
  "kunden": "firmenname" | "ansprech_vorname" | "ansprech_nachname" | "email" | "begruendung" | "waehrung";
  "projekte": "bezeichnung" | "waehrung";
  "wechselkurse": "von_waehrung" | "berichtswaehrung";
  "buchungen": "bemerkung";
  "tagesverteilung": never;
  "rechnungen": "rechnungsnummer" | "waehrung";
  "zahlungseingaenge": "waehrung";
  "ist_leistungen": never;
  "planstaende": "bezeichnung" | "waehrung";
}
export type StringFieldKey<E extends EntityKey> = E extends keyof StringFields ? StringFields[E] : never;

/** The applookup fields of each entity (generated). A pick stored through
 *  `form.set` on one of these must carry its display name — at compile time
 *  (`StepForm.set`), because the review would otherwise show the id. */
export interface RecordFields {
  "teams": never;
  "mitarbeitende": "team";
  "arbeitszeitkalender": "mitarbeiter";
  "projektquoten": "mitarbeiter";
  "abwesenheiten": "mitarbeiter";
  "feiertage": never;
  "kunden": never;
  "projekte": "kunde";
  "wechselkurse": never;
  "buchungen": "mitarbeiter" | "projekt";
  "tagesverteilung": "buchung";
  "rechnungen": "projekt" | "kunde";
  "zahlungseingaenge": "rechnung";
  "ist_leistungen": "mitarbeiter" | "projekt";
  "planstaende": "mitarbeiter" | "projekt";
}
export type RecordFieldKey<E extends EntityKey> = E extends keyof RecordFields ? RecordFields[E] : never;

export type FieldKind =
  | 'text'
  | 'textarea'
  | 'email'
  | 'tel'
  | 'url'
  | 'number'
  | 'bool'
  | 'date'
  | 'datetime'
  | 'lookup'
  | 'multilookup'
  | 'record'
  | 'multirecord'
  | 'file'
  | 'geo';

export interface FieldRule {
  key: string;
  fulltype: string;
  kind: FieldKind;
  /** From the app's base view. A public page may override this per field. */
  required: boolean;
  /** Build-time label — `labelOf()` prefers the runtime i18n bundle. */
  label: string;
  /** Whether a journey may write it as a value. `file` is false: a file is UPLOADED
   *  (`form.file(key)` → FileField; the chosen file travels in the create as a data URL). */
  writable: boolean;
  maxLength?: number;
  /** lookup / multilookup: the ONLY valid write values. */
  options?: string[];
  /** record / multirecord: the target app (always) and its entity key (when inside this appgroup). */
  targetAppId?: string;
  targetEntity?: EntityKey;
  format?: 'currency';
  /** HTML autocomplete token derived from the field name (given-name, email, tel, …). */
  autoComplete?: string;
}

export interface EntityInfo {
  key: EntityKey;
  appId: string;
  label: string;
  /** PascalCase plural — `get<pascal>()` on the service. */
  pascal: string;
  /** The single-record suffix — `create<single>()` on the service. */
  single: string;
}

/** Input-form signals per entity: which data shape each field (pair) has.
 *  `range`  — two date fields that form a stay/period → AvailabilityRangePicker
 *  `choice` — a lookup with few options → ChoiceGroup pills instead of a select
 *  `record` — an applookup → EntitySelectStep with search, never a raw id field
 *  `stock`  — a quantity that has a stock/capacity counterpart → show it, warn on overshoot */
export type Shape =
  | { kind: 'range'; from: string; to: string }
  | { kind: 'choice'; field: string; count: number }
  | { kind: 'record'; field: string; targetEntity?: EntityKey }
  | { kind: 'stock'; field: string };

export const ENTITIES: Record<EntityKey, EntityInfo> = {
  "teams": {
    "key": "teams",
    "appId": "6b0db764e8c541e0397af507",
    "label": "Teams",
    "pascal": "Teams",
    "single": "Team"
  },
  "mitarbeitende": {
    "key": "mitarbeitende",
    "appId": "6b0db770f11f89d99b918302",
    "label": "Mitarbeitende",
    "pascal": "Mitarbeitende",
    "single": "MitarbeitendeEntry"
  },
  "arbeitszeitkalender": {
    "key": "arbeitszeitkalender",
    "appId": "6b0db7710d553b47a77a29ac",
    "label": "Arbeitszeitkalender",
    "pascal": "Arbeitszeitkalender",
    "single": "ArbeitszeitkalenderEntry"
  },
  "projektquoten": {
    "key": "projektquoten",
    "appId": "6b0db77275ba954b157a39b1",
    "label": "Projektquoten",
    "pascal": "Projektquoten",
    "single": "ProjektquotenEntry"
  },
  "abwesenheiten": {
    "key": "abwesenheiten",
    "appId": "6b0db772d8eaa377be02d894",
    "label": "Abwesenheiten",
    "pascal": "Abwesenheiten",
    "single": "AbwesenheitenEntry"
  },
  "feiertage": {
    "key": "feiertage",
    "appId": "6b0db773a76588a5693788a5",
    "label": "Feiertage",
    "pascal": "Feiertage",
    "single": "FeiertageEntry"
  },
  "kunden": {
    "key": "kunden",
    "appId": "6b0db773319914a8db3caa2a",
    "label": "Kunden",
    "pascal": "Kunden",
    "single": "KundenEntry"
  },
  "projekte": {
    "key": "projekte",
    "appId": "6b0db7747655ac6ab7bde8dc",
    "label": "Projekte",
    "pascal": "Projekte",
    "single": "ProjekteEntry"
  },
  "wechselkurse": {
    "key": "wechselkurse",
    "appId": "6b0db7759b3661a48ed171db",
    "label": "Wechselkurse",
    "pascal": "Wechselkurse",
    "single": "WechselkurseEntry"
  },
  "buchungen": {
    "key": "buchungen",
    "appId": "6b0db776f4a2ebdc4629d8fd",
    "label": "Buchungen",
    "pascal": "Buchungen",
    "single": "BuchungenEntry"
  },
  "tagesverteilung": {
    "key": "tagesverteilung",
    "appId": "6b0db776fd6a19731a214845",
    "label": "Tagesverteilung",
    "pascal": "Tagesverteilung",
    "single": "TagesverteilungEntry"
  },
  "rechnungen": {
    "key": "rechnungen",
    "appId": "6b0db7774af68fb9cdc4a8fc",
    "label": "Rechnungen",
    "pascal": "Rechnungen",
    "single": "RechnungenEntry"
  },
  "zahlungseingaenge": {
    "key": "zahlungseingaenge",
    "appId": "6b0db77851d8917b3f1d31f6",
    "label": "Zahlungseingänge",
    "pascal": "Zahlungseingaenge",
    "single": "ZahlungseingaengeEntry"
  },
  "ist_leistungen": {
    "key": "ist_leistungen",
    "appId": "6b0db7783f74583da354e80d",
    "label": "Ist-Leistungen",
    "pascal": "IstLeistungen",
    "single": "IstLeistungenEntry"
  },
  "planstaende": {
    "key": "planstaende",
    "appId": "6b0db7791ba51bdd17ca681f",
    "label": "Planstände",
    "pascal": "Planstaende",
    "single": "PlanstaendeEntry"
  }
};

export const FIELD_RULES: Record<EntityKey, Record<string, FieldRule>> = {
  "teams": {
    "team_name": {
      "key": "team_name",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Teamname",
      "writable": true,
      "maxLength": 4000
    },
    "beschreibung": {
      "key": "beschreibung",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Beschreibung",
      "writable": true
    }
  },
  "mitarbeitende": {
    "vorname": {
      "key": "vorname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Vorname",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "given-name"
    },
    "nachname": {
      "key": "nachname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Nachname",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "family-name"
    },
    "email": {
      "key": "email",
      "fulltype": "string/email",
      "kind": "email",
      "required": false,
      "label": "E-Mail",
      "writable": true,
      "autoComplete": "email"
    },
    "team": {
      "key": "team",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Team",
      "writable": true,
      "targetAppId": "6b0db764e8c541e0397af507",
      "targetEntity": "teams"
    },
    "erfahrungsstufe": {
      "key": "erfahrungsstufe",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": true,
      "label": "Erfahrungsstufe",
      "writable": true,
      "options": [
        "junior",
        "professional",
        "senior",
        "lead"
      ]
    },
    "rolle": {
      "key": "rolle",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": true,
      "label": "Rolle",
      "writable": true,
      "options": [
        "planner",
        "team_lead",
        "gf",
        "finance",
        "admin",
        "mitarbeitende"
      ]
    },
    "eintrittsdatum": {
      "key": "eintrittsdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Eintrittsdatum",
      "writable": true
    },
    "aktiv": {
      "key": "aktiv",
      "fulltype": "bool",
      "kind": "bool",
      "required": false,
      "label": "Aktiv",
      "writable": true
    }
  },
  "arbeitszeitkalender": {
    "mitarbeiter": {
      "key": "mitarbeiter",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Mitarbeiter",
      "writable": true,
      "targetAppId": "6b0db770f11f89d99b918302",
      "targetEntity": "mitarbeitende"
    },
    "gueltig_ab": {
      "key": "gueltig_ab",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Gültig ab",
      "writable": true
    },
    "wochenstunden": {
      "key": "wochenstunden",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Wochenstunden",
      "writable": true
    },
    "stunden_montag": {
      "key": "stunden_montag",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Stunden Montag",
      "writable": true
    },
    "stunden_dienstag": {
      "key": "stunden_dienstag",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Stunden Dienstag",
      "writable": true
    },
    "stunden_mittwoch": {
      "key": "stunden_mittwoch",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Stunden Mittwoch",
      "writable": true
    },
    "stunden_donnerstag": {
      "key": "stunden_donnerstag",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Stunden Donnerstag",
      "writable": true
    },
    "stunden_freitag": {
      "key": "stunden_freitag",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Stunden Freitag",
      "writable": true
    },
    "stunden_samstag": {
      "key": "stunden_samstag",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Stunden Samstag",
      "writable": true
    },
    "stunden_sonntag": {
      "key": "stunden_sonntag",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Stunden Sonntag",
      "writable": true
    }
  },
  "projektquoten": {
    "mitarbeiter": {
      "key": "mitarbeiter",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Mitarbeiter",
      "writable": true,
      "targetAppId": "6b0db770f11f89d99b918302",
      "targetEntity": "mitarbeitende"
    },
    "quote_prozent": {
      "key": "quote_prozent",
      "fulltype": "number",
      "kind": "number",
      "required": true,
      "label": "Projektquote in Prozent",
      "writable": true
    },
    "gueltig_von": {
      "key": "gueltig_von",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Gültig von",
      "writable": true
    },
    "gueltig_bis": {
      "key": "gueltig_bis",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Gültig bis",
      "writable": true
    }
  },
  "abwesenheiten": {
    "mitarbeiter": {
      "key": "mitarbeiter",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Mitarbeiter",
      "writable": true,
      "targetAppId": "6b0db770f11f89d99b918302",
      "targetEntity": "mitarbeitende"
    },
    "art": {
      "key": "art",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": true,
      "label": "Art",
      "writable": true,
      "options": [
        "urlaub",
        "krank",
        "schulung",
        "sonstiges"
      ]
    },
    "von": {
      "key": "von",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Von",
      "writable": true
    },
    "bis": {
      "key": "bis",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Bis",
      "writable": true
    },
    "stunden_pro_tag": {
      "key": "stunden_pro_tag",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Stunden pro Tag bei Teilabwesenheit",
      "writable": true
    },
    "bemerkung": {
      "key": "bemerkung",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Bemerkung",
      "writable": true
    }
  },
  "feiertage": {
    "datum": {
      "key": "datum",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Datum",
      "writable": true
    },
    "bezeichnung": {
      "key": "bezeichnung",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Bezeichnung",
      "writable": true,
      "maxLength": 4000
    },
    "region": {
      "key": "region",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Region",
      "writable": true,
      "maxLength": 4000
    }
  },
  "kunden": {
    "firmenname": {
      "key": "firmenname",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Firmenname",
      "writable": true,
      "maxLength": 4000
    },
    "ansprech_vorname": {
      "key": "ansprech_vorname",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Vorname Ansprechperson",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "given-name"
    },
    "ansprech_nachname": {
      "key": "ansprech_nachname",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Nachname Ansprechperson",
      "writable": true,
      "maxLength": 4000,
      "autoComplete": "family-name"
    },
    "email": {
      "key": "email",
      "fulltype": "string/email",
      "kind": "email",
      "required": false,
      "label": "E-Mail",
      "writable": true,
      "autoComplete": "email"
    },
    "zahlungsziel_tage": {
      "key": "zahlungsziel_tage",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Zahlungsziel in Tagen",
      "writable": true
    },
    "erfahrungsabweichung_tage": {
      "key": "erfahrungsabweichung_tage",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Erfahrungsabweichung in Tagen (negativ bei früher Zahlung)",
      "writable": true
    },
    "begruendung": {
      "key": "begruendung",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Begründung der Erfahrungsabweichung",
      "writable": true
    },
    "rechnungsrhythmus": {
      "key": "rechnungsrhythmus",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": false,
      "label": "Rechnungsrhythmus",
      "writable": true,
      "options": [
        "monatsende",
        "woechentlich",
        "projektende"
      ]
    },
    "waehrung": {
      "key": "waehrung",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Währung",
      "writable": true,
      "maxLength": 4000
    }
  },
  "projekte": {
    "bezeichnung": {
      "key": "bezeichnung",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Projektbezeichnung",
      "writable": true,
      "maxLength": 4000
    },
    "projektart": {
      "key": "projektart",
      "fulltype": "lookup/radio",
      "kind": "lookup",
      "required": true,
      "label": "Projektart",
      "writable": true,
      "options": [
        "kunde",
        "intern"
      ]
    },
    "kunde": {
      "key": "kunde",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": false,
      "label": "Kunde",
      "writable": true,
      "targetAppId": "6b0db773319914a8db3caa2a",
      "targetEntity": "kunden"
    },
    "laufzeit_von": {
      "key": "laufzeit_von",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Laufzeit von",
      "writable": true
    },
    "laufzeit_bis": {
      "key": "laufzeit_bis",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Laufzeit bis",
      "writable": true
    },
    "waehrung": {
      "key": "waehrung",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Währung",
      "writable": true,
      "maxLength": 4000
    },
    "stundensatz": {
      "key": "stundensatz",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Verrechnungssatz pro Stunde",
      "writable": true
    },
    "satz_gueltig_ab": {
      "key": "satz_gueltig_ab",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Verrechnungssatz gültig ab",
      "writable": true
    },
    "rechnungsrhythmus": {
      "key": "rechnungsrhythmus",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": false,
      "label": "Rechnungsrhythmus",
      "writable": true,
      "options": [
        "monatsende",
        "woechentlich",
        "projektende"
      ]
    },
    "zahlungsziel_tage": {
      "key": "zahlungsziel_tage",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Zahlungsziel in Tagen (überschreibt Kunde)",
      "writable": true
    },
    "erfahrungsabweichung_tage": {
      "key": "erfahrungsabweichung_tage",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Erfahrungsabweichung in Tagen (überschreibt Kunde)",
      "writable": true
    }
  },
  "wechselkurse": {
    "von_waehrung": {
      "key": "von_waehrung",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Von Währung",
      "writable": true,
      "maxLength": 4000
    },
    "berichtswaehrung": {
      "key": "berichtswaehrung",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Berichtswährung",
      "writable": true,
      "maxLength": 4000
    },
    "kurs": {
      "key": "kurs",
      "fulltype": "number",
      "kind": "number",
      "required": true,
      "label": "Wechselkurs",
      "writable": true
    },
    "stichtag": {
      "key": "stichtag",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Stichtag",
      "writable": true
    },
    "gueltig_ab": {
      "key": "gueltig_ab",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Gültig ab",
      "writable": true
    }
  },
  "buchungen": {
    "mitarbeiter": {
      "key": "mitarbeiter",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Mitarbeiter",
      "writable": true,
      "targetAppId": "6b0db770f11f89d99b918302",
      "targetEntity": "mitarbeitende"
    },
    "projekt": {
      "key": "projekt",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Projekt",
      "writable": true,
      "targetAppId": "6b0db7747655ac6ab7bde8dc",
      "targetEntity": "projekte"
    },
    "von": {
      "key": "von",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Von",
      "writable": true
    },
    "bis": {
      "key": "bis",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Bis",
      "writable": true
    },
    "gesamtstunden": {
      "key": "gesamtstunden",
      "fulltype": "number",
      "kind": "number",
      "required": true,
      "label": "Gesamtstunden",
      "writable": true
    },
    "verbindlichkeit": {
      "key": "verbindlichkeit",
      "fulltype": "lookup/radio",
      "kind": "lookup",
      "required": true,
      "label": "Verbindlichkeit",
      "writable": true,
      "options": [
        "vorlaeufig",
        "fest",
        "storniert"
      ]
    },
    "leistungsart": {
      "key": "leistungsart",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": false,
      "label": "Leistungsart",
      "writable": true,
      "options": [
        "projektarbeit",
        "intern",
        "beratung",
        "support"
      ]
    },
    "bemerkung": {
      "key": "bemerkung",
      "fulltype": "string/textarea",
      "kind": "textarea",
      "required": false,
      "label": "Bemerkung",
      "writable": true
    }
  },
  "tagesverteilung": {
    "buchung": {
      "key": "buchung",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Buchung",
      "writable": true,
      "targetAppId": "6b0db776f4a2ebdc4629d8fd",
      "targetEntity": "buchungen"
    },
    "tag": {
      "key": "tag",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Tag",
      "writable": true
    },
    "stunden": {
      "key": "stunden",
      "fulltype": "number",
      "kind": "number",
      "required": true,
      "label": "Stunden",
      "writable": true
    }
  },
  "rechnungen": {
    "projekt": {
      "key": "projekt",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Projekt",
      "writable": true,
      "targetAppId": "6b0db7747655ac6ab7bde8dc",
      "targetEntity": "projekte"
    },
    "kunde": {
      "key": "kunde",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": false,
      "label": "Kunde",
      "writable": true,
      "targetAppId": "6b0db773319914a8db3caa2a",
      "targetEntity": "kunden"
    },
    "rechnungsnummer": {
      "key": "rechnungsnummer",
      "fulltype": "string/text",
      "kind": "text",
      "required": true,
      "label": "Rechnungsnummer",
      "writable": true,
      "maxLength": 4000
    },
    "rechnungsdatum": {
      "key": "rechnungsdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Rechnungsdatum",
      "writable": true
    },
    "faelligkeitsdatum": {
      "key": "faelligkeitsdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Fälligkeitsdatum",
      "writable": true
    },
    "betrag": {
      "key": "betrag",
      "fulltype": "number",
      "kind": "number",
      "required": true,
      "label": "Betrag",
      "writable": true,
      "format": "currency"
    },
    "waehrung": {
      "key": "waehrung",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Währung",
      "writable": true,
      "maxLength": 4000
    },
    "status": {
      "key": "status",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": false,
      "label": "Status",
      "writable": true,
      "options": [
        "offen",
        "teilbezahlt",
        "bezahlt"
      ]
    }
  },
  "zahlungseingaenge": {
    "rechnung": {
      "key": "rechnung",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Rechnung",
      "writable": true,
      "targetAppId": "6b0db7774af68fb9cdc4a8fc",
      "targetEntity": "rechnungen"
    },
    "zahlungsdatum": {
      "key": "zahlungsdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Zahlungsdatum",
      "writable": true
    },
    "betrag": {
      "key": "betrag",
      "fulltype": "number",
      "kind": "number",
      "required": true,
      "label": "Betrag",
      "writable": true,
      "format": "currency"
    },
    "waehrung": {
      "key": "waehrung",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Währung",
      "writable": true,
      "maxLength": 4000
    }
  },
  "ist_leistungen": {
    "mitarbeiter": {
      "key": "mitarbeiter",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Mitarbeiter",
      "writable": true,
      "targetAppId": "6b0db770f11f89d99b918302",
      "targetEntity": "mitarbeitende"
    },
    "projekt": {
      "key": "projekt",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": true,
      "label": "Projekt",
      "writable": true,
      "targetAppId": "6b0db7747655ac6ab7bde8dc",
      "targetEntity": "projekte"
    },
    "leistungsdatum": {
      "key": "leistungsdatum",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Leistungsdatum",
      "writable": true
    },
    "ist_stunden": {
      "key": "ist_stunden",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Ist-Stunden",
      "writable": true
    },
    "meldestatus": {
      "key": "meldestatus",
      "fulltype": "lookup/select",
      "kind": "lookup",
      "required": false,
      "label": "Meldestatus",
      "writable": true,
      "options": [
        "ausstehend",
        "nullwert",
        "vollstaendig"
      ]
    }
  },
  "planstaende": {
    "stichtag": {
      "key": "stichtag",
      "fulltype": "date/date",
      "kind": "date",
      "required": true,
      "label": "Stichtag",
      "writable": true
    },
    "bezeichnung": {
      "key": "bezeichnung",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Bezeichnung",
      "writable": true,
      "maxLength": 4000
    },
    "mitarbeiter": {
      "key": "mitarbeiter",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": false,
      "label": "Mitarbeiter",
      "writable": true,
      "targetAppId": "6b0db770f11f89d99b918302",
      "targetEntity": "mitarbeitende"
    },
    "projekt": {
      "key": "projekt",
      "fulltype": "applookup/select",
      "kind": "record",
      "required": false,
      "label": "Projekt",
      "writable": true,
      "targetAppId": "6b0db7747655ac6ab7bde8dc",
      "targetEntity": "projekte"
    },
    "zeitraum_von": {
      "key": "zeitraum_von",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Zeitraum von",
      "writable": true
    },
    "zeitraum_bis": {
      "key": "zeitraum_bis",
      "fulltype": "date/date",
      "kind": "date",
      "required": false,
      "label": "Zeitraum bis",
      "writable": true
    },
    "plan_stunden": {
      "key": "plan_stunden",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Plan-Stunden",
      "writable": true
    },
    "plan_betrag": {
      "key": "plan_betrag",
      "fulltype": "number",
      "kind": "number",
      "required": false,
      "label": "Plan-Betrag",
      "writable": true,
      "format": "currency"
    },
    "waehrung": {
      "key": "waehrung",
      "fulltype": "string/text",
      "kind": "text",
      "required": false,
      "label": "Währung",
      "writable": true,
      "maxLength": 4000
    }
  }
};

export const SHAPES: Record<EntityKey, Shape[]> = {
  "teams": [],
  "mitarbeitende": [
    {
      "kind": "choice",
      "field": "erfahrungsstufe",
      "count": 4
    },
    {
      "kind": "choice",
      "field": "rolle",
      "count": 6
    },
    {
      "kind": "record",
      "field": "team",
      "targetEntity": "teams"
    }
  ],
  "arbeitszeitkalender": [
    {
      "kind": "record",
      "field": "mitarbeiter",
      "targetEntity": "mitarbeitende"
    }
  ],
  "projektquoten": [
    {
      "kind": "range",
      "from": "gueltig_von",
      "to": "gueltig_bis"
    },
    {
      "kind": "record",
      "field": "mitarbeiter",
      "targetEntity": "mitarbeitende"
    }
  ],
  "abwesenheiten": [
    {
      "kind": "range",
      "from": "von",
      "to": "bis"
    },
    {
      "kind": "choice",
      "field": "art",
      "count": 4
    },
    {
      "kind": "record",
      "field": "mitarbeiter",
      "targetEntity": "mitarbeitende"
    }
  ],
  "feiertage": [],
  "kunden": [
    {
      "kind": "choice",
      "field": "rechnungsrhythmus",
      "count": 3
    }
  ],
  "projekte": [
    {
      "kind": "range",
      "from": "laufzeit_von",
      "to": "laufzeit_bis"
    },
    {
      "kind": "choice",
      "field": "projektart",
      "count": 2
    },
    {
      "kind": "choice",
      "field": "rechnungsrhythmus",
      "count": 3
    },
    {
      "kind": "record",
      "field": "kunde",
      "targetEntity": "kunden"
    }
  ],
  "wechselkurse": [],
  "buchungen": [
    {
      "kind": "range",
      "from": "von",
      "to": "bis"
    },
    {
      "kind": "choice",
      "field": "verbindlichkeit",
      "count": 3
    },
    {
      "kind": "choice",
      "field": "leistungsart",
      "count": 4
    },
    {
      "kind": "record",
      "field": "mitarbeiter",
      "targetEntity": "mitarbeitende"
    },
    {
      "kind": "record",
      "field": "projekt",
      "targetEntity": "projekte"
    }
  ],
  "tagesverteilung": [
    {
      "kind": "record",
      "field": "buchung",
      "targetEntity": "buchungen"
    }
  ],
  "rechnungen": [
    {
      "kind": "choice",
      "field": "status",
      "count": 3
    },
    {
      "kind": "record",
      "field": "projekt",
      "targetEntity": "projekte"
    },
    {
      "kind": "record",
      "field": "kunde",
      "targetEntity": "kunden"
    }
  ],
  "zahlungseingaenge": [
    {
      "kind": "record",
      "field": "rechnung",
      "targetEntity": "rechnungen"
    }
  ],
  "ist_leistungen": [
    {
      "kind": "choice",
      "field": "meldestatus",
      "count": 3
    },
    {
      "kind": "record",
      "field": "mitarbeiter",
      "targetEntity": "mitarbeitende"
    },
    {
      "kind": "record",
      "field": "projekt",
      "targetEntity": "projekte"
    }
  ],
  "planstaende": [
    {
      "kind": "range",
      "from": "zeitraum_von",
      "to": "zeitraum_bis"
    },
    {
      "kind": "record",
      "field": "mitarbeiter",
      "targetEntity": "mitarbeitende"
    },
    {
      "kind": "record",
      "field": "projekt",
      "targetEntity": "projekte"
    }
  ]
};

/** The fields a record of this entity is recognised by (a person: first and
 *  last name; else its title-like text field) — the same choice the dashboard's
 *  enrichment makes for `<key>Name`. `useRecordSearch` resolves an applookup to
 *  this name (`ctx.ref('gast')` in `toItem`). */
export const DISPLAY_FIELDS: Record<EntityKey, string[]> = {
  "teams": [
    "team_name"
  ],
  "mitarbeitende": [
    "vorname",
    "nachname"
  ],
  "arbeitszeitkalender": [
    "gueltig_ab"
  ],
  "projektquoten": [
    "gueltig_von"
  ],
  "abwesenheiten": [
    "bemerkung"
  ],
  "feiertage": [
    "bezeichnung"
  ],
  "kunden": [
    "firmenname"
  ],
  "projekte": [
    "bezeichnung"
  ],
  "wechselkurse": [
    "von_waehrung"
  ],
  "buchungen": [
    "bemerkung"
  ],
  "tagesverteilung": [
    "tag"
  ],
  "rechnungen": [
    "rechnungsnummer"
  ],
  "zahlungseingaenge": [
    "waehrung"
  ],
  "ist_leistungen": [
    "meldestatus"
  ],
  "planstaende": [
    "bezeichnung"
  ]
};

/** The display name of a record: its display fields joined, else the first
 *  non-empty text value, else ''. */
/** A display-field value as text: strings as they are, a lookup `{ key, label }`
 *  (either door hydrates lookups to objects) by its label — an entity whose
 *  only title-like field is a lookup/select otherwise had no name at all. */
/** A date reads as a date (a target whose only readable fields are `beginn`/`ende` — Doodle KB 6),
 *  a number as a number; a record URL or a bare id is never a name (0.0.389). */
export function displayPart(v: unknown): string {
  if (typeof v === 'string') {
    const s = v.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return formatDate(s);
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return formatDateTime(s);
    if (/^https?:\/\//.test(s) || /^[0-9a-f]{24}$/i.test(s)) return '';
    return s;
  }
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  if (v && typeof v === 'object' && 'label' in v) {
    const l = (v as { label?: unknown }).label;
    return l === null || l === undefined ? '' : String(l).trim();
  }
  return '';
}

export function displayNameOf(entity: EntityKey, fields: Record<string, unknown>): string {
  const parts = (DISPLAY_FIELDS[entity] ?? [])
    .map(k => displayPart(fields[k]))
    .filter(v => v !== '');
  if (parts.length > 0) return parts.join(' ');
  for (const [k, rule] of Object.entries(FIELD_RULES[entity] ?? {})) {
    if (rule.kind !== 'text' && rule.kind !== 'email') continue;
    const v = fields[k];
    if (typeof v === 'string' && v.trim() !== '') return v.trim();
  }
  return '';
}

export function ruleOf(entity: EntityKey, key: string): FieldRule | undefined {
  return FIELD_RULES[entity]?.[key];
}

/** The field label as the user sees it — the owner's policy label first (a
 *  public page's "Felder anpassen"), runtime bundle second, generated label last. */
export function labelOf(entity: EntityKey, key: string): string {
  const own = policyLabel(entity, key);
  if (own) return own;
  const fromBundle = fieldLabel(entity, key);
  if (fromBundle !== key) return fromBundle;
  return ruleOf(entity, key)?.label ?? key;
}

export function entityLabel(entity: EntityKey): string {
  const fromBundle = appLabel(entity);
  if (fromBundle !== entity) return fromBundle;
  return ENTITIES[entity]?.label ?? entity;
}

/** Lookup options with runtime labels — the only legitimate source of `{key,label}` pairs. */
export function optionsOf(entity: EntityKey, key: string): Array<{ key: string; label: string }> {
  const generated = (LOOKUP_OPTIONS as Record<string, Record<string, Array<{ key: string; label: string }>>>)[entity]?.[key];
  if (generated && generated.length) return generated.map(o => ({ key: o.key, label: o.label }));
  const keys = ruleOf(entity, key)?.options ?? [];
  return keys.map(k => ({ key: k, label: lookupLabel(entity, key, k) ?? k }));
}

/** „Nicht ausgefüllt“ for a required field, by its kind: a checkbox that is
 *  `false` is NOT filled — the person did not consent (live 03.11.2026: a
 *  consent page validated with the box unticked and the grant took it). Every
 *  other kind is isEmptyValue. */
export function isUnfilled(entity: EntityKey, key: string, v: unknown): boolean {
  if (ruleOf(entity, key)?.kind === 'bool') return v !== true;
  return isEmptyValue(v);
}

export function isEmptyValue(v: unknown): boolean {
  if (v === undefined || v === null) return true;
  if (typeof v === 'string') return v.trim() === '';
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'object' && 'from' in (v as object) && 'to' in (v as object)) {
    const r = v as { from: unknown; to: unknown };
    return isEmptyValue(r.from) && isEmptyValue(r.to);
  }
  return false;
}
