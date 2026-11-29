/** Build de demo en un iframe aislado (Artifact): el navegador bloquea las descargas. */
export const DOWNLOADS_BLOCKED = import.meta.env.VITE_ARTIFACT === 'true';

export function downloadBlob(blob: Blob, filename: string) {
  if (DOWNLOADS_BLOCKED) {
    throw new Error('Esta vista previa no permite descargar archivos. En la app desplegada el CSV/PDF se descarga al instante.');
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Nombre de archivo seguro: "Reformas Castellón S.L." → "reformas-castellon-sl" */
export const slug = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
