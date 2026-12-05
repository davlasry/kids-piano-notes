/** C2 Paper Jungle tokens. Keep in sync with global.css custom properties. */
export const color = {
  ground: '#F4EEDC',
  card: '#FFFDF6',
  green1: '#CFE8B8',
  green2: '#8CC77A',
  green3: '#4E9A5E',
  green4: '#2F6B45',
  greenText: '#3E7A4F',
  keybed: '#3E7A4F',
  keybedEdge: '#285638',
  ink: '#1F3B2A',
  cta: '#FF8A3D',
  ctaEdge: '#C25A16',
  star: '#FFC940',
  starEdge: '#C78A10',
  sand: '#BFAF86',
  bark: '#C79A6B',
} as const;

export const shadow = {
  button: '0 3px 0 rgba(31,59,42,.18)',
  card: '0 4px 0 rgba(31,59,42,.15), 0 12px 22px rgba(31,59,42,.10)',
  cta: '0 6px 0 #C25A16',
} as const;

export const font = {
  body: "'Nunito', 'Rubik', system-ui, sans-serif",
  music: "'Noto Music', serif",
} as const;

export const dur = {
  pressDown: 90,
  pressUp: 180,
  pop: 240,
  wobble: 420,
  hop: 520,
  starFly: 700,
  screen: 360,
  party: 1600,
} as const;

export const ease = {
  snappy: 'cubic-bezier(.2,.8,.3,1)',
  bouncy: 'cubic-bezier(.3,1.6,.5,1)',
  gentle: 'ease-in-out',
} as const;
