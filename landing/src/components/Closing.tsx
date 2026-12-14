import { m } from 'framer-motion';
import { DEMO_APP_URL, DEMO_WEB_URL, MSG } from '../config';
import { reveal } from '../lib/motion';
import { wa } from '../lib/whatsapp';
import { Logo, WhatsAppButton, inner } from './ui';
import { t } from '../lib/lang';

export function FinalCta() {
  return (
    <section id="contacto" className="pb-20 lg:pb-28">
      <div className={inner}>
        <m.div {...reveal()} className="relative overflow-hidden rounded-3xl bg-forest px-6 py-16 text-center text-white sm:px-12 lg:py-24">
          <div aria-hidden className="pointer-events-none absolute -bottom-48 left-1/2 size-[34rem] -translate-x-1/2 rounded-full" style={{ background: 'radial-gradient(closest-side, rgb(52 211 153 / 0.16), transparent)' }} />
          <p className="relative mx-auto max-w-3xl font-display text-[clamp(1.75rem,3.8vw,2.75rem)] leading-[1.12] font-extrabold tracking-[-0.03em]">
            {t('Cuéntame qué necesitas por WhatsApp en 2 minutos y buscamos una solución.', 'Conta’m què necessites per WhatsApp en 2 minuts i busquem una solució.')}
          </p>
          <div className="relative mt-10">
            <WhatsAppButton text={MSG.general} variant="light" className="min-h-14 px-8 text-lg">{t('Hablar por WhatsApp', 'Parlar per WhatsApp')}</WhatsAppButton>
          </div>
        </m.div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    // pb extra en móvil: el botón flotante de WhatsApp nunca tapa los enlaces del pie
    <footer className="border-t border-line pt-10 pb-28 text-[15px] text-muted md:pb-10">
      <div className={`${inner} flex flex-wrap items-center justify-between gap-6`}>
        <div>
          <Logo />
          <p className="mt-1">{t('Apps de gestión y webs rápidas · Castellón', 'Apps de gestió i webs ràpides · Castelló')}</p>
        </div>
        <nav className="flex flex-wrap gap-x-6" aria-label={t('Enlaces', 'Enllaços')}>
          <a href={DEMO_APP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-ink">{t('Demo app de gestión', 'Demo app de gestió')}</a>
          <a href={DEMO_WEB_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-ink">{t('Demo web rápida', 'Demo web ràpida')}</a>
          <a href={wa(MSG.general)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-ink">WhatsApp</a>
        </nav>
        <p className="flex w-full flex-wrap items-center gap-x-5 text-sm">
          <span>© {new Date().getFullYear()} Trazapp</span>
          <a href="/aviso-legal" className="inline-flex min-h-11 items-center hover:text-ink">{t('Aviso legal', 'Avís legal')}</a>
          <a href="/privacidad" className="inline-flex min-h-11 items-center hover:text-ink">{t('Privacidad', 'Privacitat')}</a>
        </p>
      </div>
    </footer>
  );
}
