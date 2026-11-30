// Auto-generated. Per-entity form-enhancements config for "Projektquoten".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["mitarbeiter", "quote_prozent", {"row": ["gueltig_von", "gueltig_bis"]}],
  defaults: {
    'gueltig_von': { kind: 'today' },
  },
  computed: {
    '_projektquote_dauer_tage': { kind: 'dateDiff', from: 'gueltig_von', to: 'gueltig_bis', unit: 'days' },
  },
  numberFields: {
    'quote_prozent': { max: 100 },
  },
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
