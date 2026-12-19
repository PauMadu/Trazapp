export type ProjectStatus = 'curso' | 'pausa' | 'completado';
export type Milestone = { id: string; text: string; done: boolean };
export type Project = { id: string; name: string; status: ProjectStatus; deadline?: string; milestones: Milestone[] };

export const STATUSES: { id: ProjectStatus; label: string }[] = [
  { id: 'curso', label: 'En curso' },
  { id: 'pausa', label: 'Pausa' },
  { id: 'completado', label: 'Completado' },
];

/** Progreso 0–1: hitos hechos / total. Un proyecto completado cuenta como 100 % aunque no tenga hitos. */
export function progress(p: Project): number {
  if (p.status === 'completado') return 1;
  return p.milestones.length ? p.milestones.filter((m) => m.done).length / p.milestones.length : 0;
}
