// =============================================================================
//  DATOS DEL NEGOCIO · lo único que se cambia para cada cliente
// -----------------------------------------------------------------------------
//  Negocio FICTICIO para la demo comercial de Trazapp. Teléfono, reseñas y
//  valoración son de ejemplo.
// =============================================================================

export const BUSINESS = {
  name: 'Neumáticos Garbí',
  kind: 'Taller y neumáticos',
  city: 'Castelló de la Plana',
  address: "Ctra. d'Alcora, km 2 · nave 14",
  postalCity: '12006 Castelló de la Plana',
  /** Búsqueda para el botón «Cómo llegar» (Google Maps). */
  mapsQuery: 'Castelló de la Plana',
  phoneDisplay: '964 000 000',
  phoneTel: '+34964000000',
  /**
   * WhatsApp del negocio en formato internacional sin "+" (p. ej. 34600111222).
   * Vacío = WhatsApp abre el mensaje ya escrito y el usuario elige el chat
   * (útil en la demo: funciona sin número real).
   */
  whatsapp: '',
  email: 'hola@neumaticosgarbi.example',
  rating: { value: 4.8, count: 213 },
  serviceArea: 'Castelló, Benicàssim, Almassora y Vila-real',
} as const;

/** Horario semanal. Índice 0 = domingo. Cada tramo en "HH:MM". */
export const HOURS: { day: string; slots: [string, string][] }[] = [
  { day: 'Domingo', slots: [] },
  { day: 'Lunes', slots: [['08:00', '13:30'], ['15:30', '19:30']] },
  { day: 'Martes', slots: [['08:00', '13:30'], ['15:30', '19:30']] },
  { day: 'Miércoles', slots: [['08:00', '13:30'], ['15:30', '19:30']] },
  { day: 'Jueves', slots: [['08:00', '13:30'], ['15:30', '19:30']] },
  { day: 'Viernes', slots: [['08:00', '13:30'], ['15:30', '19:00']] },
  { day: 'Sábado', slots: [['09:00', '13:00']] },
];

export const TIMEZONE = 'Europe/Madrid';

/** Barra de demo superior (se quita al entregar la web al cliente). */
export const TRAZAPP = {
  show: true,
  url: 'https://trazapp.es',
  price: 'Desde 250 € pago único',
};
