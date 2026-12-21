import { useState } from 'react';
import { ArrowDown, ArrowUp, Check, ClipboardPaste, Copy, Download, Plus, Trash2 } from 'lucide-react';
import { uid, usePersisted } from '../../lib/store';
import { GROUPS, moveTask, parseTasks, pendingCount, toMarkdown, type Group, type Task } from '../../lib/tasks';
import { Segmented, SlideOver } from '../../components/ui';
import { studyActive } from '../../lib/study';
import { TodayBlocks } from '../study/TodayBlocks';

/** Hook compartido: el botón del calendario muestra el contador con los mismos datos que el panel. */
export const useTasks = () => usePersisted<Task[]>('tasks', []);

export const pendingText = (n: number) => (n ? `${n} ${n === 1 ? 'tarea pendiente' : 'tareas pendientes'}` : 'Todo al día');

/** Panel lateral: el mismo documento que la pestaña Agenda. */
export function TasksPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tasks] = useTasks();
  return (
    <SlideOver open={open} onClose={onClose} title="Agenda" subtitle={pendingText(pendingCount(tasks))}>
      {studyActive() && <TodayBlocks />}
      <AgendaDoc />
    </SlideOver>
  );
}

/** Documento de la agenda: tareas por bloques, notas libres e importar/exportar. */
export function AgendaDoc() {
  const [tasks, setTasks] = useTasks();
  const [notes, setNotes] = usePersisted('tasks-notes', '');
  const [tab, setTab] = useState<'tareas' | 'notas'>('tareas');
  const [focusId, setFocusId] = useState<string | null>(null);
  const patch = (id: string, p: Partial<Task>) => setTasks(tasks.map((t) => (t.id === id ? { ...t, ...p } : t)));

  return (
    <>
      <Segmented label="Vista" value={tab} onChange={setTab} options={[{ value: 'tareas', label: 'Tareas' }, { value: 'notas', label: 'Notas' }]} />

      {tab === 'tareas' ? (
        <div className="mt-8 space-y-10">
          {GROUPS.map((g) => (
            <GroupBlock key={g.id} group={g.id} label={g.label} tasks={tasks} focusId={focusId} setFocusId={setFocusId}
              patch={patch} setTasks={setTasks} />
          ))}
          {tasks.some((t) => t.done) && (
            <button className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline" onClick={() => setTasks(tasks.filter((t) => !t.done))}>
              Borrar las completadas
            </button>
          )}
        </div>
      ) : (
        <div className="mt-8">
          <label htmlFor="notas" className="sr-only">Notas libres</label>
          <textarea id="notas" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Escribe aquí lo que quieras recordar…"
            className="min-h-[45dvh] w-full resize-y rounded-lg border border-line bg-surface p-5 font-display text-2xl leading-9 text-ink placeholder:text-muted/60" />
          <p className="mt-2 text-sm text-muted">Se guarda solo mientras escribes.</p>
        </div>
      )}

      <Transfer tasks={tasks} notes={notes} onImport={(more) => { setTasks([...tasks, ...more]); setTab('tareas'); }} />
    </>
  );
}

