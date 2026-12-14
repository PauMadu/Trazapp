// =============================================================================
//  CONFIGURACIÓN EDITABLE DE LA LANDING · todo lo que cambia sin tocar diseño
// =============================================================================
import dfWeb from './assets/df-web.webp';
import dfAppPractica from './assets/df-app-practica.webp';
import dfAppAgenda from './assets/df-app-agenda.webp';
import { LANG, t } from './lib/lang';

// --- Enlaces ---------------------------------------------------------------------

/** URL pública de la landing (canonical). Si cambia, también en index.html, public/robots.txt y public/sitemap.xml. */
export const SITE_URL = 'https://trazapp-landing.web.app';

/** Demo #1 · App de gestión. Pega aquí la URL de Firebase Hosting (también alimenta el QR). */
export const DEMO_APP_URL = 'https://trazapp-103.web.app';

/** Demo #2 · Web rápida (Neumáticos Garbí). */
export const DEMO_WEB_URL = 'https://trazapp-taller.web.app';

/** Tu WhatsApp sin "+" ni espacios (p. ej. '34600111222'). Vacío: se abre el mensaje y se elige el chat. */
export const WHATSAPP_NUMBER = '34622261573';


// --- Titular de la web (aviso legal y privacidad · LSSI art. 10 y RGPD) -------------------

export const LEGAL = {
  titular: 'Pau Madueño Sánchez',
  nif: '26599174L',
  email: 'trazapp.cs@gmail.com',
  domicilio: '', // pendiente: la LSSI exige un domicilio; se muestra en cuanto se rellene
  ciudad: 'Castelló de la Plana',
  actualizado: '9 de diciembre de 2026',
};

// --- Tarifas reales (las únicas que existen) -----------------------------------------

export const PRICES = {
  app: { setup: 490, monthly: 59 }, // puesta en marcha + nube, copias de seguridad y soporte
  web: { setup: 250 }, // pago único, sin cuotas obligatorias
  domain: 12, // €/año, a nombre del cliente, a precio de coste
} as const;

// --- Mensajes de WhatsApp -------------------------------------------------------------

export const MSG = {
  general: LANG === 'va'
    ? 'Hola, he vist Trazapp i m’agradaria contar-te el que necessite.'
    : 'Hola, he visto Trazapp y me gustaría contarte lo que necesito.',
  app: t('Hola, he visto Trazapp. Me interesa una app de gestión a medida para mi negocio o proyecto.',
    'Hola, he vist Trazapp. M’interessa una app de gestió a mida per al meu negoci o projecte.'),
  web: t('Hola, he visto Trazapp. Me interesa una web rápida para mi negocio.',
    'Hola, he vist Trazapp. M’interessa una web ràpida per al meu negoci.'),
};

// --- Mini-calculadora de la Línea 2 ------------------------------------------------------
// Precios con las opciones por defecto de la demo real del taller.
// Fuente: demos/web-rapida-taller/src/pricing.ts → total(service.lines(defaultSelection(service))).

export const MINI_CALC = [
  { id: 'tyres', label: t('Neumáticos', 'Pneumàtics'), detail: t('4 neumáticos 16"–17" · calidad-precio · montaje y equilibrado', '4 pneumàtics 16"–17" · qualitat-preu · muntatge i equilibrat'), price: 382.8 },
  { id: 'oil', label: t('Aceite', 'Oli'), detail: t('Aceite y filtro · compacto o SUV · revisión de 25 puntos', 'Oli i filtre · compacte o SUV · revisió de 25 punts'), price: 89 },
  { id: 'brakes', label: t('Frenos', 'Frens'), detail: t('Pastillas delanteras + mano de obra', 'Pastilles davanteres + mà d’obra'), price: 79 },
] as const;

// --- Proyectos reales -------------------------------------------------------------------------

export interface RealProject {
  name: string;
  sector: string;
  kind: string;
  description: string;
  url: string;
  shots?: { desktop?: string; phones?: string[] };
}

