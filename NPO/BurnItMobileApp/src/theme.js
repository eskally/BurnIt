// BurnIt – skupna tema (ujema se s spletno aplikacijo)
export const C = {
  bg: '#0B0D12',
  bgElev: '#0F1218',
  surface: '#141820',
  surface2: '#1A1F29',
  surface3: '#222836',
  border: 'rgba(255,255,255,0.07)',
  borderStrong: 'rgba(255,255,255,0.13)',

  text: '#EEF1F6',
  text2: '#B4BCCB',
  muted: '#7D879A',

  brand: '#FF5A1F',
  brand2: '#FF9A3C',
  brandGrad: ['#FF4D1F', '#FF8A3D', '#FFB03A'],
  brandSoft: 'rgba(255,90,31,0.14)',

  distance: '#4C9BFF',
  calories: '#FF7A3D',
  steps: '#3DDC97',
  time: '#A78BFA',
  elev: '#F5C84C',

  success: '#3DDC97',
  danger: '#FF4D5E',
  warning: '#F5C84C',
};

export const R = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 };
export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

export const T = {
  hero: { fontSize: 34, fontWeight: '800', color: C.text, letterSpacing: -0.5 },
  h1: { fontSize: 28, fontWeight: '800', color: C.text, letterSpacing: -0.4 },
  h2: { fontSize: 20, fontWeight: '700', color: C.text, letterSpacing: -0.2 },
  h3: { fontSize: 16, fontWeight: '700', color: C.text },
  body: { fontSize: 15, color: C.text2 },
  small: { fontSize: 13, color: C.muted },
  tiny: { fontSize: 11, color: C.muted, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase' },
  num: { fontWeight: '800', color: C.text, fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
};

export const WORKOUT_TYPES = {
  run: { label: 'Tek', icon: 'run-fast', color: '#FF7A3D', met: 9.8 },
  walk: { label: 'Hoja', icon: 'walk', color: '#3DDC97', met: 3.8 },
  hike: { label: 'Pohod', icon: 'hiking', color: '#F5C84C', met: 6.0 },
  cycle: { label: 'Kolo', icon: 'bike', color: '#4C9BFF', met: 7.5 },
};
export const typeOf = (t) => WORKOUT_TYPES[t] || WORKOUT_TYPES.run;
