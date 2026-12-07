export interface Programm {
  id: string;
  name: string;
  schuss_anzahl: number;
  max_punkte: number;
}

export interface Schiessstand {
  id: string;
  name: string;
  ort: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

export interface Schiessen {
  id: string;
  datum: string;
  art: string;
  programm_id: string;
  schiessstand_id: string | null;
  punkte: number;
  mentale_verfassung: number;
  notizen: string | null;
  foto_pfad: string | null;
  created_at: string;
  updated_at: string;
}

export type NeuesProgramm = Omit<Programm, 'id'>;
export type NeuerSchiessstand = Omit<Schiessstand, 'id' | 'created_at'>;
export type NeuesSchiessen = Omit<Schiessen, 'id' | 'created_at' | 'updated_at'>;
