// The one picture in the app: a Boudhanath-style stupa inside a mala of 108 beads.
// Pure and deterministic: same input, same SVG string.

const CX = 195;           // axis of the stupa and centre of the ring
const CY = 217;
const R = 166;            // ring radius
const N = 108;
const BASE = 308;         // foot of the plinth
const HORIZON = 296;

const f = (n) => String(Math.round(n * 100) / 100);
const p = (x, y) => `${f(x)},${f(y)}`;

// Flat colours for each stage of the light. Stages change at 36, 90 and 108 beads.
const LIGHT = {
  night: {
    sky: ['#111A33', '#1B2745', '#34487A'], hillFar: '#2B3C68', hillNear: '#223056', ground: '#7485AE',
    lime: '#D3DCEC', shade: '#B4C1DB', edge: '#8E9EC0', harmika: '#E4E3E2', stone: '#8E9AB5', stoneDark: '#66738F',
    stars: 14, unlit: '#7F90B8',
  },
  first: {
    sky: ['#1B2A54', '#41578F', '#E3AD98'], hillFar: '#6A6F9C', hillNear: '#414F7F', ground: '#94A0C0',
    lime: '#E3E7F0', shade: '#C5CDE0', edge: '#98A5C4', harmika: '#F0EAE0', stone: '#959FB8', stoneDark: '#6B7793',
    stars: 5, unlit: '#A9B6D6',
  },
  sunrise: {
    sky: ['#34508F', '#8A93BF', '#FBD3A0'], hillFar: '#8C97BF', hillNear: '#5F739F', ground: '#B0BDD5',
    lime: '#F4F4F5', shade: '#D5DBE8', edge: '#A3B0CC', harmika: '#FBF3E2', stone: '#959FB8', stoneDark: '#6B7793',
    stars: 0, unlit: '#D5DFF0', sun: '#F9C566', sunY: 196, sunR: 56,
  },
  morning: {
    sky: ['#3F86CF', '#86B9E8', '#E4F0FA'], hillFar: '#9DBAD8', hillNear: '#7399BC', ground: '#C6D6E6',
    lime: '#FFFFFF', shade: '#DEE6F0', edge: '#A9B8CF', harmika: '#FFF6E0', stone: '#959FB8', stoneDark: '#6B7793',
    stars: 0, unlit: '#E8F0F8', sun: '#FFF0BF', sunY: 156, sunR: 66,
  },
};

const GOLD = { fill: '#E8A126', dark: '#A9680F' };
const FLAGS = ['#2F6DB5', '#FFFFFF', '#C8413B', '#3B8A57', '#F0C33C'];
const INK = '#1B2745';

function stars(count) {
  const at = [[28, 74, 1.1], [352, 58, 1.3], [180, 22, 1], [370, 128, .9], [58, 30, 1.3], [306, 24, 1],
    [146, 84, .9], [298, 162, 1.2], [84, 178, 1], [118, 128, 1.2], [14, 140, .9], [232, 76, 1.1], [262, 112, 1], [250, 158, .8]];
  return at.slice(0, count).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
}

// Half width of the dome at height t (0 at its foot, 1 at the crown): full at the foot, flat on top.
const DOME = { w: 90, h: 58, foot: 262 };
const domeHalf = (t) => DOME.w * Math.pow(1 - Math.pow(t, 2.15), 1 / 2.15);

function domePath() {
  const right = [];
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI / 2;
    const t = Math.pow(Math.sin(a), 2 / 2.15);
    right.push([domeHalf(t), DOME.foot - DOME.h * t]);
  }
  const left = right.slice(0, -1).reverse().map(([x, y]) => [-x, y]);
  return 'M' + [...right, ...left].map(([x, y]) => p(CX + x, y)).join('L') + 'Z';
}

