import type { Programm, Schiessen } from '../models/schiess-journal.models';

export type Trend = 'steigend' | 'fallend' | 'stabil';

export interface Statistik {
  durchschnitt: number | null;
  bestesResultat: number | null;
  trend: Trend | null;
  anzahlDiesesJahr: number;
}

/** Resultat eines Schiessens in Prozent der maximal möglichen Punkte. */
export function berechneProzent(punkte: number, maxPunkte: number): number {
  if (maxPunkte <= 0) return 0;
  return Math.round((punkte / maxPunkte) * 100);
}

/**
 * Berechnet die Kennzahlen der Übersicht.
 * Durchschnitt, bestes Resultat und Trend beziehen sich auf die letzten 10 Schiessen.
 * Die Liste muss nach Datum absteigend sortiert sein (neuestes zuerst).
 */
export function berechneStatistik(schiessen: Schiessen[], programme: Programm[]): Statistik {
  const maxPunkteProProgramm = new Map(programme.map((p) => [p.id, p.max_punkte]));
  const letzteZehn = schiessen.slice(0, 10);
  const prozente = letzteZehn.map((s) => berechneProzent(s.punkte, maxPunkteProProgramm.get(s.programm_id) ?? 0));

  const aktuellesJahr = new Date().getFullYear().toString();
  const anzahlDiesesJahr = schiessen.filter((s) => s.datum.startsWith(aktuellesJahr)).length;

  if (prozente.length === 0) {
    return { durchschnitt: null, bestesResultat: null, trend: null, anzahlDiesesJahr };
  }

  return {
    durchschnitt: Math.round(mittelwert(prozente)),
    bestesResultat: Math.max(...prozente),
    trend: berechneTrend(prozente),
    anzahlDiesesJahr,
  };
}

/** Vergleicht die neuere mit der älteren Hälfte der Resultate. Ab 2 Prozentpunkten Unterschied gilt es als Trend. */
function berechneTrend(prozente: number[]): Trend | null {
  if (prozente.length < 2) return null;
  const mitte = Math.ceil(prozente.length / 2);
  const differenz = mittelwert(prozente.slice(0, mitte)) - mittelwert(prozente.slice(mitte));
  if (differenz >= 2) return 'steigend';
  if (differenz <= -2) return 'fallend';
  return 'stabil';
}

function mittelwert(werte: number[]): number {
  return werte.reduce((summe, wert) => summe + wert, 0) / werte.length;
}
