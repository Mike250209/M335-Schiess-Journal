import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { SelectCustomEvent, ToggleCustomEvent } from '@ionic/angular';
import {
  IonButton,
  IonChip,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToggle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  cloudUploadOutline,
  informationCircleOutline,
  locationOutline,
  moonOutline,
  ribbonOutline,
  wifiOutline,
} from 'ionicons/icons';

import type { Programm } from '../../models/schiess-journal.models';
import { EinstellungenService } from '../../services/einstellungen.service';
import { OfflineService } from '../../services/offline.service';
import { SupabaseService } from '../../services/supabase.service';

@Component({
  selector: 'app-einstellungen',
  templateUrl: 'einstellungen.page.html',
  styleUrls: ['einstellungen.page.scss'],
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonListHeader,
    IonItem,
    IonLabel,
    IonNote,
    IonToggle,
    IonSelect,
    IonSelectOption,
    IonIcon,
    IonChip,
    IonButton,
  ],
})
export class EinstellungenPage {
  private readonly supabase = inject(SupabaseService);
  private readonly toastController = inject(ToastController);
  readonly einstellungen = inject(EinstellungenService);
  readonly offline = inject(OfflineService);

  readonly programme = signal<Programm[]>([]);
  readonly appVersion = '1.0.0';

  constructor() {
    addIcons({
      moonOutline,
      ribbonOutline,
      locationOutline,
      informationCircleOutline,
      wifiOutline,
      cloudUploadOutline,
    });
  }

  async ionViewWillEnter(): Promise<void> {
    try {
      this.programme.set(await this.supabase.getProgramme());
    } catch {
      const toast = await this.toastController.create({
        message: 'Programme konnten nicht geladen werden.',
        color: 'danger',
        duration: 2500,
      });
      await toast.present();
    }
  }

  async jetztSynchronisieren(): Promise<void> {
    const anzahl = await this.offline.synchronisieren();
    const toast = await this.toastController.create({
      message: anzahl > 0 ? `${anzahl} Einträge synchronisiert.` : 'Synchronisation nicht möglich.',
      color: anzahl > 0 ? 'success' : 'warning',
      duration: 2500,
    });
    await toast.present();
  }

  async darkModeGeaendert(event: ToggleCustomEvent): Promise<void> {
    await this.einstellungen.setzeDarkMode(event.detail.checked);
  }

  async standardProgrammGeaendert(event: SelectCustomEvent<string | null>): Promise<void> {
    await this.einstellungen.setzeStandardProgramm(event.detail.value);
  }
}
