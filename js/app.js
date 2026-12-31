// Kora's screens. Small functions build HTML, one click handler acts on data-act.
import {
  SOURCES, GOAL, WALK_GOAL_MIN, WEIGHT_LOSS_GOAL, EMERGENCY, SYMPTOMS, RESULT, SEVERE, HELP, AVERAGE_NOTE,
  PREPARE, SIT, SECOND, SALT_HELP, MILESTONES, TIPS, DOCTOR_QUESTIONS, DISCLAIMER,
} from './content.js';
import {
  emptyState, dateKey, addDays, daysBetween, isLit, round, nextMilestone, checkReading, classify, average,
  averageNote, dailySeries, walkMinutes, weightGoal, tipIndex, greeting, doctorSummary, familyText,
} from './core.js';
import { load, save, exportJson, importJson } from './store.js';
import { sceneSvg } from './scene.js';
import { chartSvg, shortDate } from './chart.js';

const app = document.getElementById('app');
const tabs = document.getElementById('tabs');
const toast = document.getElementById('toast');
const alertBar = document.getElementById('alert');

const TAB_SCREENS = ['today', 'progress', 'learn', 'settings', 'doctor'];
const WALK_CHOICES = [10, 20, 30, 45, 60];
const REMINDERS = ['05:00', '05:30', '06:00', '06:30', '07:00', '07:30', '08:00', '08:30', '09:00'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

let state = load();
const ui = {
  today: dateKey(),
  hello: greeting(new Date().getHours()),
  screen: null,
  back: 'today',      // where the Back link on the emergency page goes
  open: null,         // the open row on Today
  yesterday: false,   // filling in yesterday
  lit: false,         // a bead was just lit and has not been shown yet
  skipInstall: false,
  measure: null,      // the measuring flow
  restore: null,      // a backup waiting for confirmation
  erase: false,       // "Delete everything" was pressed once
};

/* ---------- small helpers ---------- */

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const timeNow = () => new Date().toTimeString().slice(0, 5);
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const lastReading = (key) => state.days[key]?.bp?.at(-1);
const isSevere = (r) => Boolean(r) && classify(r.sys, r.dia) === 'severe';
const weighIns = () => [...state.weights].sort((a, b) => a.d.localeCompare(b.d));
const startWeight = () => state.profile.startWeightKg ?? weighIns()[0]?.kg ?? null;
const source = (s, label = s.name) => `<a class="source" href="${s.url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const callButton = () => `<a class="btn danger" href="tel:${EMERGENCY.number}">Call ${EMERGENCY.display}</a>`;
const longDate = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return `${WEEKDAYS[new Date(y, m - 1, d).getDay()]}, ${shortDate(key)}`;
};

function parseKg(text) {
  const kg = Math.round(Number(String(text).trim().replace(',', '.')) * 10) / 10;
  return String(text).trim() && kg >= 30 && kg <= 250 ? kg : null;
}
const KG_ERROR = 'Enter your weight in kg, from 30 to 250.';

function say(message) {
  toast.textContent = message;
  clearTimeout(say.timer);
  say.timer = setTimeout(() => { toast.textContent = ''; }, 4000);
}

function warnNotSaved() {
  alertBar.innerHTML = '<strong>Not saved.</strong> Your phone could not store this. It may be out of space, or in private browsing.<button type="button" class="btn slim" data-act="closeAlert">Close</button>';
  alertBar.hidden = false;
}

// Change a copy, keep it only if it was stored.
function commit(change) {
  const next = structuredClone(state);
  change(next);
  if (!save(next)) {
    warnNotSaved();
    return false;
  }
  state = next;
  alertBar.hidden = true;
  return true;
}

// Every log goes through here so the first one of a day can light its bead.
function logDay(key, change) {
  const wasLit = isLit(state.days[key]);
  const ok = commit((s) => {
    const day = s.days[key] || (s.days[key] = {});
    change(day);
    if (day.bp && !day.bp.length) delete day.bp;
    if (!Object.keys(day).length) delete s.days[key];
  });
  const nowLit = isLit(state.days[key]);
  if (ok && !wasLit && nowLit) ui.lit = true;
  if (!nowLit) ui.lit = false;
  return ok;
}

function addWeight(kg) {
  return commit((s) => {
    s.weights = s.weights.filter((w) => w.d !== ui.today);
    s.weights.push({ d: ui.today, kg });
    if (s.profile.startWeightKg == null) s.profile.startWeightKg = kg;
  });
}

/* ---------- which screen ---------- */

const isStandalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const isIphoneSafari = () => /iPhone|iPod/.test(navigator.userAgent) && /Safari/.test(navigator.userAgent)
  && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent);

function screenName() {
  const hash = location.hash.slice(1);
  if (hash === 'help') return 'help';
  if (!state.onboarded) return isIphoneSafari() && !isStandalone() && !ui.skipInstall ? 'install' : 'welcome';
  return views[hash] && hash !== 'install' && hash !== 'welcome' ? hash : 'today';
}

/* ---------- install and welcome ---------- */

const scene = (beads, number = 1, justLit = false) => sceneSvg({ beads, round: number, justLit });

function installView() {
  const share = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
  return `<div class="sky framed">${scene(0)}</div>
  <div class="pad page">
    <h1 tabindex="-1">Put Kora on your Home Screen</h1>
    <ol class="install">
      <li><span>Tap Share ${share} at the bottom or top of Safari. If you do not see it, tap the three dots first.</span></li>
      <li><span>Choose <strong>Add to Home Screen</strong></span></li>
      <li><span>Open Kora from the new icon</span></li>
    </ol>
    <p class="quiet small">The Home Screen app keeps its own record, so start there.</p>
    <button type="button" class="link" data-act="skipInstall">Use it here instead</button>
  </div>`;
}

const reminderOptions = (chosen) => REMINDERS.map((t) => `<option value="${t}"${t === chosen ? ' selected' : ''}>${t}</option>`).join('');

function welcomeView() {
  return `<div class="sky framed tiny">${scene(0)}</div>
  <form class="pad page stack" data-form="welcome" novalidate>
    <h1 tabindex="-1">Welcome to Kora</h1>
    <p>One small round each day, for your blood pressure.</p>
    <div class="field"><label for="name">Your first name</label><input type="text" id="name" name="name" maxlength="60" autocomplete="given-name"></div>
    <div class="field"><label for="kg">Weight in kg, optional</label><input type="text" id="kg" name="kg" inputmode="decimal" autocomplete="off" aria-describedby="kg-hint kg-err">
      <p class="quiet small" id="kg-hint">To follow your progress.</p><p class="err" id="kg-err" aria-live="polite"></p></div>
    <div class="field"><label for="reminder">Your usual morning time</label><select id="reminder" name="reminder">${reminderOptions(state.profile.reminder)}</select></div>
    <label class="switch"><span>My doctor has given me blood pressure medicine</span><input type="checkbox" role="switch" name="medicineOn"></label>
    <p class="quiet small">${DISCLAIMER}</p>
    <p class="quiet small">Everything is stored only on this phone.</p>
    <button class="btn">Start</button>
  </form>`;
}

/* ---------- today ---------- */

const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const mark = (done) => `<span class="mark${done ? ' done' : ''}" aria-hidden="true">${done ? CHECK : ''}</span>`;

function rowInner(done, label, value, todo, note = '') {
  return `${mark(done)}<span class="what">${label}${note ? `<small>${note}</small>` : ''}</span>`
    + `<span class="value${done ? '' : ' todo'}">${done ? value : todo}</span>`;
}

function toggleRow(name, done, label, value, todo, note) {
  return `<button type="button" class="row" data-act="open" data-arg="${name}" id="row-${name}" aria-expanded="${ui.open === name}">${rowInner(done, label, value, todo, note)}</button>`;
}

function bpRow(day) {
  const bp = day.bp || [];
  const avg = bp.length && average(state, ui.today, 1);
  const value = avg ? `${avg.sys}/${avg.dia}` : '';
  const list = ui.open === 'bp' ? `<ul class="readings">${bp.map((r, i) => `<li><span>${r.at}&ensp;<strong>${r.sys}/${r.dia}</strong>${r.pulse ? `&ensp;<span class="quiet">pulse ${r.pulse}</span>` : ''}</span><button type="button" class="link" data-act="deleteReading" data-arg="${i}">Delete</button></li>`).join('')}</ul>` : '';
  return `<li><a class="row" href="#measure" id="row-bp">${rowInner(Boolean(avg), 'Blood pressure', value, 'Measure', bp.length > 1 ? `Average of ${bp.length} readings` : '')}</a>
    ${bp.length ? `<div class="sub"><button type="button" class="link small" data-act="open" data-arg="bp" id="row-readings" aria-expanded="${ui.open === 'bp'}">${ui.open === 'bp' ? 'Hide readings' : 'See or delete readings'}</button>${list}</div>` : ''}</li>`;
}

function walkRow(day) {
  const panel = ui.open !== 'walk' ? '' : `<div class="panel">
    <div class="chips">${WALK_CHOICES.map((m) => `<button type="button" class="chip" data-act="walk" data-arg="${m}" aria-pressed="${day.walk === m}">${m} min</button>`).join('')}</div>
    <form data-form="walk" novalidate><label class="label" for="minutes">Other, in minutes</label>
      <div class="inline"><input type="text" id="minutes" name="minutes" inputmode="numeric" autocomplete="off" maxlength="3" aria-describedby="minutes-err"><button class="btn slim">Save</button></div>
      <p class="err" id="minutes-err" aria-live="polite"></p></form>
    ${day.walk ? '<button type="button" class="link" data-act="clear" data-arg="walk">Remove this walk</button>' : ''}
  </div>`;
  return `<li>${toggleRow('walk', day.walk > 0, 'Walk', `${day.walk} min`, 'Add')}${panel}</li>`;
}

function saltRow(day, when) {
  const done = typeof day.salt === 'boolean';
  const panel = ui.open !== 'salt' ? '' : `<div class="panel">
    <p><strong>Easy on salt ${when}?</strong></p>
    <div class="two">
      <button type="button" class="chip" data-act="salt" data-arg="yes" aria-pressed="${day.salt === true}">Yes</button>
      <button type="button" class="chip" data-act="salt" data-arg="no" aria-pressed="${day.salt === false}">Not ${when}</button>
    </div>
    <p class="quiet small">${SALT_HELP}</p>
    ${done ? '<button type="button" class="link" data-act="clear" data-arg="salt">Remove this answer</button>' : ''}
  </div>`;
  return `<li>${toggleRow('salt', done, 'Salt', day.salt ? 'Easy on salt' : `Not ${when}`, 'Answer')}${panel}</li>`;
}

function medRow(day) {
  const name = esc(state.profile.medicineName);
  if (!day.med) {
    return `<li><button type="button" class="row" data-act="med" id="row-med">${rowInner(false, 'Medicine', '', 'Mark taken', name)}</button></li>`;
  }
  const panel = ui.open === 'med' ? '<div class="panel"><button type="button" class="link" data-act="clear" data-arg="med">Undo, not taken</button></div>' : '';
  return `<li>${toggleRow('med', true, 'Medicine', 'Taken', '', name)}${panel}</li>`;
}

function beadLines() {
  const r = round(state);
  const next = nextMilestone(r.beads, MILESTONES);
  let line = 'Round complete. Your next day starts a new one.';
  if (next && !r.complete) {
    const soon = isLit(state.days[ui.today]) ? 'tomorrow' : 'with your first entry';
    line = `Next: ${next.name}, ${next.left === 1 ? soon : `in ${next.left} days`}`;
  }
  return `<p class="count"><strong>${r.beads} of 108 beads</strong>${r.number > 1 ? `, round ${r.number}` : ''}</p><p class="quiet">${line}</p>`;
}

function litLine(key) {
  if (!isLit(state.days[key])) return '';
  const { beads } = round(state);
  const reached = MILESTONES.find((m) => m.at === beads);
  const whose = key === ui.today ? 'Today’s' : 'Yesterday’s';
  return `<p class="lit" role="status"><span>${whose} bead is lit.${reached ? ` <strong>New: ${reached.name}.</strong>` : ''}</span></p>`;
}

function weighRow() {
  const last = weighIns().at(-1);
  if (last && daysBetween(last.d, ui.today) < 7) return '';
  const panel = ui.open === 'weigh' ? `<div class="panel">${weightForm()}</div>` : '';
  return `<ul class="list"><li>${toggleRow('weigh', false, 'Weigh in this week', '', 'Add')}${panel}</li></ul>`;
}

function backupNudge() {
  const last = state.lastBackup;
  if (round(state).total < 14 || (last && daysBetween(last, ui.today) < 30)) return '';
  return '<p class="note quiet">Your record is only on this phone. <a href="#settings">Save a backup</a></p>';
}

function todayView() {
  const r = round(state);
  const justLit = ui.lit;
  ui.lit = false;
  const yesterday = addDays(ui.today, -1);
  const key = ui.yesterday ? yesterday : ui.today;
  const day = state.days[key] || {};
  const when = ui.yesterday ? 'yesterday' : 'today';
  const tip = TIPS[tipIndex(ui.today, TIPS.length)];
  const name = esc(state.profile.name);
  const rows = (ui.yesterday ? '' : bpRow(day)) + walkRow(day) + saltRow(day, when) + (state.profile.medicineOn ? medRow(day) : '');
  return `<div class="sky">${scene(r.beads, r.number, justLit)}<a class="gear" href="#settings" aria-label="Settings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 4.6L10.6 2.1L13.4 2.1L13.7 4.6L16.0 5.6L18.0 4.0L20.0 6.0L18.4 8.0L19.4 10.3L21.9 10.6L21.9 13.4L19.4 13.7L18.4 16.0L20.0 18.0L18.0 20.0L16.0 18.4L13.7 19.4L13.4 21.9L10.6 21.9L10.3 19.4L8.0 18.4L6.0 20.0L4.0 18.0L5.6 16.0L4.6 13.7L2.1 13.4L2.1 10.6L4.6 10.3L5.6 8.0L4.0 6.0L6.0 4.0L8.0 5.6z"/><circle cx="12" cy="12" r="3.2"/></svg></a></div>
  <div class="pad page today">
    <h1 tabindex="-1">${ui.hello}${name ? `, ${name}` : ''}</h1>
    ${isSevere(lastReading(ui.today)) ? '<a class="severe-line" href="#measure" data-act="resume">Your last reading is very high. See what to do.</a>' : ''}
    ${beadLines()}
    ${litLine(key)}
    ${ui.yesterday ? `<div class="day-head"><h2 id="day-title" tabindex="-1">Yesterday, ${shortDate(yesterday)}</h2><button type="button" class="link" data-act="today">Back to today</button></div>` : ''}
    <ul class="list">${rows}</ul>
    ${ui.yesterday ? '' : weighRow() + backupNudge()}
    <div class="tip"><h2>Today’s tip</h2><h3>${tip.t}</h3><p>${tip.b}</p>${source(SOURCES[tip.s])}</div>
    <div class="links foot">
      ${!ui.yesterday && !isLit(state.days[yesterday]) ? '<button type="button" class="link" data-act="yesterday">Fill in yesterday</button>' : '<span></span>'}
      <a class="link" href="#help">Emergency help</a>
    </div>
  </div>`;
}

/* ---------- measuring ---------- */

const closeBar = (label = 'Close') => `<div class="top"><a class="link" href="#today">${label}</a><a class="link" href="#help">Emergency help</a></div>`;
const flow = (body, actions = '', bar = closeBar()) => `<div class="pad page flow">${bar}${body}<div class="actions">${actions}</div></div>`;
const clock = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function reading(r) {
  return `<p class="big">${r.sys}/${r.dia}<small>mmHg</small></p>${r.pulse ? `<p class="quiet">Pulse ${r.pulse}</p>` : ''}`;
}

const field = (name, label) => `<div class="field"><label for="${name}">${label}</label><input type="text" id="${name}" name="${name}" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" aria-describedby="${name}-err"><p class="err" id="${name}-err" aria-live="polite"></p></div>`;

const steps = {
  prepare: () => flow(
    `<h1 tabindex="-1">Before you measure</h1>
     <ul class="checks">${PREPARE.map((p) => `<li>${p}</li>`).join('')}</ul>
     <p class="quiet">${SIT.text}</p>`,
    `<button type="button" class="btn" data-act="sit">Start ${SIT.minutes} quiet minutes</button>
     <button type="button" class="link" data-act="skip">Skip to reading</button>`,
  ),
  timer: (m) => flow(
    `<h1 tabindex="-1">${{ sit: SIT.title, severe: SEVERE.waitTitle, again: 'One more reading' }[m.kind]}</h1>
     <p class="lead">${m.kind === 'sit' ? SIT.text : m.kind === 'severe' ? SEVERE.waitText : SECOND}</p>
     <div class="breathe"><i></i><span id="clock" role="timer">${clock(m.end - Date.now())}</span></div>
     <p class="quiet small">A soft bell rings when the time is up. Silent mode may mute it.</p>`,
    m.kind === 'severe' ? callButton() : '<button type="button" class="link" data-act="skip">Skip to reading</button>',
  ),
  enter: (m) => flow(
    `<h1 tabindex="-1">Type your reading</h1>
     ${m.rang ? '<p class="lead">Time is up. Measure now, then type the numbers.</p>' : ''}
     <form class="entry" data-form="reading" id="reading" novalidate>${field('sys', 'Top (SYS)')}${field('dia', 'Bottom (DIA)')}${field('pulse', 'Pulse, optional')}</form>`,
    `<button class="btn" form="reading">Save reading</button>${m.after ? callButton() : ''}`,
  ),
  result: (m) => flow(
    `<h1 tabindex="-1">Your reading</h1>${reading(m.reading)}
     <p class="verdict">${RESULT[classify(m.reading.sys, m.reading.dia)].label}</p>
     <p class="lead">${RESULT[classify(m.reading.sys, m.reading.dia)].text}</p>
     ${m.tell ? '<p class="lead"><strong>Tell your doctor about the first reading.</strong></p>' : ''}
     ${source(SOURCES.home, `Source: ${SOURCES.home.name}`)}`,
    `<a class="btn" href="#today">Done</a>
     <button type="button" class="btn ghost" data-act="again">Measure again</button>`,
  ),
  ask: (m) => flow(
    `<h1 tabindex="-1">${SEVERE.title}</h1>${reading(m.reading)}
     <p class="verdict">${SEVERE.ask}</p>
     <ul class="symptoms cols">${SYMPTOMS.map((s) => `<li>${s}</li>`).join('')}</ul>`,
    `<button type="button" class="btn" data-act="symptoms" data-arg="yes">${SEVERE.yes}</button>
     <button type="button" class="btn ghost" data-act="symptoms" data-arg="no">${SEVERE.no}</button>
     ${callButton()}`,
  ),
  emergency: () => flow(
    `<h1 tabindex="-1">${SEVERE.emergencyTitle}</h1><p class="lead">${SEVERE.emergencyText}</p>
     <p class="quiet note">Outside ${EMERGENCY.country}, call the local emergency number.</p>
     ${source(SOURCES[SEVERE.source], `Source: ${SOURCES[SEVERE.source].name}`)}`,
    callButton(),
  ),
  still: (m) => flow(
    `<h1 tabindex="-1">${SEVERE.stillTitle}</h1>${reading(m.reading)}<p class="lead">${SEVERE.stillText}</p>
     ${source(SOURCES[SEVERE.source], `Source: ${SOURCES[SEVERE.source].name}`)}`,
    `${callButton()}<a class="link" href="#today">Done</a>`,
  ),
};

function measureView() {
  if (!ui.measure) ui.measure = { step: 'prepare' };
  return steps[ui.measure.step](ui.measure);
}

let ticker = null;
let lock = null;
let audio = null;

// iOS only allows sound that was started by a tap, so the context is made on the tap.
function primeAudio() {
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    audio = audio || new Context();
    audio.resume();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    gain.gain.value = 0;
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.01);
  } catch { /* No sound on this device. The screen still changes. */ }
}

