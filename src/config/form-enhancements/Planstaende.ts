// Auto-generated. Per-entity form-enhancements config for "Planstände".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["bezeichnung", "stichtag", "mitarbeiter", "projekt", {"row": ["zeitraum_von", "zeitraum_bis"]}, {"row": ["plan_stunden", "plan_betrag"], "cols": "1fr 1fr"}, "waehrung"],
  defaults: {
    'stichtag': { kind: 'today' },
    'zeitraum_von': { kind: 'today' },
    'zeitraum_bis': { kind: 'todayOffset', days: 30 },
    'waehrung': { kind: 'literal', value: 'EUR' },
  },
  computed: {
    'plan_betrag': { op: 'mul', left: { kind: 'field', key: 'plan_stunden' }, right: { kind: 'applookup', ownKey: 'projekt', lookupKey: 'stundensatz' } },
    '_planstand_dauer_tage': { kind: 'dateDiff', from: 'zeitraum_von', to: 'zeitraum_bis', unit: 'days' },
  },
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
