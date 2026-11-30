import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface Teams {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    team_name?: string;
    beschreibung?: string;
  };
}

export interface Mitarbeitende {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    email?: string;
    team?: RecordUrl; // applookup -> URL zu 'Teams' Record
    erfahrungsstufe?: LookupValue;
    rolle?: LookupValue;
    eintrittsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    aktiv?: boolean;
  };
}

export interface Arbeitszeitkalender {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    mitarbeiter?: RecordUrl; // applookup -> URL zu 'Mitarbeitende' Record
    gueltig_ab?: string; // Format: YYYY-MM-DD oder ISO String
    wochenstunden?: number;
    stunden_montag?: number;
    stunden_dienstag?: number;
    stunden_mittwoch?: number;
    stunden_donnerstag?: number;
    stunden_freitag?: number;
    stunden_samstag?: number;
    stunden_sonntag?: number;
  };
}

export interface Projektquoten {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    mitarbeiter?: RecordUrl; // applookup -> URL zu 'Mitarbeitende' Record
    quote_prozent?: number;
    gueltig_von?: string; // Format: YYYY-MM-DD oder ISO String
    gueltig_bis?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export interface Abwesenheiten {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    mitarbeiter?: RecordUrl; // applookup -> URL zu 'Mitarbeitende' Record
    art?: LookupValue;
    von?: string; // Format: YYYY-MM-DD oder ISO String
    bis?: string; // Format: YYYY-MM-DD oder ISO String
    stunden_pro_tag?: number;
    bemerkung?: string;
  };
}

export interface Feiertage {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    datum?: string; // Format: YYYY-MM-DD oder ISO String
    bezeichnung?: string;
    region?: string;
  };
}

export interface Kunden {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    firmenname?: string;
    ansprech_vorname?: string;
    ansprech_nachname?: string;
    email?: string;
    zahlungsziel_tage?: number;
    erfahrungsabweichung_tage?: number;
    begruendung?: string;
    rechnungsrhythmus?: LookupValue;
    waehrung?: string;
  };
}

export interface Projekte {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    bezeichnung?: string;
    projektart?: LookupValue;
    kunde?: RecordUrl; // applookup -> URL zu 'Kunden' Record
    laufzeit_von?: string; // Format: YYYY-MM-DD oder ISO String
    laufzeit_bis?: string; // Format: YYYY-MM-DD oder ISO String
    waehrung?: string;
    stundensatz?: number;
    satz_gueltig_ab?: string; // Format: YYYY-MM-DD oder ISO String
    rechnungsrhythmus?: LookupValue;
    zahlungsziel_tage?: number;
    erfahrungsabweichung_tage?: number;
  };
}

export interface Wechselkurse {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    von_waehrung?: string;
    berichtswaehrung?: string;
    kurs?: number;
    stichtag?: string; // Format: YYYY-MM-DD oder ISO String
    gueltig_ab?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export interface Buchungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    mitarbeiter?: RecordUrl; // applookup -> URL zu 'Mitarbeitende' Record
    projekt?: RecordUrl; // applookup -> URL zu 'Projekte' Record
    von?: string; // Format: YYYY-MM-DD oder ISO String
    bis?: string; // Format: YYYY-MM-DD oder ISO String
    gesamtstunden?: number;
    verbindlichkeit?: LookupValue;
    leistungsart?: LookupValue;
    bemerkung?: string;
  };
}

export interface Tagesverteilung {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    buchung?: RecordUrl; // applookup -> URL zu 'Buchungen' Record
    tag?: string; // Format: YYYY-MM-DD oder ISO String
    stunden?: number;
  };
}

export interface Rechnungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    projekt?: RecordUrl; // applookup -> URL zu 'Projekte' Record
    kunde?: RecordUrl; // applookup -> URL zu 'Kunden' Record
    rechnungsnummer?: string;
    rechnungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    faelligkeitsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    betrag?: number;
    waehrung?: string;
    status?: LookupValue;
  };
}

export interface Zahlungseingaenge {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    rechnung?: RecordUrl; // applookup -> URL zu 'Rechnungen' Record
    zahlungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    betrag?: number;
    waehrung?: string;
  };
}

export interface IstLeistungen {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    mitarbeiter?: RecordUrl; // applookup -> URL zu 'Mitarbeitende' Record
    projekt?: RecordUrl; // applookup -> URL zu 'Projekte' Record
    leistungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    ist_stunden?: number;
    meldestatus?: LookupValue;
  };
}

