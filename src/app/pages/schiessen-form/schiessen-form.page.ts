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
import { EinstellungenService } from '../../services/einstellungen.service';
import { KameraService } from '../../services/kamera.service';
import { OfflineService } from '../../services/offline.service';
import { StandortService } from '../../services/standort.service';
import { SupabaseService } from '../../services/supabase.service';
import { findeNaechsten } from '../../utils/distanz';
import { keinZukunftsdatum, punkteImBereich } from '../../validators/schiessen.validators';

/** Ein Stand wird nur vorgeschlagen, wenn er höchstens so weit entfernt ist. */
const MAX_DISTANZ_VORSCHLAG_KM = 2;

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
  private readonly standort = inject(StandortService);
  private readonly einstellungen = inject(EinstellungenService);
  private readonly offline = inject(OfflineService);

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
  readonly vorgeschlagenerStand = signal<Schiessstand | null>(null);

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
      await this.ladeAuswahllisten();

      const id = this.id();
      if (id) {
        await this.ladeSchiessen(id);
      } else {
        this.setzeStandardProgramm();
        // Der Standort wird erst abgefragt, wenn es überhaupt einen Stand mit Koordinaten gibt.
        if (!this.formular.controls.schiessstandId.value && this.hatStaendeMitKoordinaten()) {
          await this.standVorschlagen();
        }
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
      const id = this.id();
      if (id) {
        if (this.neuesFoto) {
          daten.foto_pfad = await this.supabase.uploadFoto(this.neuesFoto);
        }
        await this.supabase.updateSchiessen(id, daten);
        await this.zeigeMeldung('Änderungen gespeichert.', 'success');
        await this.router.navigate(['/tabs/uebersicht', id]);
      } else {
        const ergebnis = await this.offline.schiessenSpeichern(daten, this.neuesFoto);
        if (ergebnis === 'online') {
          await this.zeigeMeldung('Schiessen gespeichert.', 'success');
        } else {
          await this.zeigeMeldung('Offline gespeichert. Wird bei Verbindung synchronisiert.', 'warning');
        }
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

  /** Lädt Programme und Stände. Ohne Verbindung werden die zuletzt geladenen Daten verwendet. */
  private async ladeAuswahllisten(): Promise<void> {
    try {
      // Ohne Netz direkt den Zwischenspeicher nehmen. Supabase würde sonst mehrere Sekunden lang neu versuchen.
      if (!this.offline.online()) throw new Error('Keine Verbindung');
      const [programme, staende] = await Promise.all([this.supabase.getProgramme(), this.supabase.getSchiessstaende()]);
      this.programme.set(programme);
      this.schiessstaende.set(staende);
      await this.offline.zwischenspeichern('programme', programme);
      await this.offline.zwischenspeichern('schiessstaende', staende);
    } catch (fehler) {
      const programme = await this.offline.ausZwischenspeicher<Programm[]>('programme');
      if (!programme) throw fehler;
      this.programme.set(programme);
      this.schiessstaende.set((await this.offline.ausZwischenspeicher<Schiessstand[]>('schiessstaende')) ?? []);
    }
  }

  /** Übernimmt das Standardprogramm aus den Einstellungen, falls noch keines gewählt ist. */
  private setzeStandardProgramm(): void {
    const standardProgrammId = this.einstellungen.standardProgrammId();
    const existiert = this.programme().some((p) => p.id === standardProgrammId);
    if (!this.formular.controls.programmId.value && existiert) {
      this.formular.controls.programmId.setValue(standardProgrammId);
    }
  }

  /** Wählt den nächsten gespeicherten Stand im Umkreis von 2 km anhand des GPS-Standorts vor. */
  private async standVorschlagen(): Promise<void> {
    const position = await this.standort.aktuellePosition();
    if (!position) return;
    const naechster = findeNaechsten(position, this.schiessstaende(), MAX_DISTANZ_VORSCHLAG_KM);
    this.vorgeschlagenerStand.set(naechster);
    if (naechster) {
      this.formular.controls.schiessstandId.setValue(naechster.id);
    }
  }

  private hatStaendeMitKoordinaten(): boolean {
    return this.schiessstaende().some((stand) => stand.latitude !== null && stand.longitude !== null);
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
      // Beim Bearbeiten ohne neues Foto bleibt das bisherige Foto erhalten.
      foto_pfad: this.gespeicherterFotoPfad,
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