// Saffron water thrown in arcs, wrapped round the dome so petals narrow towards its sides.
function petals(lime) {
  const step = Math.PI / 8;               // sixteen petals round the dome, half of them in view
  const petal = (centre, half, low, high) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      // One side of a lotus petal as a Bezier: upright at the foot, pointed at the tip.
      const q = 1 - Math.abs(i - 12) / 12;
      const u = Math.sign(i - 12) * ((1 - q) ** 3 + 3 * q * (1 - q) ** 2 * 1.02 + 3 * q * q * (1 - q) * .42);
      const rise = 3 * q * (1 - q) ** 2 * .42 + 3 * q * q * (1 - q) * .72 + q ** 3;
      const th = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, centre + u * half));
      const t = low + (high - low) * rise;
      pts.push(p(CX + domeHalf(t) * Math.sin(th), DOME.foot - DOME.h * t));
    }
    return 'M' + pts.join('L');
  };
  let back = '';
  let front = '';
  let inner = '';
  for (let k = -4; k <= 4; k++) {
    if (k < 4) back += petal((k + .5) * step, step * .5, .3, .84);
    front += petal(k * step, step * .5, .07, .66);
    inner += petal(k * step, step * .27, .07, .43);
  }
  return `<g fill="${lime}" stroke="#E8A126" stroke-width="1.7" stroke-linejoin="round"><path d="${back}" stroke-width="1.2"/><path d="${front}"/></g>`
    + `<path d="${inner}" fill="#E8A126"/>`;
}

function plinth(c) {
  let s = '';
  const tiers = [[124, 14], [110, 13], [97, 12]];
  let y = BASE;
  for (const [hw, h] of tiers) {
    s += `<rect x="${CX - hw}" y="${y - h}" width="${2 * hw}" height="${h}" fill="${c.shade}"/>`
      + `<rect x="${CX - hw - 1.5}" y="${y - h}" width="${2 * hw + 3}" height="3.6" fill="${c.lime}"/>`;
    y -= h;
  }
  // The low drum under the dome, with its ring of small niches.
  s += `<rect x="${CX - 92}" y="${DOME.foot - 1}" width="184" height="${y - DOME.foot + 1}" fill="${c.lime}"/>`;
  for (let k = -8; k <= 8; k++) {
    const x = CX + 90 * Math.sin((k * Math.PI) / 18.5);
    const w = 3.4 * Math.cos((k * Math.PI) / 18.5) + .5;
    s += `<rect x="${f(x - w / 2)}" y="${DOME.foot + 1.4}" width="${f(w)}" height="4" rx=".6" fill="${c.edge}"/>`;
  }
  return s;
}

const EYE = 'M4,1.9C6.8,.5 9.2,-.3 12.6,0C16,.3 18.6,.1 21.6,.5C19,3.6 16,5 12.6,4.9C9.4,4.8 6.6,3.6 4,1.9Z';

function harmika(c, spire) {
  // Half closed: the lid covers the top of the iris, and the brow is a high, level arch.
  const eye = `<path d="${EYE}" fill="#FFFFFF"/>`
    + `<g clip-path="url(#kora-eye)"><circle cx="12.6" cy=".9" r="3.2" fill="#2F6DB5"/><circle cx="12.6" cy=".9" r="1.4" fill="${INK}"/></g>`
    + `<path d="M4,1.9C6.6,3.6 9.4,4.8 12.6,4.9C16,5 19,3.6 21.6,.5" fill="none" stroke="${INK}" stroke-width=".55"/>`
    + `<path d="M3.4,2.2C6.6,-.3 9.2,-1.3 12.6,-1C16,-.7 18.8,-.8 22.4,.3C18.6,.7 16,.6 12.6,.3C9.2,.1 6.8,.8 3.4,2.2Z" fill="${INK}"/>`
    + `<path d="M6,-1.7C9.2,-3.7 16,-3.8 19.8,-2" fill="none" stroke="${INK}" stroke-width=".5" stroke-linecap="round"/>`
    + `<path d="M3.8,-5.8C8,-9.7 17,-9.9 22,-5.6C16.8,-8.3 8.8,-8.2 3.8,-5.8Z" fill="${INK}"/>`;
  return `<g transform="translate(${CX} 185.5) scale(1.12)">`
    + `<rect x="-25" y="-14" width="50" height="30" fill="${c.harmika}"/>`
    + `<rect x="-27.5" y="13.6" width="55" height="3.6" fill="${c.lime}"/><rect x="-27.5" y="16.4" width="55" height=".9" fill="${c.edge}"/>`
    + `<rect x="-26.5" y="-15" width="53" height="2.4" fill="${spire.dark}"/>`
    + `<rect x="-29" y="-18.4" width="58" height="3.8" fill="${spire.fill}"/>`
    + `${eye}<g transform="scale(-1 1)">${eye}</g>`
    + `<circle cx="0" cy="-6.6" r="1" fill="${INK}"/>`
    + `<path d="M.4,5.6A1.2,1.2 0 1 1 1.3,4.3C1.5,6.8 -1.3,7.4 -.9,9.4C-.7,10.4 0,11 .9,11.5" fill="none" stroke="${INK}" stroke-width=".9" stroke-linecap="round"/>`
    + '</g>';
}

