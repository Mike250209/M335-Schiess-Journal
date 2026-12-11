import { inject, Injectable, signal } from '@angular/core';
import { Network } from '@capacitor/network';
import { Preferences } from '@capacitor/preferences';

import type { NeuesSchiessen } from '../models/schiess-journal.models';

import { SupabaseService } from './supabase.service';

const SCHLUESSEL_WARTESCHLANGE = 'offline.warteschlange';
const CACHE_PREFIX = 'cache.';

/** Ein Schiessen, das offline erfasst wurde und noch nicht in Supabase gespeichert ist. */
export interface OfflineSchiessen {
  lokaleId: string;
  daten: NeuesSchiessen;
  /** Foto als Data-URL, da Preferences nur Text speichern kann. */
  foto: string | null;
}

/**
 * Überwacht den Netzstatus (Capacitor Network) und speichert Daten lokal (Capacitor Preferences):
 * - Schiessen, die ohne Verbindung erfasst werden, landen in einer Warteschlange
 *   und werden hochgeladen, sobald wieder eine Verbindung besteht.
 * - Zuletzt geladene Daten werden zwischengespeichert, damit die App auch offline nutzbar ist.
 */
@Injectable({ providedIn: 'root' })
export class OfflineService {
  private readonly supabase = inject(SupabaseService);

  readonly online = signal(true);
  readonly warteschlange = signal<OfflineSchiessen[]>([]);
  readonly synchronisiert = signal(0);
  private synchronisiertGerade = false;

  /** Wird beim App-Start aufgerufen. */
  async starten(): Promise<void> {
    await this.ladeWarteschlange();
    const status = await Network.getStatus();
    this.online.set(status.connected);

    await Network.addListener('networkStatusChange', (neuerStatus) => {
      this.online.set(neuerStatus.connected);
      if (neuerStatus.connected) {
        void this.synchronisieren();
      }
    });

    if (status.connected) {
      await this.synchronisieren();
    }
  }

  /**
   * Speichert ein neues Schiessen. Ohne Verbindung (oder wenn Supabase nicht erreichbar ist)
   * wird es lokal abgelegt und später synchronisiert.
   */
  async schiessenSpeichern(daten: NeuesSchiessen, foto: Blob | null): Promise<'online' | 'offline'> {
    if (this.online()) {
      try {
        await this.hochladen(daten, foto);
        return 'online';
      } catch {
        // Verbindung zu Supabase fehlgeschlagen: lokal speichern.
      }
    }
    const eintrag: OfflineSchiessen = {
      lokaleId: crypto.randomUUID(),
      daten,
      foto: foto ? await this.alsDataUrl(foto) : null,
    };
    await this.speichereWarteschlange([...this.warteschlange(), eintrag]);
    return 'offline';
  }

  /** Lädt alle offline erfassten Schiessen zu Supabase hoch. Gibt die Anzahl hochgeladener Einträge zurück. */
  async synchronisieren(): Promise<number> {
    if (this.synchronisiertGerade || this.warteschlange().length === 0) return 0;
    this.synchronisiertGerade = true;
    let anzahl = 0;
    try {
      for (const eintrag of this.warteschlange()) {
        const foto = eintrag.foto ? await (await fetch(eintrag.foto)).blob() : null;
        await this.hochladen(eintrag.daten, foto);
        await this.speichereWarteschlange(this.warteschlange().filter((e) => e.lokaleId !== eintrag.lokaleId));
        anzahl++;
      }
    } catch {
      // Abbruch: die restlichen Einträge bleiben in der Warteschlange.
    } finally {
      this.synchronisiertGerade = false;
      if (anzahl > 0) {
        this.synchronisiert.update((wert) => wert + 1);
      }
    }
    return anzahl;
  }

  async zwischenspeichern<T>(schluessel: string, daten: T): Promise<void> {
    await Preferences.set({ key: CACHE_PREFIX + schluessel, value: JSON.stringify(daten) });
  }

  async ausZwischenspeicher<T>(schluessel: string): Promise<T | null> {
    const { value } = await Preferences.get({ key: CACHE_PREFIX + schluessel });
    return value ? (JSON.parse(value) as T) : null;
  }

  private async hochladen(daten: NeuesSchiessen, foto: Blob | null): Promise<void> {
    const fotoPfad = foto ? await this.supabase.uploadFoto(foto) : daten.foto_pfad;
    await this.supabase.createSchiessen({ ...daten, foto_pfad: fotoPfad });
  }

  private async ladeWarteschlange(): Promise<void> {
    const { value } = await Preferences.get({ key: SCHLUESSEL_WARTESCHLANGE });
    this.warteschlange.set(value ? (JSON.parse(value) as OfflineSchiessen[]) : []);
  }

  private async speichereWarteschlange(eintraege: OfflineSchiessen[]): Promise<void> {
    this.warteschlange.set(eintraege);
    await Preferences.set({ key: SCHLUESSEL_WARTESCHLANGE, value: JSON.stringify(eintraege) });
  }

  private alsDataUrl(foto: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (): void => resolve(reader.result as string);
      reader.onerror = (): void => reject(reader.error);
      reader.readAsDataURL(foto);
    });
  }
}
