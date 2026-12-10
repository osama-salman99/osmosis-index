// Each logo on a 100-unit square, drawn in currentColor. Cut-outs use a mask (ids prefixed per app).
export const apps = {
  session: { name: 'Sessions', c: ['#FF6AB0', '#D81B6A'], glyph: p => `
    <mask id="${p}m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/>
      <circle cx="44" cy="38" r="15.5" fill="#000"/><circle cx="56" cy="62" r="15.5" fill="#000"/></mask>
    <path mask="url(#${p}m)" d="M22 38H78M22 62H78" stroke="currentColor" stroke-width="7.5" stroke-linecap="round" fill="none"/>
    <circle cx="44" cy="38" r="11.5"/><circle cx="56" cy="62" r="11.5"/>` },
  health: { name: 'Health', c: ['#4BE38A', '#109A47'], glyph: () => `
    <path d="M19 52H35L43 29L55 73L62 52H81" fill="none" stroke="currentColor" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/>` },
  mail: { name: 'Mail', c: ['#FFD23F', '#EE8E05'], glyph: () => `
    <rect x="23" y="26" width="54" height="11" rx="5.5"/><rect x="23" y="44.5" width="38" height="11" rx="5.5"/><rect x="23" y="63" width="22" height="11" rx="5.5"/>` },
  orders: { name: 'Orders', c: ['#FF9D4F', '#E4520B'], glyph: () => `
    <g fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
      <path d="M50 19L77 33.5V66.5L50 81L23 66.5V33.5Z"/><path d="M23 33.5L50 48L77 33.5M50 48V81"/>
      <path d="M36.5 26.2L63.5 40.7V55"/></g>` },
  home: { name: 'Home', c: ['#33D6C1', '#0B8A80'], glyph: () => `
    <g fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
      <rect x="24" y="24" width="52" height="52" rx="7"/><path d="M24 55H41M57 55H76M50 24V40"/></g>` },
  media: { name: 'Media', c: ['#8E90FF', '#4B3FE0'], glyph: p => `
    <rect x="19" y="27" width="62" height="46" rx="9" fill="none" stroke="currentColor" stroke-width="7"/>
    <path d="M28 66L42 49.5L51 59L58.5 51.5L72 66Z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="38" cy="40.5" r="5"/>` },
  transport: { name: 'Transport', c: ['#45C4FA', '#0566A8'], glyph: () => `
    <path fill-rule="evenodd" d="M36 20H64A12 12 0 0 1 76 32V64A8 8 0 0 1 68 72H32A8 8 0 0 1 24 64V32A12 12 0 0 1 36 20Z
      M35 29H65A4 4 0 0 1 69 33V45A4 4 0 0 1 65 49H35A4 4 0 0 1 31 45V33A4 4 0 0 1 35 29Z
      M33 60.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z M58 60.5a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0Z"/>
    <rect x="30" y="68" width="10" height="13" rx="4"/><rect x="60" y="68" width="10" height="13" rx="4"/>` },
  milestones: { name: 'Milestones', c: ['#C68BFF', '#8226DB'], glyph: () => `
    <rect x="26" y="19" width="8" height="63" rx="4"/>
    <path d="M34 22H73L64 35.5L73 49H34Z" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>` },
};
