import { Injectable } from '@angular/core';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@supabase/supabase-js';

import { environment } from '../../environments/environment';
import type {
  NeuerSchiessstand,
  NeuesProgramm,
  NeuesSchiessen,
  Programm,
  Schiessen,
  Schiessstand,
} from '../models/schiess-journal.models';

type Tabelle = 'programm' | 'schiessstand' | 'schiessen';

/** Storage-Bucket für die Fotos der Scheiben. */
const FOTO_BUCKET = 'scheiben';

@Injectable({ providedIn: 'root' })
export class SupabaseService {
  readonly client: SupabaseClient = createClient(environment.supabaseUrl, environment.supabaseKey);

  // ---------- Programm ----------
  getProgramme(): Promise<Programm[]> {
    return this.list<Programm>('programm', 'name');
  }
  getProgramm(id: string): Promise<Programm> {
    return this.get<Programm>('programm', id);
  }
  createProgramm(daten: NeuesProgramm): Promise<Programm> {
    return this.create<Programm>('programm', daten);
  }
  updateProgramm(id: string, daten: Partial<NeuesProgramm>): Promise<Programm> {
    return this.update<Programm>('programm', id, daten);
  }
  deleteProgramm(id: string): Promise<void> {
    return this.remove('programm', id);
  }

  // ---------- Schiessstand ----------
  getSchiessstaende(): Promise<Schiessstand[]> {
    return this.list<Schiessstand>('schiessstand', 'name');
  }
  getSchiessstand(id: string): Promise<Schiessstand> {
    return this.get<Schiessstand>('schiessstand', id);
  }
  createSchiessstand(daten: NeuerSchiessstand): Promise<Schiessstand> {
    return this.create<Schiessstand>('schiessstand', daten);
  }
  updateSchiessstand(id: string, daten: Partial<NeuerSchiessstand>): Promise<Schiessstand> {
    return this.update<Schiessstand>('schiessstand', id, daten);
  }
  deleteSchiessstand(id: string): Promise<void> {
    return this.remove('schiessstand', id);
  }

  // ---------- Schiessen ----------
  async getSchiessen(): Promise<Schiessen[]> {
    // Neueste zuerst; bei gleichem Datum entscheidet der Erfassungszeitpunkt.
    const { data, error } = await this.client
      .from('schiessen')
      .select('*')
      .order('datum', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data as Schiessen[];
  }
  getSchiessenById(id: string): Promise<Schiessen> {
    return this.get<Schiessen>('schiessen', id);
  }
  createSchiessen(daten: NeuesSchiessen): Promise<Schiessen> {
    return this.create<Schiessen>('schiessen', daten);
  }
  updateSchiessen(id: string, daten: Partial<NeuesSchiessen>): Promise<Schiessen> {
    return this.update<Schiessen>('schiessen', id, { ...daten, updated_at: new Date().toISOString() });
  }
  deleteSchiessen(id: string): Promise<void> {
    return this.remove('schiessen', id);
  }

  // ---------- Fotos (Storage) ----------
  async uploadFoto(foto: Blob): Promise<string> {
    const endung = foto.type === 'image/png' ? 'png' : 'jpg';
    const pfad = `${crypto.randomUUID()}.${endung}`;
    const { error } = await this.client.storage.from(FOTO_BUCKET).upload(pfad, foto, { contentType: foto.type });
    if (error) throw error;
    return pfad;
  }
  getFotoUrl(pfad: string): string {
    return this.client.storage.from(FOTO_BUCKET).getPublicUrl(pfad).data.publicUrl;
  }
  async deleteFoto(pfad: string): Promise<void> {
    const { error } = await this.client.storage.from(FOTO_BUCKET).remove([pfad]);
    if (error) throw error;
  }

  // ---------- Allgemeine Hilfsmethoden ----------
  private async list<T>(tabelle: Tabelle, sortierung: string, aufsteigend = true): Promise<T[]> {
    const { data, error } = await this.client.from(tabelle).select('*').order(sortierung, { ascending: aufsteigend });
    if (error) throw error;
    return data as T[];
  }

  private async get<T>(tabelle: Tabelle, id: string): Promise<T> {
    const { data, error } = await this.client.from(tabelle).select('*').eq('id', id).single();
    if (error) throw error;
    return data as T;
  }

  private async create<T>(tabelle: Tabelle, daten: object): Promise<T> {
    const { data, error } = await this.client.from(tabelle).insert(daten).select().single();
    if (error) throw error;
    return data as T;
  }

  private async update<T>(tabelle: Tabelle, id: string, daten: object): Promise<T> {
    const { data, error } = await this.client.from(tabelle).update(daten).eq('id', id).select().single();
    if (error) throw error;
    return data as T;
  }

  private async remove(tabelle: Tabelle, id: string): Promise<void> {
    const { error } = await this.client.from(tabelle).delete().eq('id', id);
    if (error) throw error;
  }
}
