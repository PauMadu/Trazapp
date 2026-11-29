/**
 * Entrega un archivo generado al usuario.
 *  · App normal (Firebase): descarga clásica con un <a download>.
 *  · Build de demo publicado como Artifact de claude.ai: el iframe aislado no
 *    permite descargas, así que se usa la capacidad `downloads` del visor
 *    (el usuario confirma el nombre y tamaño antes de guardar).
 */
const IN_ARTIFACT = import.meta.env.VITE_ARTIFACT === 'true';

export async function downloadBlob(blob: Blob, filename: string): Promise<void> {
  if (IN_ARTIFACT) {
    const downloads = await window.claude?.use?.('downloads');
    if (!downloads) {
      throw new Error('Esta vista previa no permite descargar archivos. En la app desplegada el CSV/PDF se descarga al instante.');
    }
    try {
      await downloads.save({ filename, data: blob });
    } catch (e) {
      const code = (e as { code?: string } | null)?.code;
      throw new Error(code === 'declined' ? 'Descarga cancelada.' : 'No se pudo guardar el archivo en esta vista previa.');
    }
    return;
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