function bell() {
  try {
    audio.resume();
    const now = audio.currentTime;
    for (const [hz, level] of [[528, 0.3], [1056, 0.1], [1584, 0.04]]) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(level, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3);
      osc.connect(gain).connect(audio.destination);
      osc.start(now);
      osc.stop(now + 3);
    }
  } catch { /* See primeAudio. */ }
}

async function stayAwake() {
  try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; }
}

function stopTimer() {
  clearInterval(ticker);
  ticker = null;
  lock?.release().catch(() => {});
  lock = null;
}

function tickTimer() {
  const m = ui.measure;
  if (!ticker || !m || m.step !== 'timer') return;
  const left = m.end - Date.now(); // wall clock, so a locked phone catches up
  if (left > 0) {
    const el = document.getElementById('clock');
    if (el) el.textContent = clock(left);
    return;
  }
  bell();
  toEntry(true);
}

function startTimer(kind, seconds) {
  primeAudio();
  stopTimer();
  ui.measure = { ...ui.measure, step: 'timer', kind, end: Date.now() + seconds * 1000 };
  ticker = setInterval(tickTimer, 250);
  stayAwake();
  render(true);
}

function toEntry(rang) {
  stopTimer();
  const m = ui.measure;
  ui.measure = { step: 'enter', rang, after: m.kind === 'severe' };
  if (ui.screen === 'measure') render(true);
}

