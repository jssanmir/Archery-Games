import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.archerytrack.games',
  appName: 'Archery Games',
  webDir: 'dist/archery-games/browser',
  // https://localhost: el origen que ya admite el CORS de ArcheryTrack
  server: { androidScheme: 'https' },
  // iOS sirve la app desde capacitor://localhost; las llamadas a ArcheryTrack van por HTTP nativo
  // (fetch-nativo.ts), así que no hace falta tocar su CORS.
  ios: {
    // Sin el plugin de Google/Facebook: en iOS no se entra con Google (Apple exigiría también
    // «Iniciar sesión con Apple»). Así el SDK de Facebook no entra en la app.
    includePlugins: ['@capacitor/app', '@capacitor/browser', '@capawesome/capacitor-app-update'],
  },
  plugins: {
    // «Continuar con Google» (como en ArcheryTrack), sin el SDK de Facebook ni su permiso AD_ID
    SocialLogin: {
      providers: {
        google: true,
        facebook: false,
        apple: false,
        twitter: false,
      },
    },
    // Android 15+ dibuja la app bajo la barra de estado (edge-to-edge).
    // La web respeta las zonas seguras con --zona-segura-* (styles.scss).
    SystemBars: {
      insetsHandling: 'css',
      // Iconos claros sobre el fondo oscuro
      style: 'DARK',
      // index.html ya usa viewport-fit=cover: evita saltos al arrancar
      initialViewportFitValueHint: 'cover',
    },
  },
};

export default config;
