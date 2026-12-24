// Apuntes desde una carpeta de Drive, con permiso de solo lectura. El token no se guarda: se pide al pulsar.
import { guessSubject } from '../lib/apuntes';
import { isBank, listDocs, readFile, saveDoc } from './apuntes';
import { requestToken } from './calendar';

const API = 'https://www.googleapis.com/drive/v3/files';
const FOLDER = 'application/vnd.google-apps.folder';
const EXPORTABLE = ['application/vnd.google-apps.document', 'application/vnd.google-apps.presentation'];

export const folderId = (link: string) => /folders\/([\w-]+)/.exec(link)?.[1] ?? (/^[\w-]{15,}$/.test(link.trim()) ? link.trim() : null);

type File_ = { id: string; name: string; mimeType: string; modifiedTime: string };

/** Importa los PDF (y Documentos y Presentaciones de Google) nuevos o cambiados de la carpeta y sus subcarpetas. */
export async function syncDrive(link: string, onStatus: (s: string) => void): Promise<string> {
  const root = folderId(link);
  if (!root) throw new Error('Ese enlace no parece una carpeta de Drive.');
  const { value } = await requestToken('https://www.googleapis.com/auth/drive.readonly');
  const get = async (url: string) => {
    const r = await fetch(url, { headers: { Authorization: `Bearer ${value}` } });
    if (!r.ok) throw new Error(r.status === 403 && /disabled|not been used/i.test(await r.text())
      ? 'Falta activar la «Google Drive API» en Google Cloud (ver README).' : `Drive respondió ${r.status}.`);
    return r;
  };

  onStatus('Mirando la carpeta…');
  const found: { file: File_; path: string }[] = [];
  let other = 0;
  const folders = [{ id: root, path: '' }];
  for (let i = 0; i < folders.length && i < 100; i++) {
    let page = '';
    do {
      const q = new URLSearchParams({ q: `'${folders[i].id}' in parents and trashed=false`, fields: 'nextPageToken,files(id,name,mimeType,modifiedTime)', pageSize: '200', ...(page && { pageToken: page }) });
      const j = (await (await get(`${API}?${q}`)).json()) as { files: File_[]; nextPageToken?: string };
      for (const file of j.files) {
        const path = folders[i].path + file.name;
        if (file.mimeType === FOLDER) folders.push({ id: file.id, path: `${path}/` });
        else if (file.mimeType === 'application/pdf' || EXPORTABLE.includes(file.mimeType) || isBank(file.name)) found.push({ file, path });
        else other++;
      }
      page = j.nextPageToken ?? '';
    } while (page);
  }

  const have = new Map((await listDocs()).map((d) => [d.name, d]));
  const todo = found.filter((x) => have.get(x.path)?.modified !== x.file.modifiedTime);
  const failed: string[] = [];
  for (const [i, { file, path }] of todo.entries()) {
    onStatus(`Descargando ${i + 1} de ${todo.length}: ${file.name}`);
    try {
      const url = EXPORTABLE.includes(file.mimeType) ? `${API}/${file.id}/export?mimeType=application/pdf` : `${API}/${file.id}?alt=media`;
      const subject = have.get(path)?.subject || guessSubject(path);
      await saveDoc({ ...(await readFile(new File([await (await get(url)).blob()], path), subject)), modified: file.modifiedTime });
    } catch (e) { failed.push(`${file.name}: ${(e as Error).message}`); }
  }
  return [
    !found.length ? 'No hay PDF ni documentos de Google en esa carpeta.' : `${todo.length - failed.length} archivos actualizados, ${found.length - todo.length} ya estaban al día.`,
    other && `${other} en otro formato (por ejemplo PowerPoint) no se han importado: guárdalos como PDF.`,
    failed.length && `No se pudieron leer: ${failed.join(' · ')}`,
  ].filter(Boolean).join(' ');
}
