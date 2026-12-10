import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonIcon,
  IonImg,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonRow,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { createOutline, star, starOutline, trashOutline } from 'ionicons/icons';

import type { Programm, Schiessen, Schiessstand } from '../../models/schiess-journal.models';
import { SupabaseService } from '../../services/supabase.service';
import { berechneProzent } from '../../utils/statistik';

@Component({
  selector: 'app-schiessen-detail',
  templateUrl: 'schiessen-detail.page.html',
  styleUrls: ['schiessen-detail.page.scss'],
  imports: [
    DatePipe,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonNote,
    IonIcon,
    IonButton,
    IonGrid,
    IonRow,
    IonCol,
    IonSpinner,
    IonImg,
  ],
})
export class SchiessenDetailPage {
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);
  private readonly alertController = inject(AlertController);
  private readonly toastController = inject(ToastController);

  /** Id aus der Route `uebersicht/:id`. */
  readonly id = input.required<string>();

  readonly schiessen = signal<Schiessen | null>(null);
  readonly programm = signal<Programm | null>(null);
  readonly schiessstand = signal<Schiessstand | null>(null);
  readonly sterne = [1, 2, 3, 4, 5];

  readonly fotoUrl = computed(() => {
    const pfad = this.schiessen()?.foto_pfad;
    return pfad ? this.supabase.getFotoUrl(pfad) : null;
  });

  readonly prozent = computed(() => {
    const schiessen = this.schiessen();
    const programm = this.programm();
    return schiessen && programm ? berechneProzent(schiessen.punkte, programm.max_punkte) : 0;
  });

  constructor() {
    addIcons({ createOutline, trashOutline, star, starOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    try {
      const schiessen = await this.supabase.getSchiessenById(this.id());
      const [programm, schiessstand] = await Promise.all([
        this.supabase.getProgramm(schiessen.programm_id),
        schiessen.schiessstand_id ? this.supabase.getSchiessstand(schiessen.schiessstand_id) : null,
      ]);
      this.schiessen.set(schiessen);
      this.programm.set(programm);
      this.schiessstand.set(schiessstand);
    } catch {
      await this.zeigeMeldung('Schiessen konnte nicht geladen werden.', 'danger');
    }
  }

  async bearbeiten(): Promise<void> {
    await this.router.navigate(['/tabs/uebersicht', this.id(), 'bearbeiten']);
  }

  async loeschenBestaetigen(): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Schiessen löschen?',
      message: 'Das Schiessen wird endgültig gelöscht.',
      buttons: [
        { text: 'Abbrechen', role: 'cancel' },
        { text: 'Löschen', role: 'destructive', handler: () => void this.loeschen() },
      ],
    });
    await alert.present();
  }

  private async loeschen(): Promise<void> {
    try {
      const fotoPfad = this.schiessen()?.foto_pfad;
      await this.supabase.deleteSchiessen(this.id());
      if (fotoPfad) {
        await this.supabase.deleteFoto(fotoPfad);
      }
      await this.zeigeMeldung('Schiessen gelöscht.', 'success');
      await this.router.navigate(['/tabs/uebersicht']);
    } catch {
      await this.zeigeMeldung('Löschen fehlgeschlagen.', 'danger');
    }
  }

  private async zeigeMeldung(message: string, color: string): Promise<void> {
    const toast = await this.toastController.create({ message, color, duration: 2500 });
    await toast.present();
  }
}
