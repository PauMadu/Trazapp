/// <reference types="vite/client" />

/** Capacidad `downloads` del visor de Artifacts de claude.ai (solo existe allí). */
interface ClaudeDownloads {
  save(req: { filename: string; data: Blob | string }): Promise<{ status: 'saved' | 'delivered' }>;
}
interface Window {
  claude?: { use?: (name: 'downloads') => Promise<ClaudeDownloads | null> };
}

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_APP_NAME?: string;
  readonly VITE_APP_SHORT_NAME?: string;
  /** 'true' en el build de demo de un solo archivo (vista previa en sandbox: sin descargas ni GPS). */
  readonly VITE_ARTIFACT?: string;
}
