// Pure logic: no DOM, no storage. Days are local calendar days, keyed 'YYYY-MM-DD'.
import { GOAL } from './content.js';

const BEADS = 108;

export function emptyState() {
  return {
    v: 1,
    profile: { name: '', startWeightKg: null, medicineOn: false, medicineName: '', reminder: '06:00' },
    onboarded: false,
    days: {},
    weights: [],
    lastBackup: null,
  };
}

const pad = (n) => String(n).padStart(2, '0');

export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Key arithmetic is done in UTC, where every day is 24 hours long.
function utc(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(key, n) {
  const d = new Date(utc(key) + n * 864e5);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function daysBetween(a, b) {
  return (utc(b) - utc(a)) / 864e5;
}

export function isLit(day) {
  return Boolean(day && (day.bp?.length || day.walk > 0 || typeof day.salt === 'boolean' || day.med === true));
}

export function round(state) {
  const total = Object.values(state.days).filter(isLit).length;
  const beads = total && ((total - 1) % BEADS) + 1;
  return { total, number: total ? Math.ceil(total / BEADS) : 1, beads, complete: beads === BEADS };
}

export function nextMilestone(beads, milestones) {
  const next = milestones.find((m) => m.at > beads);
  return next ? { at: next.at, name: next.name, left: next.at - beads } : null;
}

const inRange = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;

export function checkReading(sys, dia, pulse) {
  const no = (field, message) => ({ ok: false, field, message });
  if (!inRange(sys, 50, 300)) return no('sys', 'Enter the top number, from 50 to 300.');
  if (!inRange(dia, 20, 200)) return no('dia', 'Enter the bottom number, from 20 to 200.');
  if (sys <= dia) return no('dia', 'The bottom number should be lower than the top number.');
  if (pulse != null && !inRange(pulse, 30, 220)) return no('pulse', 'Enter a pulse from 30 to 220, or leave it empty.');
  return { ok: true };
}

export function classify(sys, dia) {
  if (sys > 180 || dia > 120) return 'severe';
  if (sys >= 140 || dia >= 90) return 'stage2';
  if (sys >= GOAL.sys || dia >= GOAL.dia) return 'stage1';
  if (sys < 90 || dia < 60) return 'low';
  if (sys >= 120) return 'elevated';
  return 'normal';
}

// The nDays keys ending at endKey, oldest first.
const lastDays = (endKey, nDays) => Array.from({ length: nDays }, (_, i) => addDays(endKey, i - nDays + 1));

const mean = (list) => list.reduce((sum, n) => sum + n, 0) / list.length;

const dayMean = (day, field) => (day?.bp?.length ? mean(day.bp.map((r) => r[field])) : null);

export function average(state, endKey, nDays) {
  const days = lastDays(endKey, nDays).map((d) => state.days[d]).filter((day) => day?.bp?.length);
  if (!days.length) return null;
  return {
    sys: Math.round(mean(days.map((day) => dayMean(day, 'sys')))),
    dia: Math.round(mean(days.map((day) => dayMean(day, 'dia')))),
    readings: days.reduce((sum, day) => sum + day.bp.length, 0),
    days: days.length,
  };
}

export function averageNote(avg) {
  if (!avg) return 'none';
  if (avg.sys >= 140 || avg.dia >= 90) return 'high';
  if (avg.days < 3) return 'few';
  return avg.sys >= GOAL.sys || avg.dia >= GOAL.dia ? 'above' : 'goal';
}

export function dailySeries(state, endKey, nDays) {
  const whole = (n) => (n === null ? null : Math.round(n));
  return lastDays(endKey, nDays).map((d) => ({
    d,
    sys: whole(dayMean(state.days[d], 'sys')),
    dia: whole(dayMean(state.days[d], 'dia')),
  }));
}

export function walkMinutes(state, endKey, nDays) {
  return lastDays(endKey, nDays).reduce((sum, d) => sum + (state.days[d]?.walk || 0), 0);
}

// Target weight after losing `fraction` of the starting weight.
export function weightGoal(startKg, fraction) {
  // The tiny addition makes halves such as 73.15 round up despite binary floating point.
  return Math.round(startKg * (1 - fraction) * 10 + 1e-9) / 10;
}

export function tipIndex(key, count) {
  return ((daysBetween('2027-01-01', key) % count) + count) % count;
}

export function greeting(hour) {
  if (hour >= 4 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function doctorSummary(state, endKey, nDays = 30) {
  const keys = lastDays(endKey, nDays);
  const avg = average(state, endKey, nDays);
  const lines = ['Home blood pressure record', `Period: ${keys[0]} to ${endKey}`, ''];

  if (avg) {
    lines.push(`Average: ${avg.sys}/${avg.dia} mmHg`);
    lines.push(`From ${count(avg.readings, 'reading')} on ${count(avg.days, 'day')}`, '');
    for (const d of keys) {
      const bp = state.days[d]?.bp;
      if (!bp?.length) continue;
      const readings = bp.map((r) => `${r.at} ${r.sys}/${r.dia}${r.pulse == null ? '' : ` pulse ${r.pulse}`}`);
      lines.push(`${d}: ${readings.join(', ')}`);
    }
  } else {
    lines.push('No blood pressure readings in this period.');
  }
  lines.push('');

  // Average over the time the app has been in use within the period, at least one week,
  // so that a new user's walking is not spread across days before they started.
  const first = keys.find((d) => isLit(state.days[d]));
  const span = first ? Math.max(7, daysBetween(first, endKey) + 1) : 7;
  lines.push(`Walking: ${Math.round((walkMinutes(state, endKey, nDays) * 7) / span)} minutes a week on average`);

  if (state.profile.medicineOn) {
    const taken = keys.filter((d) => state.days[d]?.med === true).length;
    lines.push(`Medicine: ${state.profile.medicineName || 'name not entered'}, marked taken on ${count(taken, 'day')}`);
  }

  const weight = state.weights.filter((w) => w.d <= endKey).sort((a, b) => a.d.localeCompare(b.d)).at(-1);
  if (weight) lines.push(`Latest weight: ${weight.kg} kg on ${weight.d}`);

  lines.push('', 'Recorded by the patient at home with the Kora app.');
  return lines.join('\n');
}

export function familyText(state, endKey) {
  const days = lastDays(endKey, 7).filter((d) => isLit(state.days[d])).length;
  const minutes = walkMinutes(state, endKey, 7);
  const { beads } = round(state);
  const text = [];
  if (days) text.push(`I was on my kora on ${days} of the last 7 days.`);
  if (minutes) text.push(`I walked ${count(minutes, 'minute')} this week.`);
  text.push(beads ? `I have ${count(beads, 'bead')} lit on this round.` : 'My first bead is still to come.');
  if (text.length < 2) text.push('Come and walk with me.');
  return text.join(' ');
}