function GroupBlock({ group, label, tasks, focusId, setFocusId, patch, setTasks }: {
  group: Group; label: string; tasks: Task[]; focusId: string | null; setFocusId: (id: string | null) => void;
  patch: (id: string, p: Partial<Task>) => void; setTasks: (t: Task[]) => void;
}) {
  const list = tasks.filter((t) => t.group === group);
  const [draft, setDraft] = useState('');
  return (
    <section aria-label={label}>
      <h3 className="flex items-baseline justify-between border-b border-line pb-2 text-3xl">
        {label}<span className="font-sans text-sm text-muted tabular-nums">{list.filter((t) => !t.done).length}</span>
      </h3>
      <ul>
        {list.map((t) => (
          <li key={t.id} className="border-b border-line">
            <div className="flex items-center gap-1">
              <button role="checkbox" aria-checked={t.done} aria-label={`Completar: ${t.text}`} onClick={() => patch(t.id, { done: !t.done })}
                className="grid size-11 shrink-0 place-items-center">
                <span className={`grid size-5 place-items-center rounded-sm border transition-all duration-200 ${t.done ? 'border-ink bg-ink text-canvas' : 'border-ink/40 hover:border-ink'}`}>
                  {t.done && <Check size={14} strokeWidth={2} />}
                </span>
              </button>
              <input aria-label="Texto de la tarea" value={t.text} onChange={(e) => patch(t.id, { text: e.target.value })}
                onFocus={() => setFocusId(t.id)}
                onBlur={() => !t.text.trim() && setTasks(tasks.filter((x) => x.id !== t.id))}
                className={`min-h-11 min-w-0 flex-1 bg-transparent text-base transition-colors ${t.done ? 'text-muted line-through' : ''}`} />
            </div>
            {focusId === t.id && (
              <div className="animate-view-in flex flex-wrap items-center gap-1 pb-3 pl-12">
                <button className="icon-btn" aria-label="Subir" onClick={() => setTasks(moveTask(tasks, t.id, -1))}><ArrowUp size={18} /></button>
                <button className="icon-btn" aria-label="Bajar" onClick={() => setTasks(moveTask(tasks, t.id, 1))}><ArrowDown size={18} /></button>
                <select aria-label="Mover a" className="field !min-h-10 !w-auto text-sm" value={t.group} onChange={(e) => patch(t.id, { group: e.target.value as Group })}>
                  {GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
                </select>
                <button className="icon-btn text-down" aria-label="Borrar tarea" onClick={() => { setTasks(tasks.filter((x) => x.id !== t.id)); setFocusId(null); }}><Trash2 size={18} /></button>
                <button className="btn-ghost min-h-10 px-3 text-sm" onClick={() => setFocusId(null)}>Listo</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <form className="flex items-center gap-1" onSubmit={(e) => {
        e.preventDefault();
        if (!draft.trim()) return;
        setTasks([...tasks, { id: uid(), text: draft.trim(), done: false, group }]);
        setDraft('');
      }}>
        <span className="grid size-11 shrink-0 place-items-center text-muted"><Plus size={18} aria-hidden /></span>
        <input aria-label={`Añadir tarea a ${label}`} placeholder="Añadir tarea" value={draft} onChange={(e) => setDraft(e.target.value)}
          className="min-h-11 min-w-0 flex-1 bg-transparent placeholder:text-muted/70" />
      </form>
    </section>
  );
}

/** Importar (pegar desde Samsung Notes) y exportar (copiar o descargar) la agenda. */
function Transfer({ tasks, notes, onImport }: { tasks: Task[]; notes: string; onImport: (t: Task[]) => void }) {
  const [text, setText] = useState('');
  const [group, setGroup] = useState<Group>('pendiente');
  const [msg, setMsg] = useState('');
  const md = () => toMarkdown(tasks, notes);
  const download = (ext: 'md' | 'txt') => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([md()], { type: 'text/plain;charset=utf-8' }));
    a.download = `agenda.${ext}`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <details className="mt-12 border-t border-line pt-4">
      <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-medium text-muted hover:text-ink">Importar / exportar</summary>
      <div className="space-y-8 pt-3">
        <div>
          <label htmlFor="imp" className="label">Pega una lista desde Samsung Notes: cada línea será una tarea</label>
          <textarea id="imp" rows={5} className="field py-3" placeholder={'• Comprar pan\n☐ Llamar al banco'} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <select aria-label="Grupo de destino" className="field !w-auto" value={group} onChange={(e) => setGroup(e.target.value as Group)}>
              {GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
            </select>
            <button className="btn-primary" disabled={!text.trim()} onClick={() => {
              const more = parseTasks(text, group, uid);
              onImport(more);
              setText('');
              setMsg(`${more.length} ${more.length === 1 ? 'tarea añadida' : 'tareas añadidas'}.`);
            }}><ClipboardPaste size={18} aria-hidden /> Convertir en tareas</button>
          </div>
        </div>
        <div>
          <p className="label">Llévala de vuelta a Samsung Notes</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost" onClick={() => navigator.clipboard.writeText(md()).then(() => setMsg('Copiado al portapapeles.'), () => setMsg('No se pudo copiar; usa la descarga.'))}><Copy size={18} aria-hidden /> Copiar</button>
            <button className="btn-ghost" onClick={() => download('md')}><Download size={18} aria-hidden /> .md</button>
            <button className="btn-ghost" onClick={() => download('txt')}><Download size={18} aria-hidden /> .txt</button>
          </div>
        </div>
        {msg && <p role="status" className="text-sm font-medium text-accent-ink">{msg}</p>}
      </div>
    </details>
  );
}
