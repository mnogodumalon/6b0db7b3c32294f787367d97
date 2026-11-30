import type { Abwesenheiten, Arbeitszeitkalender, Buchungen, IstLeistungen, Mitarbeitende, Planstaende, Projekte, Projektquoten, Rechnungen, Tagesverteilung, Zahlungseingaenge } from './app';

export type EnrichedMitarbeitende = Mitarbeitende & {
  teamName: string;
};

export type EnrichedArbeitszeitkalender = Arbeitszeitkalender & {
  mitarbeiterName: string;
};

export type EnrichedProjektquoten = Projektquoten & {
  mitarbeiterName: string;
};

export type EnrichedAbwesenheiten = Abwesenheiten & {
  mitarbeiterName: string;
};

export type EnrichedProjekte = Projekte & {
  kundeName: string;
};

export type EnrichedBuchungen = Buchungen & {
  mitarbeiterName: string;
  projektName: string;
};

export type EnrichedTagesverteilung = Tagesverteilung & {
  buchungName: string;
};

export type EnrichedRechnungen = Rechnungen & {
  projektName: string;
  kundeName: string;
};

export type EnrichedZahlungseingaenge = Zahlungseingaenge & {
  rechnungName: string;
};

export type EnrichedIstLeistungen = IstLeistungen & {
  mitarbeiterName: string;
  projektName: string;
};

export type EnrichedPlanstaende = Planstaende & {
  mitarbeiterName: string;
  projektName: string;
};
