// Every app's colour, written down once. The icons are drawn from it and each app's brand.css is
// written from it, so an app's page and its icon cannot drift apart: to recolour an app, change its
// line here, run `node final.mjs`, and copy final/<id>/ into the app as usual (brand.css included).
//
//   bright  the logo's lit glass, pale to full; the second one is the app's colour (--brand on its page)
//   deep    the tile's dark gradient, mid to very deep; the first is the logo on a light browser tab
//   tab     the logo on a dark browser tab
//   ink     the app's colour as text on its light page, dark enough to read (4.5:1 or better)
export const colours = {
  // Sessions: burnt orange (its pink sat on Sign-in and Deploy).
  session: { deep: ['#A95C20', '#512604'], bright: ['#D6A390', '#CB6620'], tab: '#D38B6B', ink: '#984B18' },
  // Health: ink darkened #1A8736 -> #187C32 so its text passes 4.5:1 on the light grey cards (was 4.1-4.3).
  health: { deep: ['#25A244', '#0B4A1C'], bright: ['#C4F5D0', '#34C759'], tab: '#5EDC7E', ink: '#187C32' },
  // Mail: muted green (its amber sat on Gold's yellow).
  mail: { deep: ['#84B08B', '#4E5D3C'], bright: ['#C8E6D6', '#99CDA3'], tab: '#B9E1C9', ink: '#43624C' },
  // Orders: apricot (moved off Home Control's coral).
  orders: { deep: ['#DA8942', '#7D3A0A'], bright: ['#FFE9CF', '#FC9E47'], tab: '#FED6A6', ink: '#9F5C19' },
  // Home: pastel blue.
  home: { deep: ['#6EA5CD', '#344B61'], bright: ['#FCFFFF', '#A5D8FD'], tab: '#EDF7FF', ink: '#497190' },
  // Media: pastel lilac.
  media: { deep: ['#AD99DD', '#473B68'], bright: ['#FFFFFF', '#D8C6FD'], tab: '#FFFEFF', ink: '#746295' },
  // Transport: clear sky blue.
  transport: { deep: ['#357DD3', '#163866'], bright: ['#FDFFFF', '#4996F5'], tab: '#98C4FD', ink: '#246EC2' },
  milestones: { deep: ['#8A857C', '#33302B'], bright: ['#ECE8E0', '#B5AFA4'], tab: '#C9C3B8', ink: '#6B655B' },
  // Cart: pastel olive.
  cart: { deep: ['#B0B774', '#4A5030'], bright: ['#FFFFFD', '#DBDE8F'], tab: '#FFFFFA', ink: '#6C6E38' },
  care: { deep: ['#86B52A', '#2E4A0C'], bright: ['#F0FFC2', '#A8E02A'], tab: '#C8F06A', ink: '#4C7A06' },
  auth: { deep: ['#D8384E', '#6E0F1E'], bright: ['#FFC2CA', '#FF3E55'], tab: '#FF8C9A', ink: '#C4223A' },
  // Gold: sunflower gold. The bars' paint in glyphs3.mjs follows it.
  gold: { deep: ['#92671B', '#2D1C04'], bright: ['#FFFFFA', '#F3C530'], tab: '#FCD83F', ink: '#855F13' },
  // Admin: rose.
  admin: { deep: ['#A8124F', '#3F0318'], bright: ['#F4F9FF', '#DD628E'], tab: '#DA7E9C', ink: '#8E0240' },
  // Deploy: deep purple #660066 as its tile and its ink; Home Control left this hue for coral.
  deploy: { deep: ['#A41FA4', '#660066'], bright: ['#F7C6F7', '#D24ED2'], tab: '#E89BE8', ink: '#660066' },
  // Home Control: coral (its magenta was too close to Deploy's purple).
  homecontrol: { deep: ['#D8584A', '#6A1E16'], bright: ['#FFD0C8', '#FF6F5E'], tab: '#FFA597', ink: '#B23A2C' },
  // Closet: the light wood of a wooden clothes hanger (#BD9C6F to #C6A476 measured from pictures of natural hangers).
  closet: { deep: ['#9C7A4C', '#3A2A14'], bright: ['#FFF3E0', '#C4A274'], tab: '#DDBE92', ink: '#765730' },
  // Stream: teal, the one hue no other app sits near.
  stream: { deep: ['#1E9E97', '#0A3F3E'], bright: ['#D9FFFA', '#3FD9CB'], tab: '#7FE9DD', ink: '#0F7A73' },
  // Cook: the blue of enamel cookware (between Transport's sky blue and Media's lilac).
  cook: { deep: ['#4A50C8', '#1A1C5C'], bright: ['#E4E6FF', '#7F88FF'], tab: '#A9AFFF', ink: '#434AC0' },
  // Ride: bright pink, the hue furthest from every other app's; no map has it, so the route stands out.
  ride: { deep: ['#C4379F', '#4A0E3A'], bright: ['#FFE6FA', '#FF88E4'], tab: '#FFB3EE', ink: '#A8268A' },
};

// The names the apps go by on the launcher and in each other's pages (--home-control, not --homecontrol).
const cssName = { homecontrol: 'home-control' };

/** final/<id>/brand.css: the app's colour for its own page (--brand, --brand-ink, and --brand-deep, the
 *  dark it is mixed into for solid fills) and, under its own
 *  name, for pages that show several apps (the launcher's --cart). */
export function brandCss(id) {
  const c = colours[id], name = cssName[id] || id, brand = c.bright[1];
  const label = name.replace(/(^|-)(\w)/g, (m, d, ch) => (d ? ' ' : '') + ch.toUpperCase());
  const deep = c.deep[c.deep.length - 1];
  return `/* ${label}'s colour, the same one its icons use. Made by tools/icons in osmosis-index from
   colours.mjs; change it there. */
:root { --brand: ${brand}; --brand-ink: ${brand}; --brand-deep: ${deep}; --${name}: ${brand}; --${name}-ink: ${brand}; }
@media (prefers-color-scheme: light) { :root { --brand-ink: ${c.ink}; --${name}-ink: ${c.ink}; } }
`;
}
