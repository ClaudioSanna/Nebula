// Icone in linea (24×24, tratto 1.6): disegnate una per una per Kosmico, senza librerie.
const P = (d) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONS = {
  search: P('<circle cx="10.5" cy="10.5" r="6.2"/><path d="M15.2 15.2 20 20"/>'),
  gear: P('<circle cx="12" cy="12" r="3.1"/><path d="M12 3.2v2.4M12 18.4v2.4M3.2 12h2.4M18.4 12h2.4M5.8 5.8l1.7 1.7M16.5 16.5l1.7 1.7M5.8 18.2l1.7-1.7M16.5 7.5l1.7-1.7"/>'),
  play: P('<path d="M8 5.5v13l10-6.5z" fill="currentColor"/>'),
  pause: P('<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="2.4"/>'),
  now: P('<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3.2 2"/>'),
  close: P('<path d="M6 6l12 12M18 6 6 18"/>'),
  up: P('<path d="M6 14l6-6 6 6"/>'),
  down: P('<path d="M6 10l6 6 6-6"/>'),
  right: P('<path d="M9 6l6 6-6 6"/>'),
  left: P('<path d="M15 6l-6 6 6 6"/>'),
  tavola: P('<ellipse cx="12" cy="12" rx="9" ry="3.6"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><path d="M12 12 18.8 9.6"/>'),
  cube: P('<path d="M12 3.2 20 7.6v8.8L12 20.8 4 16.4V7.6z"/><path d="M4 7.6 12 12l8-4.4M12 12v8.8"/>'),
  ruler: P('<path d="M4 8h16v8H4z"/><path d="M8 8v3M12 8v4.5M16 8v3"/>'),
  layers: P('<path d="M12 4 3 9l9 5 9-5z"/><path d="M3 14l9 5 9-5"/>'),
  sound: P('<path d="M4 10v4h3.2L12 18V6L7.2 10z"/><path d="M15.5 9.3a4 4 0 0 1 0 5.4M18.2 6.8a7.6 7.6 0 0 1 0 10.4"/>'),
  soundOff: P('<path d="M4 10v4h3.2L12 18V6L7.2 10z"/><path d="M16 9.5l4.5 5M20.5 9.5l-4.5 5"/>'),
  camera: P('<path d="M4 8.2h3.4L9 5.8h6l1.6 2.4H20v10.6H4z"/><circle cx="12" cy="13.2" r="3.4"/>'),
  share: P('<circle cx="6.5" cy="12" r="2.3"/><circle cx="17.5" cy="6.5" r="2.3"/><circle cx="17.5" cy="17.5" r="2.3"/><path d="M8.6 10.9l6.8-3.3M8.6 13.1l6.8 3.3"/>'),
  info: P('<circle cx="12" cy="12" r="8.4"/><path d="M12 11v5.2M12 7.9v.2"/>'),
  expand: P('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  scale: P('<path d="M4 18 18 4M4 18h5M4 18v-5M18 4h-5M18 4v5"/>'),
  compass: P('<circle cx="12" cy="12" r="8.4"/><path d="M14.8 9.2 13 13l-3.8 1.8L11 11z"/>'),
  eye: P('<path d="M2.8 12S6 6.2 12 6.2 21.2 12 21.2 12 18 17.8 12 17.8 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.8"/>'),
  route: P('<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6.5a3.5 3.5 0 0 0 0-7h-5a3.5 3.5 0 0 1 0-7H16"/>'),
  clock: P('<circle cx="12" cy="12" r="8.4"/><path d="M12 7v5.4l-3 1.8"/>'),
  note: P('<path d="M9 17.5V6l9-2v11.5"/><circle cx="6.8" cy="17.8" r="2.4"/><circle cx="15.8" cy="15.8" r="2.4"/>'),
  chip: P('<circle cx="12" cy="12" r="1.4" fill="currentColor"/><path d="M5 12a7 7 0 0 1 7-7M19 12a7 7 0 0 1-7 7"/>'),
  download: P('<path d="M12 4v11M7.5 10.8 12 15.3l4.5-4.5M5 19.5h14"/>'),
  swap: P('<path d="M5 9h13l-3-3M19 15H6l3 3"/>'),
};
export const icon = (k) => ICONS[k] || '';
// logo provvisorio: una K dentro un cerchio (finché non arrivano i file di Affinity)
export const LOGO_SVG = `<svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-label="Kosmico"><circle cx="24" cy="24" r="20.5"/><path fill="currentColor" stroke="none" d="M20.13 37.77L19.33 36.38L18.65 34.9L18.05 33.28L17.55 31.54L17.16 29.7L16.87 27.79L16.71 25.83L16.66 24L16.71 22.17L16.87 20.21L17.16 18.3L17.55 16.46L18.05 14.72L18.65 13.1L19.33 11.62L20.13 10.23L17.59 10.23L16.17 11.73L14.89 13.46L13.81 15.38L13 17.3L12.36 19.47L11.99 21.56L11.84 23.69L11.92 25.83L12.29 28.24L12.95 30.56L13.88 32.76L14.44 33.79L15.13 34.9L16.26 36.38L17.59 37.77ZM34.14 10.23L14.13 21.79L16.68 26.21L37.86 13.98A17.1 17.1 0 0 0 34.14 10.23ZM37.86 34.02L16.68 21.79L14.13 26.21L34.14 37.77A17.1 17.1 0 0 0 37.86 34.02Z"/></svg>`;
