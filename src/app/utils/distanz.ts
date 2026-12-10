export interface Koordinaten {
  latitude: number;
  longitude: number;
}

const ERDRADIUS_KM = 6371;

/** Distanz zwischen zwei Koordinaten in Kilometern (Haversine-Formel). */
export function berechneDistanzKm(von: Koordinaten, nach: Koordinaten): number {
  const dLat = inRadiant(nach.latitude - von.latitude);
  const dLon = inRadiant(nach.longitude - von.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(inRadiant(von.latitude)) * Math.cos(inRadiant(nach.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * ERDRADIUS_KM * Math.asin(Math.sqrt(a));
}

/**
 * Sucht unter allen Einträgen mit Koordinaten den nächsten innerhalb der maximalen Distanz.
 * Gibt `null` zurück, wenn keiner nahe genug ist.
 */
export function findeNaechsten<T extends { latitude: number | null; longitude: number | null }>(
  position: Koordinaten,
  eintraege: T[],
  maxDistanzKm: number,
): T | null {
  let naechster: T | null = null;
  let kleinsteDistanz = maxDistanzKm;
  for (const eintrag of eintraege) {
    if (eintrag.latitude === null || eintrag.longitude === null) continue;
    const distanz = berechneDistanzKm(position, { latitude: eintrag.latitude, longitude: eintrag.longitude });
    if (distanz <= kleinsteDistanz) {
      naechster = eintrag;
      kleinsteDistanz = distanz;
    }
  }
  return naechster;
}

function inRadiant(grad: number): number {
  return (grad * Math.PI) / 180;
}