function saveReading(rec) {
  const m = ui.measure;
  const earlier = isSevere(lastReading(ui.today));
  logDay(ui.today, (day) => { day.bp = [...(day.bp || []), rec]; });
  // Show the advice even if the phone could not store the number.
  if (isSevere(rec)) ui.measure = { step: m.after ? 'still' : 'ask', reading: rec, earlier };
  else ui.measure = { step: 'result', reading: rec, tell: m.after || earlier };
  render(true);
}

// Coming back from the line on Today. Worked out from the saved readings, so it survives a closed app.
function resumeSevere() {
  const bp = state.days[ui.today]?.bp || [];
  const twice = isSevere(bp.at(-2));
  ui.measure = { step: twice ? 'still' : 'ask', reading: bp.at(-1) };
}

/* ---------- progress and doctor ---------- */

function weightForm() {
  return `<form data-form="weight" novalidate><label class="label" for="kg">Weight in kg</label>
    <div class="inline"><input type="text" id="kg" name="kg" inputmode="decimal" autocomplete="off" aria-describedby="kg-err"><button class="btn slim">Add</button></div>
    <p class="err" id="kg-err" aria-live="polite"></p></form>`;
}

const series = () => dailySeries(state, ui.today, 30);

function readingsTable() {
  const rows = [];
  for (let i = 0; i < 30; i += 1) {
    const key = addDays(ui.today, -i);
    for (const r of [...(state.days[key]?.bp || [])].reverse()) {
      rows.push(`<tr><td>${shortDate(key)}, ${r.at}</td><td><strong>${r.sys}/${r.dia}</strong></td><td>${r.pulse ?? ''}</td></tr>`);
    }
  }
  return `<details><summary>See as list</summary><table><thead><tr><th scope="col">When</th><th scope="col">Top/bottom</th><th scope="col">Pulse</th></tr></thead><tbody>${rows.join('')}</tbody></table></details>`;
}

