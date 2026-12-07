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
export const LOGO_SVG = `<svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-label="Kosmico"><circle cx="24" cy="24" r="20.5"/><path fill="currentColor" stroke="none" d="M20.36 39.83L19.83 38.17L19.39 36.44L19 34.59L18.67 32.63L18.4 30.45L18.22 28.33L18.11 26.18L18.07 24L18.11 21.82L18.22 19.67L18.4 17.55L18.67 15.37L19 13.41L19.39 11.56L19.83 9.83L20.36 8.17A16.24 16.24 0 0 0 14.27 10.99L13.57 12.41L12.93 13.93L12.38 15.5L11.93 17.14L11.58 18.81L11.32 20.52L11.17 22.26L11.11 24L11.17 25.74L11.32 27.48L11.58 29.19L11.93 30.86L12.38 32.5L12.93 34.07L13.57 35.59L14.27 37.01A16.24 16.24 0 0 0 20.36 39.83ZM32.79 10.34L23.89 18.38L22.04 20.15L19.43 22.87L17.18 25.64L16.25 26.91L16.25 32.22L25.97 23.93L26.59 24.1L37.26 14.61A16.24 16.24 0 0 0 32.79 10.34ZM37.56 32.94L27.46 21.47L22.68 25.82L32.79 37.66A16.24 16.24 0 0 0 37.56 32.94Z"/></svg>`;
