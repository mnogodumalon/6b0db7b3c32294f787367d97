// Auto-generated. Per-entity form-enhancements config for "Kunden".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["firmenname", {"row": ["ansprech_vorname", "ansprech_nachname"]}, "email", "rechnungsrhythmus", {"row": ["zahlungsziel_tage", "erfahrungsabweichung_tage"], "cols": "1fr 1fr"}, "waehrung", "begruendung"],
  defaults: {
    'zahlungsziel_tage': { kind: 'literal', value: 30 },
    'waehrung': { kind: 'literal', value: 'EUR' },
  },
  computed: {
    '_effektives_zahlungsziel_tage': { op: 'add', left: { kind: 'field', key: 'zahlungsziel_tage' }, right: { kind: 'field', key: 'erfahrungsabweichung_tage' } },
  },
  numberFields: {
    'erfahrungsabweichung_tage': { allowNegative: true },
  },
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
