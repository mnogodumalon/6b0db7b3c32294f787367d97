// Auto-generated. Per-entity form-enhancements config for "Arbeitszeitkalender".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [{"row": ["mitarbeiter", "gueltig_ab"], "cols": "2fr 1fr"}, "wochenstunden", {"row": ["stunden_montag", "stunden_dienstag"], "cols": "1fr 1fr"}, {"row": ["stunden_mittwoch", "stunden_donnerstag"], "cols": "1fr 1fr"}, {"row": ["stunden_freitag", "stunden_samstag"], "cols": "1fr 1fr"}, "stunden_sonntag"],
  defaults: {
    'gueltig_ab': { kind: 'today' },
  },
  computed: {
    'wochenstunden': { op: 'add', left: { op: 'add', left: { op: 'add', left: { op: 'add', left: { op: 'add', left: { op: 'add', left: { kind: 'field', key: 'stunden_montag' }, right: { kind: 'field', key: 'stunden_dienstag' } }, right: { kind: 'field', key: 'stunden_mittwoch' } }, right: { kind: 'field', key: 'stunden_donnerstag' } }, right: { kind: 'field', key: 'stunden_freitag' } }, right: { kind: 'field', key: 'stunden_samstag' } }, right: { kind: 'field', key: 'stunden_sonntag' } },
  },
  numberFields: {
    'stunden_montag': { max: 24 },
    'stunden_dienstag': { max: 24 },
    'stunden_mittwoch': { max: 24 },
    'stunden_donnerstag': { max: 24 },
    'stunden_freitag': { max: 24 },
    'stunden_samstag': { max: 24 },
    'stunden_sonntag': { max: 24 },
  },
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
