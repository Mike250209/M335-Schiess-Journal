import { berechneDistanzKm, findeNaechsten } from './distanz';

describe('Distanz', () => {
  const basel = { latitude: 47.5596, longitude: 7.5886 };
  const liestal = { latitude: 47.4839, longitude: 7.7347 };

  it('berechnet die Distanz Basel–Liestal (ca. 14 km)', () => {
    expect(berechneDistanzKm(basel, liestal)).toBeCloseTo(13.8, 0);
  });

  it('findet nur Stände innerhalb der maximalen Distanz', () => {
    const staende = [
      { name: 'Liestal', ...liestal },
      { name: 'Ohne Koordinaten', latitude: null, longitude: null },
    ];
    expect(findeNaechsten(basel, staende, 2)).toBeNull();
    expect(findeNaechsten(basel, staende, 20)?.name).toBe('Liestal');
  });
});