export interface Planstaende {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    stichtag?: string; // Format: YYYY-MM-DD oder ISO String
    bezeichnung?: string;
    mitarbeiter?: RecordUrl; // applookup -> URL zu 'Mitarbeitende' Record
    projekt?: RecordUrl; // applookup -> URL zu 'Projekte' Record
    zeitraum_von?: string; // Format: YYYY-MM-DD oder ISO String
    zeitraum_bis?: string; // Format: YYYY-MM-DD oder ISO String
    plan_stunden?: number;
    plan_betrag?: number;
    waehrung?: string;
  };
}

export const APP_IDS = {
  TEAMS: '6b0db764e8c541e0397af507',
  MITARBEITENDE: '6b0db770f11f89d99b918302',
  ARBEITSZEITKALENDER: '6b0db7710d553b47a77a29ac',
  PROJEKTQUOTEN: '6b0db77275ba954b157a39b1',
  ABWESENHEITEN: '6b0db772d8eaa377be02d894',
  FEIERTAGE: '6b0db773a76588a5693788a5',
  KUNDEN: '6b0db773319914a8db3caa2a',
  PROJEKTE: '6b0db7747655ac6ab7bde8dc',
  WECHSELKURSE: '6b0db7759b3661a48ed171db',
  BUCHUNGEN: '6b0db776f4a2ebdc4629d8fd',
  TAGESVERTEILUNG: '6b0db776fd6a19731a214845',
  RECHNUNGEN: '6b0db7774af68fb9cdc4a8fc',
  ZAHLUNGSEINGAENGE: '6b0db77851d8917b3f1d31f6',
  IST_LEISTUNGEN: '6b0db7783f74583da354e80d',
  PLANSTAENDE: '6b0db7791ba51bdd17ca681f',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'mitarbeitende': {
    erfahrungsstufe: [{ key: "junior", get label() { return lookupLabel('mitarbeitende', 'erfahrungsstufe', "junior") ?? "Junior"; } }, { key: "professional", get label() { return lookupLabel('mitarbeitende', 'erfahrungsstufe', "professional") ?? "Professional"; } }, { key: "senior", get label() { return lookupLabel('mitarbeitende', 'erfahrungsstufe', "senior") ?? "Senior"; } }, { key: "lead", get label() { return lookupLabel('mitarbeitende', 'erfahrungsstufe', "lead") ?? "Lead"; } }],
    rolle: [{ key: "planner", get label() { return lookupLabel('mitarbeitende', 'rolle', "planner") ?? "Planner"; } }, { key: "team_lead", get label() { return lookupLabel('mitarbeitende', 'rolle', "team_lead") ?? "Team Lead"; } }, { key: "gf", get label() { return lookupLabel('mitarbeitende', 'rolle', "gf") ?? "Geschäftsführung"; } }, { key: "finance", get label() { return lookupLabel('mitarbeitende', 'rolle', "finance") ?? "Finance"; } }, { key: "admin", get label() { return lookupLabel('mitarbeitende', 'rolle', "admin") ?? "Admin"; } }, { key: "mitarbeitende", get label() { return lookupLabel('mitarbeitende', 'rolle', "mitarbeitende") ?? "Mitarbeitende"; } }],
  },
  'abwesenheiten': {
    art: [{ key: "urlaub", get label() { return lookupLabel('abwesenheiten', 'art', "urlaub") ?? "Urlaub"; } }, { key: "krank", get label() { return lookupLabel('abwesenheiten', 'art', "krank") ?? "Krank"; } }, { key: "schulung", get label() { return lookupLabel('abwesenheiten', 'art', "schulung") ?? "Schulung"; } }, { key: "sonstiges", get label() { return lookupLabel('abwesenheiten', 'art', "sonstiges") ?? "Sonstiges"; } }],
  },
  'kunden': {
    rechnungsrhythmus: [{ key: "monatsende", get label() { return lookupLabel('kunden', 'rechnungsrhythmus', "monatsende") ?? "Monatlich zum Monatsende"; } }, { key: "woechentlich", get label() { return lookupLabel('kunden', 'rechnungsrhythmus', "woechentlich") ?? "Wöchentlich"; } }, { key: "projektende", get label() { return lookupLabel('kunden', 'rechnungsrhythmus', "projektende") ?? "Nach Projektende"; } }],
  },
  'projekte': {
    projektart: [{ key: "kunde", get label() { return lookupLabel('projekte', 'projektart', "kunde") ?? "Kundenprojekt"; } }, { key: "intern", get label() { return lookupLabel('projekte', 'projektart', "intern") ?? "Internes Vorhaben"; } }],
    rechnungsrhythmus: [{ key: "monatsende", get label() { return lookupLabel('projekte', 'rechnungsrhythmus', "monatsende") ?? "Monatlich zum Monatsende"; } }, { key: "woechentlich", get label() { return lookupLabel('projekte', 'rechnungsrhythmus', "woechentlich") ?? "Wöchentlich"; } }, { key: "projektende", get label() { return lookupLabel('projekte', 'rechnungsrhythmus', "projektende") ?? "Nach Projektende"; } }],
  },
  'buchungen': {
    verbindlichkeit: [{ key: "vorlaeufig", get label() { return lookupLabel('buchungen', 'verbindlichkeit', "vorlaeufig") ?? "Vorläufig"; } }, { key: "fest", get label() { return lookupLabel('buchungen', 'verbindlichkeit', "fest") ?? "Fest"; } }, { key: "storniert", get label() { return lookupLabel('buchungen', 'verbindlichkeit', "storniert") ?? "Storniert"; } }],
    leistungsart: [{ key: "projektarbeit", get label() { return lookupLabel('buchungen', 'leistungsart', "projektarbeit") ?? "Projektarbeit"; } }, { key: "intern", get label() { return lookupLabel('buchungen', 'leistungsart', "intern") ?? "Intern"; } }, { key: "beratung", get label() { return lookupLabel('buchungen', 'leistungsart', "beratung") ?? "Beratung"; } }, { key: "support", get label() { return lookupLabel('buchungen', 'leistungsart', "support") ?? "Support"; } }],
  },
  'rechnungen': {
    status: [{ key: "offen", get label() { return lookupLabel('rechnungen', 'status', "offen") ?? "Offen"; } }, { key: "teilbezahlt", get label() { return lookupLabel('rechnungen', 'status', "teilbezahlt") ?? "Teilweise bezahlt"; } }, { key: "bezahlt", get label() { return lookupLabel('rechnungen', 'status', "bezahlt") ?? "Bezahlt"; } }],
  },
  'ist_leistungen': {
    meldestatus: [{ key: "ausstehend", get label() { return lookupLabel('ist_leistungen', 'meldestatus', "ausstehend") ?? "Ausstehend"; } }, { key: "nullwert", get label() { return lookupLabel('ist_leistungen', 'meldestatus', "nullwert") ?? "Bestätigter Nullwert"; } }, { key: "vollstaendig", get label() { return lookupLabel('ist_leistungen', 'meldestatus', "vollstaendig") ?? "Vollständig gemeldet"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'teams': {
    'team_name': 'string/text',
    'beschreibung': 'string/textarea',
  },
  'mitarbeitende': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'email': 'string/email',
    'team': 'applookup/select',
    'erfahrungsstufe': 'lookup/select',
    'rolle': 'lookup/select',
    'eintrittsdatum': 'date/date',
    'aktiv': 'bool',
  },
  'arbeitszeitkalender': {
    'mitarbeiter': 'applookup/select',
    'gueltig_ab': 'date/date',
    'wochenstunden': 'number',
    'stunden_montag': 'number',
    'stunden_dienstag': 'number',
    'stunden_mittwoch': 'number',
    'stunden_donnerstag': 'number',
    'stunden_freitag': 'number',
    'stunden_samstag': 'number',
    'stunden_sonntag': 'number',
  },
  'projektquoten': {
    'mitarbeiter': 'applookup/select',
    'quote_prozent': 'number',
    'gueltig_von': 'date/date',
    'gueltig_bis': 'date/date',
  },
  'abwesenheiten': {
    'mitarbeiter': 'applookup/select',
    'art': 'lookup/select',
    'von': 'date/date',
    'bis': 'date/date',
    'stunden_pro_tag': 'number',
    'bemerkung': 'string/textarea',
  },
  'feiertage': {
    'datum': 'date/date',
    'bezeichnung': 'string/text',
    'region': 'string/text',
  },
  'kunden': {
    'firmenname': 'string/text',
    'ansprech_vorname': 'string/text',
    'ansprech_nachname': 'string/text',
    'email': 'string/email',
    'zahlungsziel_tage': 'number',
    'erfahrungsabweichung_tage': 'number',
    'begruendung': 'string/textarea',
    'rechnungsrhythmus': 'lookup/select',
    'waehrung': 'string/text',
  },
  'projekte': {
    'bezeichnung': 'string/text',
    'projektart': 'lookup/radio',
    'kunde': 'applookup/select',
    'laufzeit_von': 'date/date',
    'laufzeit_bis': 'date/date',
    'waehrung': 'string/text',
    'stundensatz': 'number',
    'satz_gueltig_ab': 'date/date',
    'rechnungsrhythmus': 'lookup/select',
    'zahlungsziel_tage': 'number',
    'erfahrungsabweichung_tage': 'number',
  },
  'wechselkurse': {
    'von_waehrung': 'string/text',
    'berichtswaehrung': 'string/text',
    'kurs': 'number',
    'stichtag': 'date/date',
    'gueltig_ab': 'date/date',
  },
  'buchungen': {
    'mitarbeiter': 'applookup/select',
    'projekt': 'applookup/select',
    'von': 'date/date',
    'bis': 'date/date',
    'gesamtstunden': 'number',
    'verbindlichkeit': 'lookup/radio',
    'leistungsart': 'lookup/select',
    'bemerkung': 'string/textarea',
  },
  'tagesverteilung': {
    'buchung': 'applookup/select',
    'tag': 'date/date',
    'stunden': 'number',
  },
  'rechnungen': {
    'projekt': 'applookup/select',
    'kunde': 'applookup/select',
    'rechnungsnummer': 'string/text',
    'rechnungsdatum': 'date/date',
    'faelligkeitsdatum': 'date/date',
    'betrag': 'number',
    'waehrung': 'string/text',
    'status': 'lookup/select',
  },
  'zahlungseingaenge': {
    'rechnung': 'applookup/select',
    'zahlungsdatum': 'date/date',
    'betrag': 'number',
    'waehrung': 'string/text',
  },
  'ist_leistungen': {
    'mitarbeiter': 'applookup/select',
    'projekt': 'applookup/select',
    'leistungsdatum': 'date/date',
    'ist_stunden': 'number',
    'meldestatus': 'lookup/select',
  },
  'planstaende': {
    'stichtag': 'date/date',
    'bezeichnung': 'string/text',
    'mitarbeiter': 'applookup/select',
    'projekt': 'applookup/select',
    'zeitraum_von': 'date/date',
    'zeitraum_bis': 'date/date',
    'plan_stunden': 'number',
    'plan_betrag': 'number',
    'waehrung': 'string/text',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
  'mitarbeitende': [
    { field: 'mitarbeiter', entity: 'arbeitszeitkalender' },
    { field: 'mitarbeiter', entity: 'projektquoten' },
    { field: 'mitarbeiter', entity: 'abwesenheiten' },
    { field: 'mitarbeiter', entity: 'buchungen' },
    { field: 'mitarbeiter', entity: 'ist_leistungen' },
    { field: 'mitarbeiter', entity: 'planstaende' },
  ],
  'projekte': [
    { field: 'projekt', entity: 'buchungen' },
    { field: 'projekt', entity: 'rechnungen' },
    { field: 'projekt', entity: 'ist_leistungen' },
    { field: 'projekt', entity: 'planstaende' },
  ],
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateTeams = StripLookup<Teams['fields']>;
export type CreateMitarbeitende = StripLookup<Mitarbeitende['fields']>;
export type CreateArbeitszeitkalender = StripLookup<Arbeitszeitkalender['fields']>;
export type CreateProjektquoten = StripLookup<Projektquoten['fields']>;
export type CreateAbwesenheiten = StripLookup<Abwesenheiten['fields']>;
export type CreateFeiertage = StripLookup<Feiertage['fields']>;
export type CreateKunden = StripLookup<Kunden['fields']>;
export type CreateProjekte = StripLookup<Projekte['fields']>;
export type CreateWechselkurse = StripLookup<Wechselkurse['fields']>;
export type CreateBuchungen = StripLookup<Buchungen['fields']>;
export type CreateTagesverteilung = StripLookup<Tagesverteilung['fields']>;
export type CreateRechnungen = StripLookup<Rechnungen['fields']>;
export type CreateZahlungseingaenge = StripLookup<Zahlungseingaenge['fields']>;
export type CreateIstLeistungen = StripLookup<IstLeistungen['fields']>;
export type CreatePlanstaende = StripLookup<Planstaende['fields']>;