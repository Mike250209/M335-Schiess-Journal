import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { RefresherCustomEvent } from '@ionic/angular';
import {
  IonBadge,
  IonCard,
  IonCardContent,
  IonCol,
  IonContent,
  IonFab,
  IonFabButton,
  IonGrid,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonRefresher,
  IonRefresherContent,
  IonRow,
  IonSpinner,
  IonText,
  IonThumbnail,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  add,
  arrowDownOutline,
  arrowForwardOutline,
  arrowUpOutline,
  cloudOfflineOutline,
  imageOutline,
} from 'ionicons/icons';

import type { Programm, Schiessen, Schiessstand } from '../../models/schiess-journal.models';
import { OfflineService } from '../../services/offline.service';
import { SupabaseService } from '../../services/supabase.service';
import { berechneProzent, berechneStatistik } from '../../utils/statistik';

@Component({
  selector: 'app-uebersicht',
  templateUrl: 'uebersicht.page.html',
  styleUrls: ['uebersicht.page.scss'],
  imports: [
    DatePipe,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    IonGrid,
    IonRow,
    IonCol,
    IonCard,
    IonCardContent,
    IonList,
    IonListHeader,
    IonItem,
    IonLabel,
    IonNote,
    IonText,
    IonSpinner,
    IonIcon,
    IonFab,
    IonFabButton,
    IonThumbnail,
    IonBadge,
  ],
})
export class UebersichtPage {
  private readonly supabase = inject(SupabaseService);
  private readonly toastController = inject(ToastController);
  readonly offline = inject(OfflineService);

  readonly schiessenListe = signal<Schiessen[]>([]);
  readonly programme = signal<Programm[]>([]);
  readonly schiessstaende = signal<Schiessstand[]>([]);
  readonly laedt = signal(true);
  readonly aktuellesJahr = new Date().getFullYear();

  readonly statistik = computed(() => berechneStatistik(this.schiessenListe(), this.programme()));
  readonly trendIcon = computed(() => {
    switch (this.statistik().trend) {
      case 'steigend':
        return 'arrow-up-outline';
      case 'fallend':
        return 'arrow-down-outline';
      default:
        return 'arrow-forward-outline';
    }
  });

  constructor() {
    addIcons({ add, arrowUpOutline, arrowDownOutline, arrowForwardOutline, imageOutline, cloudOfflineOutline });

    // Nach einer erfolgreichen Synchronisation die Liste neu laden.
    effect(() => {
      if (this.offline.synchronisiert() > 0) {
        untracked(() => void this.ladeDaten());
      }
    });
  }

  ionViewWillEnter(): void {
    void this.ladeDaten();
  }

  async aktualisieren(event: RefresherCustomEvent): Promise<void> {
    await this.ladeDaten();
    await event.target.complete();
  }

  programmName(id: string): string {
    return this.programme().find((p) => p.id === id)?.name ?? 'Unbekanntes Programm';
  }

  standName(id: string | null): string {
    return this.schiessstaende().find((s) => s.id === id)?.name ?? 'Kein Stand';
  }

  fotoUrl(pfad: string): string {
    return this.supabase.getFotoUrl(pfad);
  }

  prozent(schiessen: Schiessen): number {
    const programm = this.programme().find((p) => p.id === schiessen.programm_id);
    return berechneProzent(schiessen.punkte, programm?.max_punkte ?? 0);
  }

  private async ladeDaten(): Promise<void> {
    try {
      // Ohne Netz direkt den Zwischenspeicher nehmen. Supabase würde sonst mehrere Sekunden lang neu versuchen.
      if (!this.offline.online()) throw new Error('Keine Verbindung');
      const [schiessen, programme, staende] = await Promise.all([
        this.supabase.getSchiessen(),
        this.supabase.getProgramme(),
        this.supabase.getSchiessstaende(),
      ]);
      this.schiessenListe.set(schiessen);
      this.programme.set(programme);
      this.schiessstaende.set(staende);
      await this.offline.zwischenspeichern('schiessen', schiessen);
      await this.offline.zwischenspeichern('programme', programme);
      await this.offline.zwischenspeichern('schiessstaende', staende);
    } catch {
      // Ohne Verbindung die zuletzt geladenen Daten anzeigen.
      const zwischengespeichert = await this.offline.ausZwischenspeicher<Schiessen[]>('schiessen');
      if (zwischengespeichert) {
        this.schiessenListe.set(zwischengespeichert);
        this.programme.set((await this.offline.ausZwischenspeicher<Programm[]>('programme')) ?? []);
        this.schiessstaende.set((await this.offline.ausZwischenspeicher<Schiessstand[]>('schiessstaende')) ?? []);
        return;
      }
      const toast = await this.toastController.create({
        message: 'Daten konnten nicht geladen werden.',
        duration: 3000,
        color: 'danger',
      });
      await toast.present();
    } finally {
      this.laedt.set(false);
    }
  }
}
