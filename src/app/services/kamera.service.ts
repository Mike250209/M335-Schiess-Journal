import { Injectable } from '@angular/core';
import type { MediaResult } from '@capacitor/camera';
import { Camera, MediaTypeSelection } from '@capacitor/camera';

/** Zugriff auf die Kamera und die Galerie des Geräts über das Capacitor-Plugin. */
@Injectable({ providedIn: 'root' })
export class KameraService {
  /** Öffnet die Kamera. Gibt `null` zurück, wenn der Benutzer abbricht. */
  async fotografieren(): Promise<Blob | null> {
    try {
      const foto = await Camera.takePhoto({ quality: 70, targetWidth: 1600, correctOrientation: true });
      return await this.alsBlob(foto);
    } catch {
      return null;
    }
  }

  /** Öffnet die Galerie, um ein bestehendes Foto auszuwählen. */
  async ausGalerieWaehlen(): Promise<Blob | null> {
    try {
      const auswahl = await Camera.chooseFromGallery({ mediaType: MediaTypeSelection.Photo, limit: 1 });
      return auswahl.results.length > 0 ? await this.alsBlob(auswahl.results[0]) : null;
    } catch {
      return null;
    }
  }

  private async alsBlob(foto: MediaResult): Promise<Blob | null> {
    if (!foto.webPath) return null;
    const antwort = await fetch(foto.webPath);
    return antwort.blob();
  }
}
