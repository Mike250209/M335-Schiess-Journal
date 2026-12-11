# Schiess-Journal

Mobile App für Sportschützen (Gewehr 300 m), mit der Trainings und Wettkämpfe direkt im Schiessstand erfasst werden.
Pro Schiessen werden Datum, Art, Programm, Punkte, Schiessstand, ein Foto der Scheibe, die mentale Verfassung und Notizen gespeichert.
Die Übersicht zeigt Durchschnitt, bestes Resultat und Trend der letzten 10 Schiessen.

Projektarbeit im ÜK Modul 335 «Mobile-Applikation realisieren».

## Funktionen

| Ansicht | Inhalt |
| --- | --- |
| Übersicht | Kennzahlen, Liste der Schiessen, Offline-Hinweis, Pull-to-Refresh |
| Erfassen / Bearbeiten | Formular mit Validierung, Stand-Vorschlag per GPS, Foto der Scheibe |
| Detail | Scheibenfoto, Resultat in Prozent, Notizen, Bearbeiten und Löschen |
| Einstellungen | Dark Mode, Standardprogramm, Netz- und Sync-Status |
| Schiessstände | Stände anlegen, bearbeiten, löschen, aktuellen Standort übernehmen |

### Geräteschnittstellen (Capacitor-Plugins)

- **Kamera** (`@capacitor/camera`): Foto der Scheibe aufnehmen oder aus der Galerie wählen
- **Geolocation** (`@capacitor/geolocation`): nächsten Schiessstand im Umkreis von 2 km vorschlagen, Standort eines Stands übernehmen
- **Netzstatus** (`@capacitor/network`): Offline-Hinweis und automatische Synchronisation
- **Lokale Speicherung** (`@capacitor/preferences`): Einstellungen, offline erfasste Schiessen und zwischengespeicherte Daten

## Technologien

- Ionic 9, Angular 22 (Standalone Components, Signals, Reactive Forms)
- Capacitor 9 (PWA und Android)
- Supabase (Postgres-Datenbank und Storage für die Fotos)

## Voraussetzungen

- Node.js 24 und npm
- Ein Supabase-Projekt mit den Tabellen `programm`, `schiessstand` und `schiessen` (siehe Projektdokumentation)
- Für Android: Android Studio mit Android SDK

## Installation

```bash
git clone <repository-url>
cd M335-Schiess-Journal
npm install
```

### Supabase einrichten

1. `.env.example` nach `.env` kopieren und `SUPABASE_URL` sowie `SUPABASE_KEY` (Publishable Key) eintragen. Die Werte stehen in der Projektdokumentation unter «Sensitive Informationen» oder im Supabase Dashboard.
   Beim Start und Build erzeugt `scripts/set-env.mjs` daraus automatisch `src/environments/env.ts`.
2. Im Supabase Dashboard unter «SQL Editor» den Inhalt von `supabase/setup.sql` ausführen.
   Das legt den Storage-Bucket `scheiben` für die Fotos mit den Zugriffsregeln an.

## Starten (Browser / PWA)

```bash
npm start
```

Die App läuft danach unter http://localhost:4200.

## Android-App bauen

```bash
npm run build
npx cap sync android
npx cap open android
```

In Android Studio über **Build > Build App Bundle(s) / APK(s) > Build APK(s)** die APK erstellen.
Alternativ ohne Android Studio:

```bash
cd android
./gradlew assembleDebug
```

Die APK liegt danach unter `android/app/build/outputs/apk/debug/app-debug.apk`.

### App-Icon und Splashscreen

Die Quelldateien liegen in `assets/`. Nach einer Änderung neu erzeugen mit:

```bash
npx capacitor-assets generate --android --pwa
```

## Tests und Linting

```bash
npm run test:unit
npm run lint
```

## Projektstruktur

```
src/app/
├── models/        Typen für die Supabase-Tabellen
├── pages/         Ansichten (Übersicht, Formular, Detail, Einstellungen, Schiessstände)
├── services/      Supabase, Kamera, Standort, Einstellungen, Offline-Synchronisation
├── tabs/          Tab-Navigation und Routen
├── utils/         Statistik- und Distanzberechnung (mit Unit-Tests)
└── validators/    Eigene Formular-Validatoren
```