function spireSvg(s) {
  const bottom = 165;
  const top = 114;
  const h = (bottom - top) / 13;
  let out = '';
  for (let i = 0; i < 13; i++) {
    const hw = 20 - i * 1.18;
    const y = bottom - (i + 1) * h;
    out += `<rect x="${f(CX - hw)}" y="${f(y)}" width="${f(2 * hw)}" height="${f(h + .1)}" fill="${s.fill}"/>`
      + `<rect x="${f(CX - hw + .9)}" y="${f(y + h - 1.15)}" width="${f(2 * hw - 1.8)}" height="1.15" fill="${s.dark}"/>`;
  }
  // Parasol with a short skirt, then the pinnacle.
  return out
    + `<rect x="${CX - 3.4}" y="107" width="6.8" height="7.2" fill="${s.dark}"/>`
    + `<path d="M${CX - 12.5},108.6L${CX - 11},101.4H${CX + 11}L${CX + 12.5},108.6Q${CX + 9.4},106.8 ${CX + 6.25},108.6Q${CX + 3.1},106.8 ${CX},108.6Q${CX - 3.1},106.8 ${CX - 6.25},108.6Q${CX - 9.4},106.8 ${CX - 12.5},108.6Z" fill="${s.dark}"/>`
    + `<path d="M${CX - 13},102.4C${CX - 9},97.6 ${CX - 4},96.4 ${CX},96.2C${CX + 4},96.4 ${CX + 9},97.6 ${CX + 13},102.4Z" fill="${s.fill}"/>`
    + `<path d="M${CX},75C${CX + .6},80 ${CX + 1.4},82.4 ${CX + 3.6},85C${CX + 5.4},87.4 ${CX + 4.4},90 ${CX + 2},91.2C${CX + 2.2},93.6 ${CX + 3.4},95.2 ${CX + 5},96.8H${CX - 5}C${CX - 3.4},95.2 ${CX - 2.2},93.6 ${CX - 2},91.2C${CX - 4.4},90 ${CX - 5.4},87.4 ${CX - 3.6},85C${CX - 1.4},82.4 ${CX - .6},80 ${CX},75Z" fill="${s.fill}"/>`;
}