function weightSection() {
  const last = weighIns().at(-1);
  const start = startWeight();
  return `<section class="stack"><h2>Weight</h2>
    ${last ? `<p class="stat">${last.kg} kg <small>on ${shortDate(last.d)}</small></p>` : ''}
    ${start ? `<p>Start ${start} kg. Goal ${weightGoal(start, WEIGHT_LOSS_GOAL)} kg, which is 5% less.</p>` : '<p class="quiet">Add your weight to see a goal here.</p>'}
    ${weightForm()}</section>`;
}

function progressView() {
  const avg = average(state, ui.today, 7);
  const before = average(state, addDays(ui.today, -7), 7);
  const month = series().some((p) => p.sys != null);
  const walked = walkMinutes(state, ui.today, 7);
  return `<div class="pad page">
    <h1 tabindex="-1">Progress</h1>
    <section class="first">
      <h2>7-day average</h2>
      ${avg ? `<p class="big">${avg.sys}/${avg.dia}<small>mmHg</small></p>` : ''}
      <p class="goal">Goal: below ${GOAL.sys}/${GOAL.dia}</p>
      <p class="note">${AVERAGE_NOTE[averageNote(avg)]}</p>
      ${avg ? `<p class="quiet small note">From ${plural(avg.readings, 'reading')} on ${plural(avg.days, 'day')}.</p>` : ''}
      ${before ? `<p class="note">The week before: <strong>${before.sys}/${before.dia}</strong></p>` : ''}
    </section>
    ${month ? `<section><h2>Last 30 days</h2><p class="readout" id="readout" aria-live="polite"></p><div id="chart"></div>${readingsTable()}</section>` : ''}
    <section><h2>Walking, last 7 days</h2>
      <p class="stat">${walked} <small>of ${WALK_GOAL_MIN} min</small></p>
      <div class="meter" aria-hidden="true"><i style="width:${Math.min(100, (walked / WALK_GOAL_MIN) * 100)}%"></i></div>
    </section>
    ${weightSection()}
    <section class="stack"><h2>Share</h2>
      <a class="btn" href="#doctor">Show my doctor</a>
      <p class="quiet small">Your family sees this, with no blood pressure numbers:</p>
      <blockquote>${esc(familyText(state, ui.today))}</blockquote>
      <button type="button" class="btn ghost" data-act="shareFamily">Share with family</button>
    </section>
  </div>`;
}

