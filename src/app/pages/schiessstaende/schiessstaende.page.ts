import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import type { AbstractControl, ValidationErrors } from '@angular/forms';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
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
  IonInput,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonListHeader,
  IonRow,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { locateOutline, locationOutline, trashOutline } from 'ionicons/icons';

import type { NeuerSchiessstand, Schiessstand } from '../../models/schiess-journal.models';
import { StandortService } from '../../services/standort.service';
import { SupabaseService } from '../../services/supabase.service';
import type { Koordinaten } from '../../utils/distanz';
import { berechneDistanzKm } from '../../utils/distanz';

/** Breiten- und Längengrad müssen entweder beide oder gar nicht ausgefüllt sein. */
function koordinatenVollstaendig(gruppe: AbstractControl): ValidationErrors | null {
  const { latitude, longitude } = gruppe.value as { latitude: number | null; longitude: number | null };
  const hatLat = latitude !== null && latitude !== undefined && `${latitude}` !== '';
  const hatLon = longitude !== null && longitude !== undefined && `${longitude}` !== '';
  return hatLat === hatLon ? null : { koordinatenUnvollstaendig: true };
}

@Component({
  selector: 'app-schiessstaende',
  templateUrl: 'schiessstaende.page.html',
  styleUrls: ['schiessstaende.page.scss'],
  imports: [
    DecimalPipe,
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonList,
    IonListHeader,
    IonItem,
    IonItemSliding,
    IonItemOptions,
    IonItemOption,
    IonLabel,
    IonIcon,
    IonInput,
    IonButton,
    IonGrid,
    IonRow,
    IonCol,
    IonText,
    IonSpinner,
  ],
})
export class SchiessstaendePage {
  private readonly supabase = inject(SupabaseService);
  private readonly standort = inject(StandortService);
  private readonly alertController = inject(AlertController);
  private readonly toastController = inject(ToastController);

  readonly schiessstaende = signal<Schiessstand[]>([]);
  readonly position = signal<Koordinaten | null>(null);
  readonly bearbeiteterStand = signal<Schiessstand | null>(null);
  readonly sucheStandort = signal(false);
  readonly speichert = signal(false);

  readonly formular = new FormGroup(
    {
      name: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(80)] }),
      ort: new FormControl('', { nonNullable: true, validators: Validators.maxLength(80) }),
      latitude: new FormControl<number | null>(null, [Validators.min(-90), Validators.max(90)]),
      longitude: new FormControl<number | null>(null, [Validators.min(-180), Validators.max(180)]),
    },
    { validators: koordinatenVollstaendig },
  );

  constructor() {
    addIcons({ locateOutline, locationOutline, trashOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    await this.ladeStaende();
    // Distanzen nur anzeigen, wenn die Standortfreigabe schon erteilt wurde (keine Rückfrage beim Öffnen).
    if (await this.standort.istErlaubt()) {
      this.position.set(await this.standort.aktuellePosition());
    }
  }

  distanzKm(stand: Schiessstand): number | null {
    const position = this.position();
    if (!position || stand.latitude === null || stand.longitude === null) return null;
    return berechneDistanzKm(position, { latitude: stand.latitude, longitude: stand.longitude });
  }

  async standortUebernehmen(): Promise<void> {
    this.sucheStandort.set(true);
    const position = await this.standort.aktuellePosition();
    this.sucheStandort.set(false);
    if (!position) {
      await this.zeigeMeldung('Standort nicht verfügbar. Ist die Standortfreigabe aktiviert?', 'warning');
      return;
    }
    this.position.set(position);
    this.formular.patchValue({
      latitude: Number(position.latitude.toFixed(6)),
      longitude: Number(position.longitude.toFixed(6)),
    });
  }

  bearbeiten(stand: Schiessstand): void {
    this.bearbeiteterStand.set(stand);
    this.formular.reset({
      name: stand.name,
      ort: stand.ort ?? '',
      latitude: stand.latitude,
      longitude: stand.longitude,
    });
  }

  abbrechen(): void {
    this.bearbeiteterStand.set(null);
    this.formular.reset();
  }

  async speichern(): Promise<void> {
    if (this.formular.invalid) {
      this.formular.markAllAsTouched();
      await this.zeigeMeldung('Bitte die markierten Felder korrigieren.', 'warning');
      return;
    }

    const werte = this.formular.getRawValue();
    const daten: NeuerSchiessstand = {
      name: werte.name.trim(),
      ort: werte.ort.trim() || null,
      latitude: this.alsZahl(werte.latitude),
      longitude: this.alsZahl(werte.longitude),
    };

    this.speichert.set(true);
    try {
      const stand = this.bearbeiteterStand();
      if (stand) {
        await this.supabase.updateSchiessstand(stand.id, daten);
        await this.zeigeMeldung('Schiessstand aktualisiert.', 'success');
      } else {
        await this.supabase.createSchiessstand(daten);
        await this.zeigeMeldung('Schiessstand gespeichert.', 'success');
      }
      this.abbrechen();
      await this.ladeStaende();
    } catch {
      await this.zeigeMeldung('Speichern fehlgeschlagen.', 'danger');
    } finally {
      this.speichert.set(false);
    }
  }

  async loeschenBestaetigen(stand: Schiessstand, sliding?: IonItemSliding): Promise<void> {
    await sliding?.close();
    const alert = await this.alertController.create({
      header: 'Schiessstand löschen?',
      message: `«${stand.name}» wird endgültig gelöscht.`,
      buttons: [
        { text: 'Abbrechen', role: 'cancel' },
        { text: 'Löschen', role: 'destructive', handler: () => void this.loeschen(stand) },
      ],
    });
    await alert.present();
  }

  zeigeFehler(feld: keyof typeof this.formular.controls): boolean {
    const control = this.formular.controls[feld];
    return control.invalid && control.touched;
  }

  private async loeschen(stand: Schiessstand): Promise<void> {
    try {
      await this.supabase.deleteSchiessstand(stand.id);
      await this.zeigeMeldung('Schiessstand gelöscht.', 'success');
      if (this.bearbeiteterStand()?.id === stand.id) this.abbrechen();
      await this.ladeStaende();
    } catch {
      await this.zeigeMeldung('Der Stand wird noch von Schiessen verwendet und kann nicht gelöscht werden.', 'danger');
    }
  }

  private async ladeStaende(): Promise<void> {
    try {
      this.schiessstaende.set(await this.supabase.getSchiessstaende());
    } catch {
      await this.zeigeMeldung('Schiessstände konnten nicht geladen werden.', 'danger');
    }
  }

  private alsZahl(wert: number | string | null): number | null {
    return wert === null || `${wert}` === '' ? null : Number(wert);
  }

  private async zeigeMeldung(message: string, color: string): Promise<void> {
    const toast = await this.toastController.create({ message, color, duration: 2500 });
    await toast.present();
  }
}
