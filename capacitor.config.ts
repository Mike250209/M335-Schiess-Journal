import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'mike.mamie.schiessjournal',
  appName: 'Schiess-Journal',
  webDir: 'www',
  plugins: {
    SplashScreen: {
      // Nur während des Ladens anzeigen. Bei längerer Anzeige wird der Seitentitel auf Android teils erst nach einem Tabwechsel gezeichnet.
      launchShowDuration: 0,
      backgroundColor: '#1e4d3a',
      showSpinner: false,
    },
  },
};

export default config;
