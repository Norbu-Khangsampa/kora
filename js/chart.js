// The 30-day blood pressure chart. Pure: series in, SVG string out.
// One mmHg axis. Text is never coloured by series; the lines are labelled at their ends.

const SYS = '#1B2745';
const DIA = '#2F6DB5';
const GRID = '#DCE3EE';
const INK = '#56627C';
const GROUND = '#F5F7FA';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MAX_GAP = 4; // days apart that still get joined, so at most 3 missing days

export const shortDate = (key) => `${Number(key.slice(8))} ${MONTHS[Number(key.slice(5, 7)) - 1]}`;

export function chartSvg(series, { width = 358, height = 240, goal = { sys: 130, dia: 80 } } = {}) {
  const left = 36;
  const right = width - 60;
  const top = 14;
  const bottom = height - 30;
  const values = series.flatMap((p) => [p.sys, p.dia]).filter((v) => v != null);
  const lo = Math.floor((Math.min(goal.dia, ...values) - 8) / 20) * 20;
  const hi = Math.ceil((Math.max(goal.sys, ...values) + 8) / 20) * 20;
  const n = series.length;
  const x = (i) => (n > 1 ? left + 6 + (i * (right - left - 6)) / (n - 1) : (left + right) / 2);
  const y = (v) => bottom - ((v - lo) / (hi - lo)) * (bottom - top);
  const f = (v) => v.toFixed(1);
  const text = (tx, ty, s, extra = '') =>
    `<text x="${f(tx)}" y="${f(ty)}" font-size="15" fill="${INK}" ${extra}>${s}</text>`;

  // The two goal numbers own their places on the axis; other gridline numbers give way.
  let grid = '';
  const step = hi - lo > 140 ? 40 : 20;
  for (let v = lo; v <= hi; v += step) {
    if (v === goal.sys || v === goal.dia) continue;
    grid += `<line x1="${left}" x2="${right}" y1="${f(y(v))}" y2="${f(y(v))}" stroke="${GRID}" stroke-width="1"/>`;
    if ([goal.sys, goal.dia].every((g) => Math.abs(y(g) - y(v)) >= 15)) grid += text(left - 7, y(v) + 5, v, 'text-anchor="end"');
  }

  let goals = '';
  for (const v of [goal.sys, goal.dia]) {
    goals += `<line x1="${left}" x2="${right}" y1="${f(y(v))}" y2="${f(y(v))}" stroke="${INK}" stroke-width="1.25" stroke-dasharray="6 4"/>`;
    goals += text(left - 7, y(v) + 5, v, `text-anchor="end" font-weight="700" style="fill:${SYS}"`);
  }

  const count = series.filter((p) => p.sys != null).length;
  const radius = count > 15 ? 3.5 : 4;
  let marks = '';
  const ends = [];
  for (const [key, colour, label] of [['sys', SYS, 'Top'], ['dia', DIA, 'Bottom']]) {
    let path = '';
    let dots = '';
    let last = null;
    series.forEach((p, i) => {
      if (p[key] == null) return;
      path += `${last && i - last.i <= MAX_GAP ? 'L' : 'M'}${f(x(i))} ${f(y(p[key]))}`;
      dots += `<circle cx="${f(x(i))}" cy="${f(y(p[key]))}" r="${radius}" fill="${colour}" stroke="${GROUND}" stroke-width="1"/>`;
      last = { i, v: p[key] };
    });
    if (!last) continue;
    marks += `<path d="${path}" fill="none" stroke="${colour}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${dots}`;
    ends.push({ x: x(last.i), y: y(last.v), label });
  }

  // Name each line just past its last dot, keeping the two names apart.
  if (ends.length === 2 && ends[1].y - ends[0].y < 18) {
    const middle = (ends[0].y + ends[1].y) / 2;
    ends[0].y = middle - 9;
    ends[1].y = middle + 9;
  }
  const names = ends.map((e) => text(e.x + 9, e.y + 5, e.label,
    `font-weight="700" style="fill:${SYS};paint-order:stroke;stroke:${GROUND};stroke-width:4px"`)).join('');

  let dates = '';
  if (n) {
    dates += text(left, height - 8, shortDate(series[0].d));
    if (n > 2) dates += text(x((n - 1) / 2), height - 8, shortDate(series[Math.floor((n - 1) / 2)].d), 'text-anchor="middle"');
    if (n > 1) dates += text(right, height - 8, shortDate(series[n - 1].d), 'text-anchor="end"');
  }

  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Chart of top and bottom blood pressure numbers over the last ${n} days" data-x0="${f(x(0))}" data-x1="${f(x(n - 1))}" data-n="${n}">`
    + `${grid}${goals}<line class="cross" x1="0" x2="0" y1="${top}" y2="${bottom}" stroke="#8C98B3" stroke-width="1" visibility="hidden"/>${marks}${names}${dates}</svg>`;
}
