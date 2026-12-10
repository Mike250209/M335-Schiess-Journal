import type { Programm, Schiessen } from '../models/schiess-journal.models';

import { berechneProzent, berechneStatistik } from './statistik';

const programm: Programm = { id: 'p1', name: 'Obligatorisches', schuss_anzahl: 20, max_punkte: 100 };

function schiessen(punkte: number, datum = '2026-12-01'): Schiessen {
  return {
    id: crypto.randomUUID(),
    datum,
    art: 'Training',
    programm_id: 'p1',
    schiessstand_id: null,
    punkte,
    mentale_verfassung: 3,
    notizen: null,
    foto_pfad: null,
    created_at: '',
    updated_at: '',
  };
}

describe('Statistik', () => {
  it('berechnet das Resultat in Prozent', () => {
    expect(berechneProzent(84, 100)).toBe(84);
    expect(berechneProzent(54, 72)).toBe(75);
  });

  it('liefert leere Kennzahlen ohne Schiessen', () => {
    const statistik = berechneStatistik([], [programm]);
    expect(statistik.durchschnitt).toBeNull();
    expect(statistik.trend).toBeNull();
  });

  it('erkennt einen steigenden Trend', () => {
    const liste = [schiessen(90), schiessen(88), schiessen(80), schiessen(78)];
    const statistik = berechneStatistik(liste, [programm]);
    expect(statistik.durchschnitt).toBe(84);
    expect(statistik.bestesResultat).toBe(90);
    expect(statistik.trend).toBe('steigend');
  });

  it('berücksichtigt nur die letzten 10 Schiessen', () => {
    const liste = [
      ...Array(10)
        .fill(null)
        .map(() => schiessen(80)),
      schiessen(100),
    ];
    expect(berechneStatistik(liste, [programm]).bestesResultat).toBe(80);
  });
});
