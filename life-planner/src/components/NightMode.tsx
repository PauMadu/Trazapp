// Modo noche: pantalla negra con la hora tenue. Se sale tocando la pantalla.
// Si sigue activo a las 8:30, suena la alarma hasta que se toca.
import { useEffect, useRef, useState } from 'react';
import { useNow } from '../lib/useNow';
import { dayKey } from '../lib/dates';

const WAKE_AT = { h: 8, m: 30 };

export function NightMode({ onExit }: { onExit: () => void }) {
  const now = useNow(15_000);
  const [ringing, setRinging] = useState(false);
  const ringDay = useRef('');
  const armed = useRef(false);
  const ctx = useRef<AudioContext | null>(null);
  const beep = useRef<number | undefined>(undefined);

  // Evita que el mismo toque que activó el modo noche lo cierre enseguida.
  useEffect(() => { const t = setTimeout(() => { armed.current = true; }, 800); return () => clearTimeout(t); }, []);

  useEffect(() => {
    if (now.getHours() === WAKE_AT.h && now.getMinutes() === WAKE_AT.m && ringDay.current !== dayKey(now)) {
      ringDay.current = dayKey(now);
      setRinging(true);
    }
  }, [now]);

  // Pitido de alarma: un tono corto cada segundo. Si el navegador no deja sonar, queda la pantalla.
  useEffect(() => {
    if (!ringing) return;
    ctx.current ??= new AudioContext();
    ctx.current.resume().catch(() => {});
    const tone = () => {
      const c = ctx.current; if (!c) return;
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = 880; g.gain.value = 0.3;
      o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.4);
    };
    tone();
    beep.current = window.setInterval(tone, 1000);
    return () => clearInterval(beep.current);
  }, [ringing]);

  useEffect(() => () => { ctx.current?.close().catch(() => {}); }, []);

  const exit = () => { if (armed.current) onExit(); };
  const time = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

  return (
    <div onPointerDown={exit} role="dialog" aria-label="Modo noche"
      className="fixed inset-0 z-[60] grid cursor-pointer place-items-center bg-black text-center select-none">
      {ringing ? (
        <div className="text-[#b9b2a6]">
          <p className="font-display text-[clamp(3rem,12vw,7rem)] leading-none">Hora de levantarse</p>
          <p className="mt-4 text-xl">Y de ponerse a estudiar. Toca la pantalla para parar.</p>
        </div>
      ) : (
        <p className="font-display text-[clamp(6rem,30vw,22rem)] leading-none tabular-nums text-[#4a463f]">{time}</p>
      )}
    </div>
  );
}
