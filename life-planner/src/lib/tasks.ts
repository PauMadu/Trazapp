// Documento de tareas de la agenda: modelo, importación desde texto (Samsung Notes) y exportación a Markdown.

export type Group = 'hoy' | 'semana' | 'pendiente';
export type Task = { id: string; text: string; done: boolean; group: Group };

export const GROUPS: { id: Group; label: string }[] = [
  { id: 'hoy', label: 'Hoy' },
  { id: 'semana', label: 'Esta semana' },
  { id: 'pendiente', label: 'Pendiente / sin fecha' },
];

export const pendingCount = (tasks: Task[]) => tasks.filter((t) => !t.done).length;

const groupOf = (heading: string): Group | null => {
  const h = heading.toLowerCase();
  if (h.startsWith('hoy')) return 'hoy';
  if (h.includes('semana')) return 'semana';
  if (h.includes('pendiente') || h.includes('sin fecha')) return 'pendiente';
  return null;
};

// Viñetas, números y casillas habituales al copiar de Samsung Notes, Markdown o listas de texto
const PREFIX = /^(?:[-*•·▪◦‣–—]|\d+[.)](?=\s)|\[[ xX]?\]|[☐☑☒✓✔□■])\s*/;
const CHECKED = /^(?:\[[xX]\]|[☑☒✓✔])/;

/** Convierte líneas de texto en tareas. Los encabezados «## Hoy», «## Esta semana»… cambian de grupo y «## Notas» corta. */
export function parseTasks(text: string, fallback: Group, mkId: () => string): Task[] {
  const out: Task[] = [];
  let group = fallback;
  for (const raw of text.split(/\r?\n/)) {
    let line = raw.trim();
    if (!line) continue;
    const head = line.match(/^#{1,6}\s+(.+)$/);
    if (head) {
      if (head[1].toLowerCase().startsWith('notas')) break;
      group = groupOf(head[1]) ?? group;
      continue;
    }
    let done = false;
    for (let i = 0; i < 2; i++) {
      const m = line.match(PREFIX);
      if (!m) break;
      done ||= CHECKED.test(m[0]);
      line = line.slice(m[0].length);
    }
    if (line.trim()) out.push({ id: mkId(), text: line.trim(), done, group });
  }
  return out;
}

export function toMarkdown(tasks: Task[], notes: string): string {
  const parts = ['# Agenda'];
  for (const g of GROUPS) {
    const list = tasks.filter((t) => t.group === g.id);
    if (list.length) parts.push(`## ${g.label}\n${list.map((t) => `- [${t.done ? 'x' : ' '}] ${t.text}`).join('\n')}`);
  }
  if (notes.trim()) parts.push(`## Notas\n\n${notes.trim()}`);
  return parts.join('\n\n') + '\n';
}

/** Sube o baja una tarea dentro de su grupo (intercambia con la vecina del mismo grupo). */
export function moveTask(tasks: Task[], id: string, dir: -1 | 1): Task[] {
  const i = tasks.findIndex((t) => t.id === id);
  if (i < 0) return tasks;
  let j = i + dir;
  while (j >= 0 && j < tasks.length && tasks[j].group !== tasks[i].group) j += dir;
  if (j < 0 || j >= tasks.length) return tasks;
  const next = [...tasks];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}
