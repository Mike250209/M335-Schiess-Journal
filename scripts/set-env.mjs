// Liest die Supabase-Zugangsdaten aus der .env-Datei und schreibt sie nach
// src/environments/env.ts, damit Angular sie beim Build einbauen kann.
// Läuft automatisch vor `ionic serve`, `ionic build`, `npm start`, `npm run build` und den Tests.
import { existsSync, writeFileSync } from 'node:fs';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const benoetigt = ['SUPABASE_URL', 'SUPABASE_KEY'];
const fehlend = benoetigt.filter((name) => !process.env[name]);

if (fehlend.length > 0) {
  console.error(`\n[set-env] Fehlende Variablen: ${fehlend.join(', ')}`);
  console.error('[set-env] Kopiere .env.example nach .env und trage die Werte aus dem Supabase Dashboard ein.\n');
  process.exit(1);
}

const inhalt = `// Automatisch erzeugt von scripts/set-env.mjs aus der .env-Datei. Nicht von Hand bearbeiten.
export const env = {
  supabaseUrl: ${JSON.stringify(process.env.SUPABASE_URL).replaceAll('"', "'")},
  supabaseKey: ${JSON.stringify(process.env.SUPABASE_KEY).replaceAll('"', "'")},
};
`;

writeFileSync('src/environments/env.ts', inhalt);
console.log('[set-env] src/environments/env.ts erzeugt.');
