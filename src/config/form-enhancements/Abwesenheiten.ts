// Auto-generated. Per-entity form-enhancements config for "Abwesenheiten".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["mitarbeiter", "art", {"row": ["von", "bis"]}, "stunden_pro_tag", "bemerkung"],
  defaults: {
    'von': { kind: 'today' },
    'bis': { kind: 'todayOffset', days: 1 },
  },
  computed: {
    '_abwesenheit_dauer_tage': { kind: 'dateDiff', from: 'von', to: 'bis', unit: 'days' },
  },
  numberFields: {
    'stunden_pro_tag': { max: 24 },
  },
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