function readout(index) {
  const points = series();
  const p = points[index];
  const el = document.getElementById('readout');
  if (el) el.textContent = `${longDate(p.d)}: top ${p.sys}, bottom ${p.dia}`;
  const svg = document.querySelector('#chart svg');
  const cross = svg.querySelector('.cross');
  const x = Number(svg.dataset.x0) + (index * (svg.dataset.x1 - svg.dataset.x0)) / (points.length - 1);
  cross.setAttribute('x1', x);
  cross.setAttribute('x2', x);
  cross.setAttribute('visibility', 'visible');
}

function drawChart() {
  const box = document.getElementById('chart');
  if (!box) return;
  const points = series();
  box.innerHTML = chartSvg(points, { width: Math.round(box.clientWidth), height: 250, goal: GOAL });
  readout(points.findLastIndex((p) => p.sys != null));
}

// The nearest day that has a reading, under the finger.
function pointAt(event) {
  const svg = event.target.closest?.('#chart svg');
  if (!svg) return;
  const at = event.clientX - svg.getBoundingClientRect().left;
  const { x0, x1, n } = svg.dataset;
  const wanted = ((at - x0) / (x1 - x0)) * (n - 1);
  const days = series().map((p, i) => (p.sys == null ? null : i)).filter((i) => i != null);
  readout(days.reduce((best, i) => (Math.abs(i - wanted) < Math.abs(best - wanted) ? i : best), days[0]));
}

function doctorView() {
  return `<div class="pad page stack">
    <div class="top"><a class="link" href="#progress">Back</a></div>
    <h1 tabindex="-1">For your doctor</h1>
    <div class="summary" id="summary">${esc(doctorSummary(state, ui.today, 30))}</div>
    <button type="button" class="btn" data-act="shareDoctor">Send</button>
    <section><h2>Questions to ask</h2><ul class="plain">${DOCTOR_QUESTIONS.map((q) => `<li>${q}</li>`).join('')}</ul></section>
  </div>`;
}

/* ---------- learn and emergency ---------- */

