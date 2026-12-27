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
    includePlugins: [
      '@capacitor/app',
      '@capacitor/browser',
      '@capacitor/preferences',
      '@capacitor/push-notifications',
      '@capawesome/capacitor-app-update',
      '@capgo/capacitor-social-login',
    ],
  },
  plugins: {
    // Avisos de los retos: con la app abierta no se enseñan (la pantalla del reto ya se pone al día)
    PushNotifications: {
      presentationOptions: [],
    },
    // «Continuar con Google» en Android y «Continuar con Apple» en iPhone (como en ArcheryTrack), sin el
    // SDK de Facebook ni su permiso AD_ID. Apple usa el sistema, sin SDK; el de Google se compila también en
    // iPhone, pero ahí no se ofrece (src/app/archerytrack/google.ts)
    SocialLogin: {
      providers: {
        google: true,
        facebook: false,
        apple: true,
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
