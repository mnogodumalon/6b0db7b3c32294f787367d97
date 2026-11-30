// Auto-generated. Per-entity form-enhancements config for "Mitarbeitende".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [{"row": ["vorname", "nachname"]}, "email", {"row": ["team", "rolle"], "cols": "1fr 1fr"}, "erfahrungsstufe", "eintrittsdatum", "aktiv"],
  defaults: {
    'eintrittsdatum': { kind: 'today' },
    'aktiv': { kind: 'literal', value: true },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