function learnView() {
  return `<div class="pad page">
    <h1 tabindex="-1">Learn</h1>
    <div class="links"><button type="button" class="link" data-act="jump" data-arg="how">How to measure</button><button type="button" class="link" data-act="jump" data-arg="emergency">Emergency</button></div>
    <ul class="plain">${TIPS.map((t) => `<li><h3>${t.t}</h3><p>${t.b}</p>${source(SOURCES[t.s])}</li>`).join('')}</ul>
    <section class="stack"><h2 id="how" tabindex="-1">How to measure</h2>
      <ul class="symptoms">${PREPARE.map((p) => `<li>${p}</li>`).join('')}</ul>
      <p><strong>${SIT.title}.</strong> ${SIT.text}</p><p>${SECOND}</p>
      ${source(SOURCES.home)}
    </section>
    <section class="stack"><h2 id="emergency" tabindex="-1">Emergency</h2>
      <p>Know the signs that need an ambulance, before you need them.</p>
      <a class="btn ghost" href="#help">See the signs</a>
    </section>
    <section><p class="quiet">${DISCLAIMER}</p></section>
  </div>`;
}

function helpView() {
  const back = ui.back === 'help' ? 'today' : ui.back;
  return `<div class="pad page stack">
    <div class="top"><a class="link" href="#${back}">Back</a></div>
    <h1 tabindex="-1">${SEVERE.emergencyTitle}</h1>
    ${callButton()}
    <p class="quiet">Outside ${EMERGENCY.country}, call the local emergency number.</p>
    <h2>${HELP.anyTitle}</h2>
    <ul class="symptoms">${HELP.any.map((s) => `<li>${s}</li>`).join('')}</ul>
    <p>${HELP.anyText}</p>
    ${source(SOURCES.signs, `Source: ${SOURCES.signs.name}`)}
    <h2>${HELP.highTitle}</h2>
    <p>${HELP.highText}</p>
    ${source(SOURCES.home, `Source: ${SOURCES.home.name}`)}
  </div>`;
}

/* ---------- settings ---------- */

const contents = (s) => {
  const days = Object.values(s.days);
  const readings = days.reduce((n, d) => n + (d.bp?.length || 0), 0);
  return `${s.profile.name ? `${esc(s.profile.name)}: ` : ''}${plural(days.length, 'day')}, ${plural(readings, 'reading')}, ${plural(s.weights.length, 'weigh-in')}`;
};

function backupSection() {
  const confirm = ui.restore ? `<blockquote class="stack" id="restore-confirm" tabindex="-1">
      <p><strong>Replace what is on this phone?</strong></p>
      <p>Now on this phone: ${contents(state)}.</p>
      <p>In the backup: ${contents(ui.restore)}.</p>
      <button type="button" class="btn" data-act="restoreYes">Replace with the backup</button>
      <button type="button" class="btn ghost" data-act="restoreNo">Keep what I have</button>
    </blockquote>` : '';
  return `<section class="stack"><h2>Backup</h2>
    <p>Your record is stored only on this phone. ${state.lastBackup ? `Last backup: ${shortDate(state.lastBackup)}.` : 'No backup yet.'}</p>
    <button type="button" class="btn" data-act="backup">Save a backup</button>
    <button type="button" class="btn ghost" data-act="pickFile">Restore a backup</button>
    <input type="file" id="file" accept=".json,application/json" hidden>
    <p class="err" id="file-err" aria-live="polite"></p>
    ${confirm}
  </section>`;
}

function eraseSection() {
  if (!ui.erase) return '<section><button type="button" class="link" data-act="erase">Delete everything</button></section>';
  return `<section class="stack"><h2 id="erase-title" tabindex="-1">Delete everything?</h2>
    <p>This removes every reading, walk, weight and setting from this phone. It cannot be undone.</p>
    <button type="button" class="btn" data-act="eraseNo">Keep my record</button>
    <button type="button" class="btn ghost" data-act="eraseYes">Delete for good</button>
  </section>`;
}

function settingsView() {
  const p = state.profile;
  const file = p.reminder.replace(':', '');
  return `<div class="pad page">
    <div class="top"><a class="link" href="#today">Back</a></div>
    <h1 tabindex="-1">Settings</h1>
    <div class="stack note">
      <div class="field"><label for="name">First name</label><input type="text" id="name" name="name" maxlength="60" value="${esc(p.name)}" autocomplete="given-name"></div>
      <div class="field"><label for="start">Starting weight in kg</label><input type="text" id="start" name="start" inputmode="decimal" autocomplete="off" value="${p.startWeightKg ?? ''}" aria-describedby="start-err"><p class="err" id="start-err" aria-live="polite"></p></div>
      <label class="switch"><span>My doctor has given me blood pressure medicine</span><input type="checkbox" role="switch" name="medicineOn" id="medicineOn"${p.medicineOn ? ' checked' : ''}></label>
      ${p.medicineOn ? `<div class="field"><label for="medicineName">Medicine name, optional</label><input type="text" id="medicineName" name="medicineName" maxlength="60" value="${esc(p.medicineName)}" autocomplete="off"></div>` : ''}
    </div>
    <section class="stack"><h2>Morning reminder</h2>
      <div class="field"><label for="reminder">Time</label><select id="reminder" name="reminder">${reminderOptions(p.reminder)}</select></div>
      <a class="btn ghost" href="remind/${file}.ics" target="_blank" rel="noopener">Add to Calendar</a>
      <p>Or set a repeating alarm on your iPhone:</p>
      <ol class="steps"><li>Open the Clock app and tap Alarms.</li><li>Tap + and set ${esc(p.reminder)}.</li><li>Tap Repeat and choose every day.</li><li>Tap Label, type Kora, then tap Save.</li></ol>
    </section>
    ${backupSection()}
    ${eraseSection()}
    <section><p class="quiet small">${DISCLAIMER}</p></section>
  </div>`;
}

async function backup() {
  const next = { ...state, lastBackup: ui.today };
  const fileName = `kora-backup-${ui.today}.json`;
  const file = new File([exportJson(next)], fileName, { type: 'application/json' });
  let done = false;
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      done = true;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  if (!done) {
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: fileName });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }
  commit((s) => { s.lastBackup = ui.today; });
  say('Backup made. Keep the file somewhere safe.');
  render();
}

