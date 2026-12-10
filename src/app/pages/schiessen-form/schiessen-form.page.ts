import { Component, computed, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonImg,
  IonInput,
  IonLabel,
  IonNote,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonText,
  IonTextarea,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { cameraOutline, closeCircle, imagesOutline } from 'ionicons/icons';

import type { NeuesSchiessen, Programm, Schiessstand } from '../../models/schiess-journal.models';
import { KameraService } from '../../services/kamera.service';
import { SupabaseService } from '../../services/supabase.service';
import { keinZukunftsdatum, punkteImBereich } from '../../validators/schiessen.validators';

@Component({
  selector: 'app-schiessen-form',
  templateUrl: 'schiessen-form.page.html',
  styleUrls: ['schiessen-form.page.scss'],
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonLabel,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonSegment,
    IonSegmentButton,
    IonTextarea,
    IonButton,
    IonNote,
    IonText,
    IonSpinner,
    IonIcon,
    IonImg,
  ],
})
export class SchiessenFormPage {
  private readonly supabase = inject(SupabaseService);
  private readonly router = inject(Router);
  private readonly toastController = inject(ToastController);
  private readonly kamera = inject(KameraService);

  /** Id aus der Route `uebersicht/:id/bearbeiten`. Ohne Id wird ein neues Schiessen erfasst. */
  readonly id = input<string>();
  readonly istBearbeitung = computed(() => !!this.id());

  readonly programme = signal<Programm[]>([]);
  readonly schiessstaende = signal<Schiessstand[]>([]);
  readonly speichert = signal(false);
  readonly mentaleStufen = [1, 2, 3, 4, 5];

  /** Neu aufgenommenes Foto, das beim Speichern hochgeladen wird. */
  private neuesFoto: Blob | null = null;
  /** Pfad des bereits gespeicherten Fotos (nur beim Bearbeiten). */
  private gespeicherterFotoPfad: string | null = null;
  readonly fotoVorschau = signal<string | null>(null);

  private readonly programmId = signal<string | null>(null);
  readonly gewaehltesProgramm = computed<Programm | undefined>(() =>
    this.programme().find((p) => p.id === this.programmId()),
  );

  readonly formular = new FormGroup({
    datum: new FormControl(this.heute(), {
      nonNullable: true,
      validators: [Validators.required, keinZukunftsdatum],
    }),
    art: new FormControl<'Training' | 'Wettkampf'>('Training', { nonNullable: true }),
    programmId: new FormControl<string | null>(null, Validators.required),
    schiessstandId: new FormControl<string | null>(null),
    punkte: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0),
      Validators.pattern(/^\d+$/),
      punkteImBereich((): number | null => this.gewaehltesProgramm()?.max_punkte ?? null),
    ]),
    mentaleVerfassung: new FormControl<number | null>(null, Validators.required),
    notizen: new FormControl('', { nonNullable: true, validators: Validators.maxLength(500) }),
  });

  constructor() {
    addIcons({ cameraOutline, imagesOutline, closeCircle });
    // Bei einem Programmwechsel muss die Punkte-Obergrenze neu geprüft werden.
    this.formular.controls.programmId.valueChanges.subscribe((programmId) => {
      this.programmId.set(programmId);
      this.formular.controls.punkte.updateValueAndValidity();
    });
  }

  async ionViewWillEnter(): Promise<void> {
    try {
      const [programme, staende] = await Promise.all([this.supabase.getProgramme(), this.supabase.getSchiessstaende()]);
      this.programme.set(programme);
      this.schiessstaende.set(staende);

      const id = this.id();
      if (id) {
        await this.ladeSchiessen(id);
      }
    } catch {
      await this.zeigeMeldung('Daten konnten nicht geladen werden.', 'danger');
    }
  }

  async speichern(): Promise<void> {
    if (this.formular.invalid) {
      this.formular.markAllAsTouched();
      await this.zeigeMeldung('Bitte die markierten Felder korrigieren.', 'warning');
      return;
    }

    this.speichert.set(true);
    try {
      const daten = this.formularDaten();
      if (this.neuesFoto) {
        daten.foto_pfad = await this.supabase.uploadFoto(this.neuesFoto);
      }
      const id = this.id();
      if (id) {
        await this.supabase.updateSchiessen(id, daten);
        await this.zeigeMeldung('Änderungen gespeichert.', 'success');
        await this.router.navigate(['/tabs/uebersicht', id]);
      } else {
        await this.supabase.createSchiessen(daten);
        await this.zeigeMeldung('Schiessen gespeichert.', 'success');
        this.zuruecksetzen();
        await this.router.navigate(['/tabs/uebersicht']);
      }
    } catch {
      await this.zeigeMeldung('Speichern fehlgeschlagen. Bitte erneut versuchen.', 'danger');
    } finally {
      this.speichert.set(false);
    }
  }

  async fotografieren(): Promise<void> {
    this.setzeFoto(await this.kamera.fotografieren());
  }

  async ausGalerieWaehlen(): Promise<void> {
    this.setzeFoto(await this.kamera.ausGalerieWaehlen());
  }

  fotoEntfernen(): void {
    this.neuesFoto = null;
    this.gespeicherterFotoPfad = null;
    this.fotoVorschau.set(null);
  }

  zeigeFehler(feld: keyof typeof this.formular.controls): boolean {
    const control = this.formular.controls[feld];
    return control.invalid && control.touched;
  }

  private setzeFoto(foto: Blob | null): void {
    if (!foto) return;
    this.neuesFoto = foto;
    this.fotoVorschau.set(URL.createObjectURL(foto));
  }

  private async ladeSchiessen(id: string): Promise<void> {
    const schiessen = await this.supabase.getSchiessenById(id);
    this.neuesFoto = null;
    this.gespeicherterFotoPfad = schiessen.foto_pfad;
    this.fotoVorschau.set(schiessen.foto_pfad ? this.supabase.getFotoUrl(schiessen.foto_pfad) : null);
    this.formular.setValue({
      datum: schiessen.datum,
      art: schiessen.art === 'Wettkampf' ? 'Wettkampf' : 'Training',
      programmId: schiessen.programm_id,
      schiessstandId: schiessen.schiessstand_id,
      punkte: schiessen.punkte,
      mentaleVerfassung: schiessen.mentale_verfassung,
      notizen: schiessen.notizen ?? '',
    });
  }

  private formularDaten(): NeuesSchiessen {
    const werte = this.formular.getRawValue();
    return {
      datum: werte.datum,
      art: werte.art,
      programm_id: werte.programmId!,
      schiessstand_id: werte.schiessstandId,
      punkte: Number(werte.punkte),
      mentale_verfassung: werte.mentaleVerfassung!,
      notizen: werte.notizen.trim() || null,
      foto_pfad: null,
    };
  }

  private zuruecksetzen(): void {
    this.formular.reset({ datum: this.heute(), art: 'Training', notizen: '' });
    this.fotoEntfernen();
  }

  private heute(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private async zeigeMeldung(message: string, color: string): Promise<void> {
    const toast = await this.toastController.create({ message, color, duration: 2500 });
    await toast.present();
  }
}
