// Apuntes en este dispositivo: el texto de cada PDF se extrae aquí y se guarda en IndexedDB.
// No se suben a ningún sitio; a Gemini solo viajan los fragmentos que responden a cada pregunta.
// shortcut: cada dispositivo importa sus propios PDF; compartirlos entre dispositivos pediría reglas de Firestore o Storage.
import { chunkPages, type Chunk } from '../lib/apuntes';
import { parseBank, type Question } from '../lib/quiz';
import type { Subject } from '../lib/study';

export type Doc = { name: string; subject: Subject | ''; pages: number; chunks: Chunk[]; modified?: string; questions?: Question[] }; // modified: versión en Drive; questions: banco propio

function store<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('lp-apuntes', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('docs', { keyPath: 'name' });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('docs', mode);
      const req = run(tx.objectStore('docs'));
      tx.oncomplete = () => { open.result.close(); resolve(req.result); };
      tx.onabort = tx.onerror = () => { open.result.close(); reject(tx.error ?? new Error('No se pudo guardar en este dispositivo.')); };
    };
  });
}

export const listDocs = () => store<Doc[]>('readonly', (s) => s.getAll());
export const saveDoc = (d: Doc) => store('readwrite', (s) => s.put(d));
export const removeDoc = (name: string) => store('readwrite', (s) => s.delete(name));

export const isBank = (name: string) => name.toLowerCase().endsWith('.preguntas.json');

/** Un PDF de apuntes o un banco de preguntas. */
export async function readFile(file: File, subject: Subject | ''): Promise<Doc> {
  if (!isBank(file.name)) return readPdf(file, subject);
  const questions = parseBank(await file.text());
  if (!questions.length) throw new Error(`«${file.name}» no tiene preguntas válidas.`);
  return { name: file.name, subject: '', pages: 0, chunks: [], questions };
}

async function readPdf(file: File, subject: Subject | ''): Promise<Doc> {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    const pdf = await task.promise;
    const pages: string[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const { items } = await (await pdf.getPage(i)).getTextContent();
      pages.push(items.map((x) => ('str' in x ? x.str + (x.hasEOL ? '\n' : '') : '')).join(''));
    }
    const chunks = chunkPages(file.name, subject, pages);
    if (!chunks.length) throw new Error(`«${file.name}» no tiene texto seleccionable (¿es un escaneo?).`);
    return { name: file.name, subject, pages: pdf.numPages, chunks };
  } finally {
    await task.destroy();
  }
}
