// Buscador de apuntes: trocea el texto de cada página y puntúa los fragmentos con BM25. Sin red y sin IA.
import { SUBJECTS, type Subject } from './study.ts';

export type Chunk = { doc: string; subject: Subject | ''; page: number; text: string };

export function chunkPages(doc: string, subject: Subject | '', pages: string[], size = 1200, overlap = 150): Chunk[] {
  const out: Chunk[] = [];
  pages.forEach((raw, i) => {
    const text = raw.replace(/\s+/g, ' ').trim();
    for (let at = 0; at < text.length; at += size - overlap) {
      out.push({ doc, subject, page: i + 1, text: text.slice(at, at + size) });
      if (at + size >= text.length) break;
    }
  });
  return out;
}

const STOP = new Set('a al algo como con cual cuando de del dos el ella en entre es esta este explica explicame hay la las le lo los me mi mis no o para pero por porque que se segun si sin sobre son su sus tema un una uno y ya apunte apuntes pregunta preguntas examen hazme dime the of and to in is for on with'.split(' '));

export const tokens = (text: string) =>
  (text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().match(/[a-z0-9]+/g) ?? [])
    .filter((t) => (t.length > 1 || /\d/.test(t)) && !STOP.has(t));

/** «AA - Tema 3.pdf» → 'AA'. Vacío si el nombre no dice la asignatura. */
export function guessSubject(name: string): Subject | '' {
  const n = name.toLowerCase().replace(/[_\-.]+/g, ' ');
  if (/aprendizaje|machine/.test(n)) return 'AA';
  if (/big ?data|\biot\b/.test(n)) return 'BigData';
  if (/interfa|hombre m/.test(n)) return 'HCI';
  if (/rob[oó]tica/.test(n)) return 'RI';
  return SUBJECTS.find((s) => new RegExp(`\\b${s.id.toLowerCase()}\\b`).test(n))?.id ?? '';
}

/** Asignaturas nombradas en una pregunta. */
export function subjectsIn(q: string): Subject[] {
  const n = q.toLowerCase();
  const names: Record<Subject, RegExp> = {
    AA: /\baa\b|aprendizaje autom/, BigData: /big ?data|\biot\b/, HCI: /\bhci\b|interfaces/, RI: /\bri\b|rob[oó]tica industrial/,
  };
  return SUBJECTS.map((s) => s.id).filter((id) => names[id].test(n));
}

/** «tema 3» en la pregunta favorece los archivos de ese tema. */
const topicOf = (s: string) => /\b(?:tema|t|lab)[ _-]?(\d{1,2})\b/i.exec(s)?.[1];

export function search(chunks: Chunk[], query: string, k = 6): Chunk[] {
  const subjects = subjectsIn(query);
  const pool = subjects.length ? chunks.filter((c) => !c.subject || subjects.includes(c.subject)) : chunks;
  const terms = [...new Set(tokens(query))];
  const topic = topicOf(query);
  if (!pool.length || (!terms.length && !topic)) return [];
  const docs = pool.map((c) => tokens(`${c.doc} ${c.text}`));
  const avg = docs.reduce((s, d) => s + d.length, 0) / docs.length || 1;
  const idf = terms.map((t) => {
    const n = docs.filter((d) => d.includes(t)).length;
    return Math.log(1 + (docs.length - n + 0.5) / (n + 0.5));
  });
  return pool
    .map((c, i) => {
      let score = 0;
      terms.forEach((t, j) => {
        const f = docs[i].reduce((s, w) => s + (w === t ? 1 : 0), 0);
        if (f) score += (idf[j] * f * 2.2) / (f + 1.2 * (0.25 + (0.75 * docs[i].length) / avg));
      });
      if (topic && topicOf(c.doc) === topic) score += 3;
      return { c, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map((x) => x.c);
}
