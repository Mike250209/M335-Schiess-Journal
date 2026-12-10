import { Injectable } from '@angular/core';
import { Geolocation } from '@capacitor/geolocation';

import type { Koordinaten } from '../utils/distanz';

/** Bestimmt den aktuellen Standort über das Capacitor-Geolocation-Plugin. */
@Injectable({ providedIn: 'root' })
export class StandortService {
  /** Prüft ohne Rückfrage an den Benutzer, ob die Standortfreigabe schon erteilt wurde. */
  async istErlaubt(): Promise<boolean> {
    try {
      const status = await Geolocation.checkPermissions();
      return status.location === 'granted' || status.coarseLocation === 'granted';
    } catch {
      return false;
    }
  }

  /** Gibt `null` zurück, wenn der Standort nicht verfügbar ist oder die Berechtigung fehlt. */
  async aktuellePosition(): Promise<Koordinaten | null> {
    try {
      const position = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 10000 });
      return { latitude: position.coords.latitude, longitude: position.coords.longitude };
    } catch {
      return null;
    }
  }
}
