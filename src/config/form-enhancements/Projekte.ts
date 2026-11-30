// Auto-generated. Per-entity form-enhancements config for "Projekte".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["bezeichnung", "projektart", "kunde", {"row": ["laufzeit_von", "laufzeit_bis"]}, {"row": ["waehrung", "stundensatz"], "cols": "1fr 2fr"}, "satz_gueltig_ab", "rechnungsrhythmus", {"row": ["zahlungsziel_tage", "erfahrungsabweichung_tage"], "cols": "1fr 1fr"}],
  defaults: {
    'projektart': { kind: 'lookup', key: 'kunde', label: 'Kundenprojekt' },
    'laufzeit_von': { kind: 'today' },
    'satz_gueltig_ab': { kind: 'today' },
    'waehrung': { kind: 'literal', value: 'EUR' },
  },
  computed: {
    '_projekt_dauer_tage': { kind: 'dateDiff', from: 'laufzeit_von', to: 'laufzeit_bis', unit: 'days' },
    'zahlungsziel_tage': { kind: 'applookup', ownKey: 'kunde', lookupKey: 'zahlungsziel_tage' },
    'erfahrungsabweichung_tage': { kind: 'applookup', ownKey: 'kunde', lookupKey: 'erfahrungsabweichung_tage' },
  },
  numberFields: {
    'erfahrungsabweichung_tage': { allowNegative: true },
  },
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
