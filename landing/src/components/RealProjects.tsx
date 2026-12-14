import { m } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { REAL_PROJECTS } from '../config';
import { EASE } from '../lib/motion';
import { SectionIntro, inner } from './ui';
import { t } from '../lib/lang';

export function RealProjects() {
  const projects = REAL_PROJECTS.filter((p) => p.url && p.description);
  if (!projects.length) return null;
  return (
    <section id="proyectos" className="py-20 lg:py-28">
      <div className={inner}>
        <SectionIntro
          eyebrow={t('Proyectos reales', 'Projectes reals')}
          title={t('Además de las demos, ya tenemos casos reales en funcionamiento', 'A més de les demos, ja tenim casos reals en funcionament')}
          text={t('Hechos en Castelló, con el mismo sistema que usaríamos contigo.', 'Fets a Castelló, amb el mateix sistema que faríem servir amb tu.')}
        />
        <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {projects.map((p, i) => (
            <m.a
              key={p.url}
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, ease: EASE, delay: i * 0.08 }}
              whileHover={{ y: -4 }}
              className="card group flex min-w-0 flex-col overflow-hidden rounded-2xl transition-shadow hover:shadow-[0_18px_40px_-20px_rgb(7_36_27/0.35)]"
            >
              {p.shots && (
                <span className="relative flex h-64 items-end justify-center gap-4 overflow-hidden border-b border-line bg-[#F0E6D2] px-6 pt-6 sm:h-72">
                  {p.shots.desktop && (
                    <img src={p.shots.desktop} alt={`${t('Captura de', 'Captura de')} ${p.name}`} width={1600} height={1000} loading="lazy" className="h-auto w-full self-start rounded-lg border border-black/10 transition-transform duration-700 group-hover:scale-[1.02]" />
                  )}
                  {p.shots.phones?.map((src, k) => (
                    <img
                      key={src}
                      src={src}
                      alt={k === 0 ? `${t('Capturas de', 'Captures de')} ${p.name}` : ''}
                      width={780}
                      height={1328}
                      loading="lazy"
                      className={`h-auto w-[38%] max-w-48 rounded-t-[1.6rem] border-x-[5px] border-t-[5px] border-ink transition-transform duration-700 ${k === 1 ? 'translate-y-6 group-hover:translate-y-3' : 'group-hover:-translate-y-1'}`}
                    />
                  ))}
                </span>
              )}
              <span className="flex flex-1 flex-col p-6 sm:p-8">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-brand-soft px-2 py-0.5 text-sm font-semibold text-primary">{p.sector}</span>
                  <span className="text-sm font-semibold text-accent-ink">{p.kind}</span>
                </span>
                <span className="mt-3 font-display text-2xl font-extrabold tracking-[-0.03em]">{p.name}</span>
                <span className="mt-2 flex-1 text-[16px] leading-relaxed text-muted">{p.description}</span>
                <span className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-primary">
                  {t('Visitar', 'Visitar')} {new URL(p.url).host}
                  <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-0.5" aria-hidden />
                </span>
              </span>
            </m.a>
          ))}
        </div>
      </div>
    </section>
  );
}
