// Saving, loading and backups. Everything read from outside passes through sanitize().
import { emptyState, addDays, checkReading } from './core.js';

const KEY = 'kora.v1';
const BAD_KEY = 'kora.v1.bad';

const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const list = (x) => (Array.isArray(x) ? x : []);
const isDate = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && addDays(x, 0) === x;
const isTime = (x) => typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
const isNumber = (x, min, max) => Number.isFinite(x) && x >= min && x <= max;
const isWeight = (x) => isNumber(x, 20, 300);
const text = (x) =>
  typeof x === 'string' ? Array.from(x.replace(/\s+/g, ' ').trim()).slice(0, 60).join('').trim() : '';

// A state file, as opposed to damaged storage or some other app's JSON.
const looksLikeKora = (x) => isObject(x) && x.v === 1 && isObject(x.days);

function cleanReading(r) {
  if (!isObject(r) || !isTime(r.at) || !checkReading(r.sys, r.dia).ok) return null;
  const pulse = checkReading(r.sys, r.dia, r.pulse).ok ? (r.pulse ?? null) : null;
  return { at: r.at, sys: r.sys, dia: r.dia, pulse };
}

function cleanDay(raw) {
  const day = {};
  if (!isObject(raw)) return day;
  const bp = list(raw.bp).map(cleanReading).filter(Boolean);
  if (bp.length) day.bp = bp;
  if (isNumber(raw.walk, 0, 1440)) day.walk = Math.round(raw.walk);
  if (typeof raw.salt === 'boolean') day.salt = raw.salt;
  if (raw.med === true) day.med = true;
  return day;
}

// Builds a fresh state, copying only known fields with good values.
function sanitize(raw) {
  const state = emptyState();
  const p = isObject(raw.profile) ? raw.profile : {};
  state.profile = {
    name: text(p.name),
    startWeightKg: isWeight(p.startWeightKg) ? p.startWeightKg : null,
    medicineOn: p.medicineOn === true,
    medicineName: text(p.medicineName),
    reminder: isTime(p.reminder) ? p.reminder : state.profile.reminder,
  };
  state.onboarded = raw.onboarded === true;
  for (const key of Object.keys(raw.days).filter(isDate)) {
    const day = cleanDay(raw.days[key]);
    if (Object.keys(day).length) state.days[key] = day;
  }
  state.weights = list(raw.weights)
    .filter((w) => isObject(w) && isDate(w.d) && isWeight(w.kg))
    .map((w) => ({ d: w.d, kg: w.kg }));
  state.lastBackup = isDate(raw.lastBackup) ? raw.lastBackup : null;
  return state;
}

function parse(json) {
  try {
    const raw = JSON.parse(json);
    return looksLikeKora(raw) ? sanitize(raw) : null;
  } catch {
    return null;
  }
}

export function load() {
  let saved;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    return emptyState();
  }
  if (saved === null) return emptyState();
  const state = parse(saved);
  if (state) return state;
  try {
    localStorage.setItem(BAD_KEY, saved);
  } catch {
    // Storage is full or blocked. Nothing more can be done here.
  }
  return emptyState();
}

export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function exportJson(state) {
  return JSON.stringify(state, null, 1);
}

// Only reads. The caller decides whether to replace the current data.
export function importJson(json) {
  const state = parse(json);
  return state ? { ok: true, state } : { ok: false, message: 'This file is not a Kora backup. Nothing was changed.' };
}
