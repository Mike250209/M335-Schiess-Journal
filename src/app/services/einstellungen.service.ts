import { Injectable, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

const SCHLUESSEL_DARK_MODE = 'einstellung.darkMode';
const SCHLUESSEL_STANDARD_PROGRAMM = 'einstellung.standardProgramm';

/** Speichert die Benutzereinstellungen lokal auf dem Gerät (Capacitor Preferences). */
@Injectable({ providedIn: 'root' })
export class EinstellungenService {
  readonly darkMode = signal(false);
  readonly standardProgrammId = signal<string | null>(null);

  /** Lädt die gespeicherten Einstellungen. Wird beim App-Start aufgerufen. */
  async laden(): Promise<void> {
    const [darkMode, standardProgramm] = await Promise.all([
      Preferences.get({ key: SCHLUESSEL_DARK_MODE }),
      Preferences.get({ key: SCHLUESSEL_STANDARD_PROGRAMM }),
    ]);
    // Ohne gespeicherte Wahl wird die Einstellung des Systems übernommen.
    const systemDunkel = window.matchMedia('(prefers-color-scheme: dark)').matches;
    this.wendeDarkModeAn(darkMode.value === null ? systemDunkel : darkMode.value === 'true');
    this.standardProgrammId.set(standardProgramm.value);
  }

  async setzeDarkMode(aktiv: boolean): Promise<void> {
    this.wendeDarkModeAn(aktiv);
    await Preferences.set({ key: SCHLUESSEL_DARK_MODE, value: String(aktiv) });
  }

  async setzeStandardProgramm(programmId: string | null): Promise<void> {
    this.standardProgrammId.set(programmId);
    if (programmId) {
      await Preferences.set({ key: SCHLUESSEL_STANDARD_PROGRAMM, value: programmId });
    } else {
      await Preferences.remove({ key: SCHLUESSEL_STANDARD_PROGRAMM });
    }
  }

  private wendeDarkModeAn(aktiv: boolean): void {
    this.darkMode.set(aktiv);
    document.documentElement.classList.toggle('ion-palette-dark', aktiv);
  }
}
