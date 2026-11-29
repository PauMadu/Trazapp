/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_APP_NAME?: string;
  readonly VITE_APP_SHORT_NAME?: string;
  /** 'true' en el build de demo de un solo archivo (vista previa en sandbox: sin descargas ni GPS). */
  readonly VITE_ARTIFACT?: string;
}