/** Cada tarjeta aparece SOLO cuando tiene `url` y `description`. */
export const REAL_PROJECTS: RealProject[] = [
  {
    name: 'Desperta, Ferro!',
    sector: t('Asociación cultural', 'Associació cultural'),
    kind: t('Web corporativa', 'Web corporativa'),
    description: t(
      'Web trilingüe de una sección de tambores y bombos de Castelló: agenda, galería, tienda e inscripciones.',
      'Web trilingüe d’una secció de tambors i bombos de Castelló: agenda, galeria, botiga i inscripcions.'),
    url: 'https://despertaferro-cs.web.app/',
    shots: { desktop: dfWeb },
  },
  {
    name: "L'Escoleta DF!",
    sector: t('Escuela de música', 'Escola de música'),
    kind: t('App a medida', 'App a mida'),
    description: t(
      'App de la escuela de percusión: clases, práctica en casa con metrónomo, avisos, cuotas y recompensas para los peques.',
      'App de l’escola de percussió: classes, pràctica a casa amb metrònom, avisos, quotes i recompenses per als menuts.'),
    url: 'https://df-escoleta.web.app/',
    shots: { phones: [dfAppPractica, dfAppAgenda] },
  },
];

// --- Preguntas frecuentes ---------------------------------------------------------------------
// BORRADOR: respuestas basadas solo en lo que el producto hace hoy. Revísalas y ajústalas a tus
// condiciones comerciales reales antes de publicar.

export const FAQ = [
  {
    q: '¿Qué pasa si en el futuro quiero modificar la app o cancelar el servicio?',
    a: 'No hay permanencia. Puedes pedir cambios cuando lo necesites por WhatsApp; antes de tocar nada te decimos si entran en el soporte o si los presupuestamos aparte. Si cancelas, te llevas tus datos exportados (por ejemplo, el registro horario en CSV o PDF) y, si tienes dominio propio, sigue siendo tuyo porque está a tu nombre.',
  },
  {
    q: '¿De quién son los datos de mi negocio y mis clientes?',
    a: 'Tuyos. Las apps guardan la información en servidores de la Unión Europea (RGPD) y cada empresa solo puede ver sus propios datos, con permisos distintos para gerente y trabajadores. Puedes exportar el registro horario y otros listados en CSV o PDF cuando quieras.',
  },
  {
    q: '¿Cuánto tardáis realmente en entregar la web o la app?',
    a: 'Primero te enseñamos una propuesta funcional adaptada a tu caso, para que la pruebes. Una web rápida suele estar lista en días; una app de gestión depende de lo que necesites y te damos la fecha cerrada junto con el presupuesto.',
  },
  {
    q: '¿Necesito conocimientos técnicos o contratar servidores por mi cuenta?',
    a: `No. El alojamiento con HTTPS va incluido y nos encargamos de publicarlo todo; en las apps, la cuota mensual cubre la nube, las copias de seguridad y el soporte. Tú solo lo usas desde el móvil o el ordenador. El dominio propio es opcional (${PRICES.domain} €/año, a tu nombre).`,
  },
];

/** FAQ en valenciano (página /va). Mismo orden y contenido que FAQ. */
export const FAQ_VA: typeof FAQ = [
  {
    q: 'Què passa si en el futur vull modificar l’app o cancel·lar el servei?',
    a: 'No hi ha permanència. Pots demanar canvis quan ho necessites per WhatsApp; abans de tocar res et diem si entren en el suport o si els pressupostem a banda. Si cancel·les, t’emportes les teues dades exportades (per exemple, el registre horari en CSV o PDF) i, si tens domini propi, continua sent teu perquè està al teu nom.',
  },
  {
    q: 'De qui són les dades del meu negoci i dels meus clients?',
    a: 'Teues. Les apps guarden la informació en servidors de la Unió Europea (RGPD) i cada empresa només pot veure les seues dades, amb permisos diferents per a gerent i treballadors. Pots exportar el registre horari i altres llistats en CSV o PDF quan vulgues.',
  },
  {
    q: 'Quant tardeu realment a entregar la web o l’app?',
    a: 'Primer t’ensenyem una proposta funcional adaptada al teu cas, perquè la proves. Una web ràpida sol estar llesta en dies; una app de gestió depén del que necessites i et donem la data tancada juntament amb el pressupost.',
  },
  {
    q: 'Necessite coneixements tècnics o contractar servidors pel meu compte?',
    a: `No. L’allotjament amb HTTPS va inclòs i ens encarreguem de publicar-ho tot; en les apps, la quota mensual cobreix el núvol, les còpies de seguretat i el suport. Tu només l’uses des del mòbil o l’ordinador. El domini propi és opcional (${PRICES.domain} €/any, al teu nom).`,
  },
];