// One string of flags from the pinnacle, sagging under its own weight. side is -1 or 1.
function flagString(side, dx, endY, sag, lead) {
  const flagW = 7.2;
  const flagH = 9.2;
  const x0 = CX + side * 1.5;
  const y0 = 89;
  const x1 = CX + side * dx;
  const at = (t) => [x0 + (x1 - x0) * t, y0 + (endY - y0) * t + 4 * sag * t * (1 - t)];
  const table = [[0, 0]];
  let len = 0;
  let prev = at(0);
  for (let i = 1; i <= 200; i++) {
    const q = at(i / 200);
    len += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
    table.push([len, i / 200]);
    prev = q;
  }
  const atLen = (l) => at((table.find((e) => e[0] >= l) || table[200])[1]);
  const pitch = flagW + 1.5;
  const count = Math.floor((len - lead - 7) / pitch / 5) * 5;       // whole sets of five
  const start = lead + (len - lead - 7 - count * pitch) / 2;
  const byColour = FLAGS.map(() => '');
  for (let i = 0; i < count; i++) {
    const a = atLen(start + i * pitch);
    const b = atLen(start + i * pitch + flagW);
    const sway = side * -.16 * flagH + Math.sin(i * 1.7) * .5;
    byColour[i % 5] += `M${p(...a)}L${p(...b)}L${p(b[0] + sway, b[1] + flagH)}L${p(a[0] + sway, a[1] + flagH)}Z`;
  }
  const c = [(x0 + x1) / 2, (y0 + endY) / 2 + 2 * sag];
  return byColour.map((d, i) => `<path d="${d}" fill="${FLAGS[i]}"/>`).join('')
    + `<path d="M${p(x0, y0)}Q${p(...c)} ${p(x1, endY)}" fill="none" stroke="#F5F7FA" stroke-width=".8"/>`;
}

function lamp(x) {
  const y = 353;
  return `<g transform="translate(${x} ${y})">`
    + '<circle cx="0" cy="-25" r="16.5" fill="#FFC861" opacity=".22"/><circle cx="0" cy="-25" r="10" fill="#FFD98A" opacity=".45"/>'
    + '<path d="M0,-37C1.2,-32 5,-29.6 5,-25A5,5 0 0 1 -5,-25C-5,-29.6 -1.2,-32 0,-37Z" fill="#E8A126"/>'
    + '<path d="M0,-30.4C.8,-28 2.5,-26.6 2.5,-24A2.5,2.5 0 0 1 -2.5,-24C-2.5,-26.6 -.8,-28 0,-30.4Z" fill="#FFF3CF"/>'
    + '<path d="M-10,-19.6H10C9.4,-12.4 5.6,-9.6 1.9,-8.6V-4.4C2.4,-2.4 6,-2 7,0H-7C-6,-2 -2.4,-2.4 -1.9,-4.4V-8.6C-5.6,-9.6 -9.4,-12.4 -10,-19.6Z" fill="#9C6416"/>'
    + '<rect x="-10.8" y="-20.8" width="21.6" height="2.5" rx="1.25" fill="#C98A25"/></g>';
}

function birds(colour) {
  const at = [[103, 132, 1.1, -8], [119, 116, .85, -4], [84, 149, .8, -12], [270, 122, .95, 8], [290, 139, .72, 12]];
  return `<g fill="${colour}">` + at.map(([x, y, s, r]) =>
    `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M-10,-3.4C-6.4,-5.4 -2.6,-3.8 0,0C2.6,-3.8 6.4,-5.4 10,-3.4C6.6,-3.4 3.4,-1 0,2.6C-3.4,-1 -6.6,-3.4 -10,-3.4Z"/>`).join('') + '</g>';
}

function beadRing(beads, justLit, c) {
  let quiet = '';
  let quietLow = '';
  let lit = '';
  let newest = '';
  let halo = '';
  const cls = (name) => (justLit ? ` class="${name}"` : '');
  for (let n = 1; n <= N; n++) {
    const a = ((n - 1) / N) * 2 * Math.PI;           // bottom, left, top, right: clockwise on screen
    const x = f(CX - R * Math.sin(a));
    const y = CY + R * Math.cos(a);
    const r = n % 27 === 0 ? 4.5 : 3.3;
    if (n > beads) {
      const dot = `<circle cx="${x}" cy="${f(y)}" r="${n % 27 === 0 ? 3.8 : 2.6}"/>`;
      if (y > HORIZON) quietLow += dot; else quiet += dot;
    } else if (n === beads) {
      halo = `<g opacity=".5"><circle${cls('bead-halo')} cx="${x}" cy="${f(y)}" r="9.5" fill="#FFD98A"/></g>`;
      newest = `<circle${cls('bead-new')} cx="${x}" cy="${f(y)}" r="6" fill="#E8A126" stroke="#8F560A" stroke-width=".9"/>`;
    } else lit += `<circle cx="${x}" cy="${f(y)}" r="${r}"/>`;
  }
  return `<g fill="${c.unlit}">${quiet}</g><g fill="#1B2745" fill-opacity=".4">${quietLow}</g>`
    + halo + `<g fill="#E8A126" stroke="#8F560A" stroke-width=".7">${lit}</g>`
    + newest;
}

