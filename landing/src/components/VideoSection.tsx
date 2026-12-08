import { useRef, useState } from 'react';
import { m, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Globe, LayoutDashboard, Lock, Play, Smartphone } from 'lucide-react';
import webTaller from '../assets/web-taller.webp';
import { VIDEO_URL } from '../config';
import { reveal } from '../lib/motion';
import { h2, inner } from './ui';

function videoEmbed(url: string): { kind: 'youtube' | 'file'; src: string } | null {
  if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0` };
  return { kind: 'file', src: url };
}

export function VideoSection() {
  const [playing, setPlaying] = useState(false);
  const reduce = useReducedMotion();
  const video = videoEmbed(VIDEO_URL);
  const frame = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: frame, offset: ['start end', 'center center'] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.96, 1]);

  return (
    <section id="video" className="relative overflow-hidden bg-forest py-20 text-white lg:py-28">
      <div aria-hidden className="pointer-events-none absolute -top-40 right-0 size-[36rem] rounded-full" style={{ background: 'radial-gradient(closest-side, rgb(52 211 153 / 0.10), transparent)' }} />
      <div className={`${inner} relative grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`}>
        <m.div {...reveal()} className="min-w-0">
          <p className="text-sm font-semibold text-mint">Vídeo · 60 segundos</p>
          <h2 className={`mt-3 ${h2}`}>Mira en 1 minuto cómo funcionan por dentro una web y una app creadas con Trazapp</h2>
          <ul className="mt-7 space-y-4 text-[16px] text-white/80">
            <li className="flex gap-3"><Globe className="mt-0.5 size-5 shrink-0 text-mint" aria-hidden /> <span><strong className="font-semibold text-white">Web:</strong> el cliente calcula su presupuesto y te escribe por WhatsApp con todo detallado.</span></li>
            <li className="flex gap-3"><Smartphone className="mt-0.5 size-5 shrink-0 text-mint" aria-hidden /> <span><strong className="font-semibold text-white">App:</strong> el trabajador ficha y apunta el material desde el móvil.</span></li>
            <li className="flex gap-3"><LayoutDashboard className="mt-0.5 size-5 shrink-0 text-mint" aria-hidden /> <span><strong className="font-semibold text-white">App:</strong> el gerente ve quién trabaja y exporta el registro horario.</span></li>
          </ul>
        </m.div>

        <m.figure ref={frame} style={{ scale: reduce ? 1 : scale }} className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-forest-2 shadow-[0_30px_80px_-30px_rgb(0_0_0/0.6)]">
          <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5">
            <span className="size-2.5 rounded-full bg-white/20" />
            <span className="size-2.5 rounded-full bg-white/20" />
            <span className="size-2.5 rounded-full bg-white/20" />
            <span className="ml-3 flex min-w-0 flex-1 items-center gap-1.5 truncate rounded-md bg-white/10 px-2 py-1 text-sm text-white/80">
              <Lock className="size-3.5 shrink-0 text-mint" aria-hidden /> trazapp.es/demo
            </span>
          </div>
          <div className="relative aspect-video bg-black">
            {playing && video ? (
              video.kind === 'youtube' ? (
                <iframe src={video.src} title="Demo de Trazapp en 60 segundos" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="absolute inset-0 size-full" />
              ) : (
                <video src={video.src} controls autoPlay playsInline className="absolute inset-0 size-full bg-black" />
              )
            ) : (
              <button
                type="button"
                onClick={() => setPlaying(true)}
                className="group absolute inset-0 size-full"
                aria-label={video ? 'Reproducir vídeo: Web rápida y app de gestión · 1 min' : 'Vídeo de la demo (próximamente)'}
              >
                <img src={webTaller} alt="" loading="lazy" className="absolute inset-0 size-full object-cover object-left-top opacity-50 transition-transform duration-700 group-hover:scale-[1.02]" />
                <span className="absolute inset-0 bg-gradient-to-t from-forest/80 via-forest/30 to-transparent" />
                <span className="absolute top-1/2 left-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center sm:size-24">
                  {!reduce && (
                    <m.span aria-hidden className="absolute inset-0 rounded-full bg-white/40" animate={{ scale: [1, 1.45], opacity: [0.55, 0] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }} />
                  )}
                  <span className="relative grid size-full place-items-center rounded-full bg-white text-forest shadow-xl transition-transform duration-200 group-hover:scale-105">
                    <Play className="ml-1 size-9 fill-current" aria-hidden />
                  </span>
                </span>
                <span className="absolute bottom-4 left-4 rounded-lg bg-forest/85 px-3 py-1.5 text-[15px] font-semibold text-white backdrop-blur-sm">
                  {playing && !video ? 'El vídeo llega muy pronto. Mientras, prueba la demo.' : 'Web rápida y app de gestión · 1 min'}
                </span>
              </button>
            )}
          </div>
        </m.figure>
      </div>
    </section>
  );
}
