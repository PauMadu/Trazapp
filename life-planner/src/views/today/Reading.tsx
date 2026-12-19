import { useState } from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import { addDays, dayKey, startOfWeek } from '../../lib/dates';
import { useSettings } from '../../lib/settings';
import { uid, usePersisted } from '../../lib/store';
import type { Book } from '../../data/sample';
import { Bar, CardTitle, Modal, textOn } from '../../components/ui';

const SPINE_COLORS = ['#2F3E46', '#8C3B3B', '#5F6B35', '#8F7A56', '#4F6470', '#5B3A29', '#111111', '#8C5E4A'];
// Solo el libro de ahora; el reto del año de Ajustes (2027) empieza vacío.
const defaultBooks: Book[] = [{ id: 'b1', title: 'Mi persona vitamina', color: '#8F7A56', finished: '2026-12-18' }];
const heat = (m: number) => (m === 0 ? 'var(--color-sunken)' : m < 15 ? '#EADFC8' : m < 30 ? '#D3BF98' : m < 45 ? '#B09A7A' : '#7A6648');

export function Reading() {
  const [settings] = useSettings();
  const [books, setBooks] = usePersisted<Book[]>('books', defaultBooks);
  const [log] = usePersisted<Record<string, number>>('reading-log', {});
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const now = new Date();
  const ry = settings.readingYear;
  const inYear = (b: Book) => b.finished.startsWith(String(ry));
  const year = books.filter(inYear);
  const dayOfYear = Math.ceil((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / 86_400_000);
  const diff = year.length - (settings.booksGoal * dayOfYear) / 365;
  const pace = now.getFullYear() < ry ? `El reto arranca el 1 de enero de ${ry}` : now.getFullYear() > ry ? 'Reto cerrado'
    : `${Math.abs(diff).toFixed(1).replace('.', ',')} ${diff >= 0 ? 'por delante' : 'por detrás'} del ritmo`;
  const sel = books.find((b) => b.id === selected);

  // Mapa de calor: 12 semanas (columnas) × 7 días (filas), terminando en la semana actual.
  const start = addDays(startOfWeek(now), -77);
  const weeks = Array.from({ length: 12 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  const total12 = weeks.flat().reduce((s, d) => s + (log[dayKey(d)] ?? 0), 0);

  return (
    <section className="card">
      <CardTitle icon={<BookOpen size={18} />} title={`Reto de lectura ${ry}`}
        extra={<button className="btn-ghost min-h-10 px-3 text-sm" onClick={() => setAdding(true)}><Plus size={16} aria-hidden /> Libro</button>} />

      <div className="mb-2 flex items-end justify-between gap-3">
        <p className="font-sans tracking-tight text-3xl font-semibold tabular-nums">
          {year.length}<span className="text-base font-semibold text-muted"> / {settings.booksGoal} libros</span>
        </p>
        <p className={`text-right text-sm font-semibold ${now.getFullYear() === ry && diff < 0 ? 'text-accent-ink' : 'text-muted'}`}>{pace}</p>
      </div>
      <Bar value={year.length / settings.booksGoal} color="var(--color-accent)" label="Progreso del reto de lectura" />

      {/* Estantería */}
      <div className="mt-5 flex min-h-36 items-end gap-1 overflow-x-auto border-b-8 border-accent px-2 pt-2">
        {books.map((b, i) => {
          const h = 104 + ((b.title.length * 7 + i * 13) % 36);
          return (
            <button key={b.id} onClick={() => setSelected(b.id === selected ? null : b.id)} title={`${b.title}${b.author ? ` · ${b.author}` : ''}${inYear(b) ? '' : ' · antes del reto'}`}
              className={`${inYear(b) ? '' : 'opacity-55'} animate-bloom flex w-9 shrink-0 items-center justify-center overflow-hidden rounded-t-md px-1 text-xs font-semibold transition-transform hover:-translate-y-1.5 ${b.id === selected ? '-translate-y-2.5' : ''}`}
              style={{ height: h, background: b.color, color: textOn(b.color), writingMode: 'vertical-rl', animationDelay: `${i * 60}ms` }}>
              <span className="truncate">{b.title}</span>
            </button>
          );
        })}
        {Array.from({ length: Math.max(0, settings.booksGoal - year.length) }, (_, i) => (
          <div key={i} aria-hidden className="h-24 w-9 shrink-0 rounded-t-md border-2 border-dashed border-line" />
        ))}
      </div>
      {sel && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-sunken px-3 py-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
            <b className="truncate">{sel.title}</b>{sel.author && <span>· {sel.author}</span>}
            <label className="flex items-center gap-1.5 text-muted">terminado el
              <input type="date" aria-label="Fecha en que lo terminaste" className="min-h-10 rounded-md border border-line bg-surface px-1.5 text-ink" value={sel.finished}
                onChange={(e) => e.target.value && setBooks(books.map((b) => (b.id === sel.id ? { ...b, finished: e.target.value } : b)))} />
            </label>
            {!inYear(sel) && <span className="chip">fuera del reto {ry}</span>}
          </div>
          <button className="icon-btn" aria-label={`Quitar ${sel.title}`} onClick={() => { setBooks(books.filter((b) => b.id !== sel.id)); setSelected(null); }}>
            <Trash2 size={18} />
          </button>
        </div>
      )}

      {/* Mapa de calor */}
      <div className="mt-5">
        <div className="mb-2 flex justify-between text-sm text-muted">
          <span>Últimas 12 semanas</span><span className="tabular-nums">{Math.round(total12 / 60)} h leídas</span>
        </div>
        <div className="grid w-fit grid-flow-col grid-rows-7 gap-1" style={{ gridTemplateColumns: 'repeat(12, 1.125rem)' }}>
          {weeks.flat().map((d) => {
            const m = log[dayKey(d)] ?? 0;
            const future = d > now;
            return <div key={dayKey(d)} title={`${d.toLocaleDateString('es-ES')}: ${m} min`}
              className={`aspect-square rounded-[3px] ${future ? 'opacity-0' : ''}`} style={{ background: heat(m) }} />;
          })}
        </div>
      </div>

      <AddBook open={adding} onClose={() => setAdding(false)} onAdd={(b) => setBooks([...books, b])} />
    </section>
  );
}

function AddBook({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (b: Book) => void }) {
  const [color, setColor] = useState(SPINE_COLORS[0]);
  return (
    <Modal open={open} onClose={onClose} title="Libro terminado">
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        onAdd({ id: uid(), title: String(f.get('title')).trim(), author: String(f.get('author')).trim() || undefined, finished: String(f.get('finished')), color });
        onClose();
      }}>
        <div><label className="label" htmlFor="bk-t">Título</label><input id="bk-t" name="title" required className="field" /></div>
        <div><label className="label" htmlFor="bk-a">Autor</label><input id="bk-a" name="author" className="field" /></div>
        <div><label className="label" htmlFor="bk-f">Terminado el</label><input id="bk-f" name="finished" type="date" required defaultValue={dayKey()} className="field" /></div>
        <fieldset>
          <legend className="label">Color del lomo</legend>
          <div className="flex flex-wrap gap-2">
            {SPINE_COLORS.map((c) => (
              <button type="button" key={c} onClick={() => setColor(c)} aria-label={`Color ${c}`} aria-pressed={c === color}
                className={`size-11 rounded-lg transition-transform ${c === color ? 'scale-110 ring-2 ring-ink ring-offset-2 ring-offset-surface' : ''}`} style={{ background: c }} />
            ))}
          </div>
        </fieldset>
        <button className="btn-primary w-full">Añadir a la estantería</button>
      </form>
    </Modal>
  );
}