export function sceneSvg({ beads = 0, round = 1, justLit = false } = {}) {
  const b = Math.max(0, Math.min(N, Math.floor(Number(beads) || 0)));
  const c = b >= 108 ? LIGHT.morning : b >= 90 ? LIGHT.sunrise : b >= 36 ? LIGHT.first : LIGHT.night;
  const spire = b >= 54 ? GOLD : { fill: c.stone, dark: c.stoneDark };
  const label = `Stupa with ${b} of ${N} beads lit${round > 1 ? `, round ${Math.floor(round)}` : ''}`;
  const dome = domePath();

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 400" width="100%" role="img" aria-label="${label}" style="display:block">`
    + '<defs>'
    + `<linearGradient id="kora-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.sky[0]}"/><stop offset=".5" stop-color="${c.sky[1]}"/><stop offset="1" stop-color="${c.sky[2]}"/></linearGradient>`
    + `<linearGradient id="kora-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.ground}"/><stop offset=".8" stop-color="#F5F7FA"/></linearGradient>`
    + `<clipPath id="kora-dome"><path d="${dome}"/></clipPath><clipPath id="kora-eye"><path d="${EYE}"/></clipPath>`
    + '</defs>'
    + (justLit ? '<style>.bead-new,.bead-halo{transform-box:fill-box;transform-origin:center;animation:kora-light .8s cubic-bezier(.2,.8,.3,1) both}@keyframes kora-light{0%{transform:scale(.2);opacity:0}55%{transform:scale(1.7);opacity:1}100%{transform:scale(1);opacity:1}}@media (prefers-reduced-motion:reduce){.bead-new,.bead-halo{animation:none}}</style>' : '')
    + `<rect width="390" height="${HORIZON + 4}" fill="url(#kora-sky)"/>`
    + (c.stars ? `<g fill="#F5F7FA" opacity=".85">${stars(c.stars)}</g>` : '')
    + (c.sun ? `<circle cx="${CX}" cy="${c.sunY}" r="${c.sunR}" fill="${c.sun}"/>` : '')
    + `<path d="M0,268C26,258 44,262 66,254C92,245 112,256 140,252C176,247 210,258 246,250C276,243 300,252 326,247C350,243 370,254 390,250V300H0Z" fill="${c.hillFar}"/>`
    + `<path d="M0,280C30,272 58,284 92,279C150,271 240,282 296,277C332,273 358,283 390,272V300H0Z" fill="${c.hillNear}"/>`
    + `<rect y="${HORIZON}" width="390" height="${400 - HORIZON}" fill="url(#kora-ground)"/>`
    + (b >= 72 ? birds(b >= 90 ? '#24365F' : '#E9EDF5') : '')
    + plinth(c)
    + `<g clip-path="url(#kora-dome)"><path d="${dome}" fill="${c.lime}"/>${b >= 21 ? petals(c.lime) : ''}<path d="M${CX + 24},${DOME.foot - DOME.h}C${CX + 62},214 ${CX + 77},236 ${CX + 83},${DOME.foot}H${CX + 96}V200Z" fill="#1B2745" opacity=".09"/></g>`
    + spireSvg(spire)
    + harmika(c, spire)
    + (b >= 14 ? flagString(-1, 161, 212, 24, 13) + flagString(1, 161, 212, 24, 13) : '')
    + (b >= 7 ? flagString(-1, 123, 293, 5, 30) + flagString(1, 123, 293, 5, 30) : '')
    + (b >= 1 ? lamp(CX - 42) : '')
    + (b >= 3 ? lamp(CX + 42) : '')
    + beadRing(b, justLit, c)
    + '</svg>';
}