async function readBackup(input) {
  const file = input.files[0];
  if (!file) return;
  let result = { ok: false, message: 'This file is not a Kora backup. Nothing was changed.' };
  try {
    if (file.size < 5e6) result = importJson(await file.text());
  } catch { /* Keep the message above. */ }
  input.value = '';
  ui.restore = result.ok ? result.state : null;
  render();
  if (result.ok) document.getElementById('restore-confirm').focus();
  else document.getElementById('file-err').textContent = result.message;
}

async function share(text) {
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    say('Copied. Paste it into a message.');
  } catch {
    say('Could not copy. Press and hold the text to copy it.');
  }
}

/* ---------- drawing the screen ---------- */

const views = {
  install: installView, welcome: welcomeView, today: todayView, measure: measureView, progress: progressView,
  doctor: doctorView, learn: learnView, help: helpView, settings: settingsView,
};

// Redraw. `heading` moves focus to the screen's heading; otherwise focus stays on the same control.
function render(heading = false) {
  const active = document.activeElement;
  const keep = !heading && app.contains(active)
    ? active.id && `#${active.id}` || active.dataset.act && `[data-act="${active.dataset.act}"]${active.dataset.arg ? `[data-arg="${active.dataset.arg}"]` : ''}`
    : null;
  ui.screen = screenName();
  app.innerHTML = views[ui.screen]();
  // The strip behind the iPhone clock takes the colour of the sky below it.
  const sky = app.querySelector('.sky:not(.framed) stop')?.getAttribute('stop-color');
  if (sky) document.documentElement.style.setProperty('--sky-top', sky);
  else document.documentElement.style.removeProperty('--sky-top');
  const hasTabs = TAB_SCREENS.includes(ui.screen);
  tabs.hidden = !hasTabs;
  document.body.classList.toggle('has-tabs', hasTabs);
  const tab = { settings: 'today', doctor: 'progress' }[ui.screen] || ui.screen;
  for (const link of tabs.querySelectorAll('a')) link.toggleAttribute('aria-current', false);
  tabs.querySelector(`[data-tab="${tab}"]`)?.setAttribute('aria-current', 'page');
  if (ui.screen === 'progress') drawChart();
  if (heading) app.querySelector('h1')?.focus({ preventScroll: true });
  else if (keep) app.querySelector(keep)?.focus({ preventScroll: true });
}

function route() {
  const next = screenName();
  if (next !== 'help') {
    if (next !== 'measure') { stopTimer(); ui.measure = null; }
  }
  if (next !== 'today') { ui.open = null; ui.yesterday = false; }
  if (next === 'help' && ui.screen !== 'help') ui.back = ui.screen || 'today';
  if (next !== 'settings') { ui.restore = null; ui.erase = false; }
  toast.textContent = '';
  render(true);
  window.scrollTo(0, 0);
}

// The app can sit open overnight.
function checkClock() {
  const today = dateKey();
  const hello = greeting(new Date().getHours());
  const newDay = today !== ui.today;
  const newHello = hello !== ui.hello;
  if (!newDay && !newHello) return false;
  ui.today = today;
  ui.hello = hello;
  if (newDay) { ui.open = null; ui.yesterday = false; ui.lit = false; }
  const still = ['measure', 'welcome', 'install', 'help'].includes(ui.screen);
  if (!still && (newDay || (ui.screen === 'today' && !ui.open))) render();
  return newDay;
}

/* ---------- events ---------- */

// After a log on Today: close the row, and if a bead just lit, bring the stupa into view.
function afterLog() {
  const lit = ui.lit;
  const row = ui.open;
  ui.open = null;
  render();
  if (lit) window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  if (row) document.getElementById(`row-${row}`)?.focus({ preventScroll: true });
}
const dayKey = () => (ui.yesterday ? addDays(ui.today, -1) : ui.today);

const actions = {
  closeAlert: () => { alertBar.hidden = true; },
  skipInstall: () => { ui.skipInstall = true; render(true); },
  open: (el) => {
    ui.open = ui.open === el.dataset.arg ? null : el.dataset.arg;
    render();
    if (ui.open === 'weigh') document.getElementById('kg').focus();
  },
  walk: (el) => { logDay(dayKey(), (d) => { d.walk = Number(el.dataset.arg); }); afterLog(); },
  salt: (el) => { logDay(dayKey(), (d) => { d.salt = el.dataset.arg === 'yes'; }); afterLog(); },
  med: () => { ui.open = 'med'; logDay(dayKey(), (d) => { d.med = true; }); afterLog(); }, // afterLog keeps focus on the row
  clear: (el) => { logDay(dayKey(), (d) => { delete d[el.dataset.arg]; }); afterLog(); },
  deleteReading: (el) => {
    if (el.textContent === 'Delete') {
      el.textContent = 'Tap again to delete';
      return;
    }
    logDay(ui.today, (d) => { d.bp.splice(Number(el.dataset.arg), 1); });
    if (!state.days[ui.today]?.bp) ui.open = null;
    render();
  },
  yesterday: () => {
    ui.yesterday = true;
    ui.open = null;
    render();
    const title = document.getElementById('day-title');
    title.focus({ preventScroll: true });
    title.scrollIntoView({ block: 'center' });
  },
  today: () => { ui.yesterday = false; ui.open = null; render(true); window.scrollTo(0, 0); },
  resume: () => { resumeSevere(); },
  sit: () => startTimer('sit', SIT.minutes * 60),
  again: () => startTimer('again', 60),
  skip: () => { primeAudio(); if (ui.measure.step === 'timer') toEntry(false); else { ui.measure = { step: 'enter' }; render(true); } },
  symptoms: (el) => {
    if (el.dataset.arg === 'yes') ui.measure = { step: 'emergency' };
    else if (ui.measure.earlier) ui.measure = { step: 'still', reading: ui.measure.reading };
    else { startTimer('severe', 60); window.scrollTo(0, 0); return; }
    render(true);
    window.scrollTo(0, 0);
  },
  jump: (el) => {
    const target = document.getElementById(el.dataset.arg);
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
  },
  shareFamily: () => share(familyText(state, ui.today)),
  shareDoctor: () => share(doctorSummary(state, ui.today, 30)),
  backup,
  pickFile: () => document.getElementById('file').click(),
  restoreYes: () => {
    const incoming = { ...ui.restore, onboarded: true };
    ui.restore = null;
    if (save(incoming)) { state = incoming; say('Backup restored.'); }
    else warnNotSaved();
    render(true);
  },
  restoreNo: () => { ui.restore = null; render(true); },
  erase: () => { ui.erase = true; render(); document.getElementById('erase-title').focus(); },
  eraseNo: () => { ui.erase = false; render(true); },
  eraseYes: () => {
    const fresh = emptyState();
    if (!save(fresh)) { warnNotSaved(); return; }
    try { localStorage.removeItem('kora.v1.bad'); } catch { /* Nothing was kept aside. */ }
    state = fresh;
    ui.erase = false;
    history.replaceState(null, '', location.pathname + location.search);
    route();
  },
};

