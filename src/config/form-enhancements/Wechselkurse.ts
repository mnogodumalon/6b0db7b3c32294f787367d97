// Auto-generated. Per-entity form-enhancements config for "Wechselkurse".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [{"row": ["von_waehrung", "berichtswaehrung"], "cols": "1fr 1fr"}, "kurs", {"row": ["stichtag", "gueltig_ab"], "cols": "1fr 1fr"}],
  defaults: {
    'stichtag': { kind: 'today' },
    'gueltig_ab': { kind: 'today' },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
