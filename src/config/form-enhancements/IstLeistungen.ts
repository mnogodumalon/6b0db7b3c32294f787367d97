// Auto-generated. Per-entity form-enhancements config for "Ist-Leistungen".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [{"row": ["mitarbeiter", "projekt"], "cols": "1fr 1fr"}, {"row": ["leistungsdatum", "ist_stunden"], "cols": "1fr 1fr"}, "meldestatus"],
  defaults: {
    'leistungsdatum': { kind: 'today' },
    'meldestatus': { kind: 'lookup', key: 'ausstehend', label: 'Ausstehend' },
  },
  computed: {
    '_leistung_betrag': { op: 'mul', left: { kind: 'field', key: 'ist_stunden' }, right: { kind: 'applookup', ownKey: 'projekt', lookupKey: 'stundensatz' } },
  },
  numberFields: {
    'ist_stunden': { max: 24 },
  },
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