function fieldError(form, name, message) {
  for (const input of form.querySelectorAll('input')) input.removeAttribute('aria-invalid');
  for (const error of form.querySelectorAll('.err')) error.textContent = '';
  const input = form.elements[name];
  input.setAttribute('aria-invalid', 'true');
  form.querySelector(`#${input.id}-err`).textContent = message;
  input.focus();
}

const forms = {
  welcome: (form) => {
    const { name, kg, reminder, medicineOn } = form.elements;
    const weight = kg.value.trim() ? parseKg(kg.value) : null;
    if (kg.value.trim() && weight == null) return fieldError(form, 'kg', KG_ERROR);
    const next = structuredClone(state);
    Object.assign(next.profile, { name: name.value.trim().slice(0, 60), reminder: reminder.value, medicineOn: medicineOn.checked, startWeightKg: weight });
    next.onboarded = true;
    if (weight != null) next.weights = [{ d: ui.today, kg: weight }];
    if (!save(next)) warnNotSaved(); // still let him in; the warning stays
    state = next;
    history.replaceState(null, '', location.pathname + location.search);
    route();
  },
  walk: (form) => {
    const text = form.elements.minutes.value.trim();
    const minutes = Number(text);
    if (!/^\d+$/.test(text) || minutes < 1 || minutes > 600) return fieldError(form, 'minutes', 'Enter minutes, from 1 to 600.');
    logDay(dayKey(), (d) => { d.walk = minutes; });
    afterLog();
  },
  weight: (form) => {
    const kg = parseKg(form.elements.kg.value);
    if (kg == null) return fieldError(form, 'kg', KG_ERROR);
    if (!addWeight(kg)) return;
    ui.open = null;
    document.activeElement.blur();
    render();
    say('Weight saved.');
  },
  reading: (form) => {
    const number = (name) => {
      const text = form.elements[name].value.trim();
      return /^\d+$/.test(text) ? Number(text) : NaN;
    };
    const sys = number('sys');
    const dia = number('dia');
    const pulse = form.elements.pulse.value.trim() ? number('pulse') : null;
    const check = checkReading(sys, dia, pulse);
    if (!check.ok) return fieldError(form, check.field, check.message);
    document.activeElement.blur();
    saveReading({ at: timeNow(), sys, dia, pulse });
    window.scrollTo(0, 0);
  },
};

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-act]');
  if (!el) return;
  if (checkClock()) return; // the screen was from another day; it has just been redrawn
  actions[el.dataset.act](el);
});

document.addEventListener('submit', (event) => {
  event.preventDefault();
  if (checkClock()) return;
  forms[event.target.dataset.form](event.target);
});

document.addEventListener('change', (event) => {
  const el = event.target;
  if (el.id === 'file') { readBackup(el); return; }
  if (ui.screen !== 'settings') return;
  if (el.name === 'start') {
    const kg = el.value.trim() ? parseKg(el.value) : null;
    const error = document.getElementById('start-err');
    error.textContent = el.value.trim() && kg == null ? KG_ERROR : '';
    if (!error.textContent && commit((s) => { s.profile.startWeightKg = kg; })) say('Saved.');
    return;
  }
  const value = el.type === 'checkbox' ? el.checked : el.value.trim().slice(0, 60);
  if (!commit((s) => { s.profile[el.name] = value; })) return;
  say('Saved.');
  if (el.name === 'medicineOn' || el.name === 'reminder') render();
});

document.addEventListener('pointerdown', pointAt);
document.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'mouse' || event.buttons) pointAt(event);
});

let width = window.innerWidth;
window.addEventListener('resize', () => {
  if (window.innerWidth === width) return;
  width = window.innerWidth;
  if (ui.screen === 'progress') drawChart();
});

function wake() {
  if (document.hidden) return;
  checkClock();
  if (ticker) {
    stayAwake();
    audio?.resume();
    tickTimer();
  }
}
document.addEventListener('visibilitychange', wake);
window.addEventListener('focus', wake);
window.addEventListener('pageshow', wake);
setInterval(checkClock, 30000);
window.addEventListener('hashchange', route);

// A reopened app starts on Today, where an unfinished warning is waiting.
if (location.hash === '#measure') history.replaceState(null, '', location.pathname + location.search);
render();
navigator.storage?.persist?.().catch(() => {}); // ask the phone to keep the record
navigator.serviceWorker?.register('sw.js').catch(() => {});
